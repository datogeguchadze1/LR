/**
 * Imports the curriculum from src/content into Supabase.
 *
 *   npm run content:import                 # every direction
 *   npm run content:import -- closures     # only directions whose slug contains "closures"
 *   npm run content:import -- closures --lesson=this-binding   # save only this lesson and its exams
 *   npm run content:import -- --dry-run    # validate only
 *
 * Idempotent: rows are matched by slug/key and updated in place. When a lesson
 * body changes, its content_version is incremented and a snapshot is stored in
 * content_versions, so imported updates stay visible in the CMS history.
 * Nothing is deleted; removing content is done in the admin CMS.
 */
import { createClient } from "@supabase/supabase-js";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadEnvFile } from "node:process";
import { parse as parseYaml } from "yaml";
import { documentToText, type LessonDocument } from "../src/features/content/blocks";
import { markdownToDocument } from "../src/features/content/markdown";
import {
  directionSource,
  examSource,
  exerciseSource,
  learningProjectSource,
  projectSolutions,
  lessonFrontmatter,
  lessonMetaSource,
  questionSource,
  type DirectionSource,
  type LearningProjectSource,
} from "../src/features/content/source";
import type { Database, Json as AnyJson } from "../src/lib/supabase/database.types";

type Json = NonNullable<AnyJson>;

try {
  loadEnvFile(".env.local");
} catch {
  // Use the shell environment.
}

const ROOT = join(process.cwd(), "src", "content", "directions");
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const filter = args.find((a) => !a.startsWith("--"));
/** Everything is still validated; only this lesson and the exams that use it are written. */
const onlyLesson = args.find((a) => a.startsWith("--lesson="))?.slice("--lesson=".length);
const LOCALES = ["en", "ka"] as const;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!dryRun && (!url || !secret)) {
  console.error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY are required");
  process.exit(1);
}
const db = dryRun
  ? null
  : createClient<Database>(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } });

const report = {
  directions: 0,
  lessons: 0,
  exercises: 0,
  questions: 0,
  projects: 0,
  missing: [] as string[],
  warnings: [] as string[],
};

function yamlFile<T>(path: string, schema: { parse: (v: unknown) => T }): T {
  try {
    return schema.parse(parseYaml(readFileSync(path, "utf8")));
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function readLessonMarkdown(path: string) {
  const raw = readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${path}: missing frontmatter`);
  const front = lessonFrontmatter.parse(parseYaml(match[1]));
  let doc: LessonDocument;
  try {
    doc = markdownToDocument(match[2]);
  } catch (error) {
    throw new Error(`${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return { ...front, doc };
}

/** JSON with sorted keys, because jsonb does not preserve key order. */
function stable(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        )
      : v,
  );
}

function md(text: string): Json {
  return markdownToDocument(text) as unknown as Json;
}

async function must<T>(
  promise: PromiseLike<{ data: T; error: { message: string } | null }>,
  what: string,
): Promise<T> {
  const { data, error } = await promise;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data;
}

/** For .single() queries: the row must exist. */
async function row<T>(
  promise: PromiseLike<{ data: T; error: { message: string } | null }>,
  what: string,
): Promise<NonNullable<T>> {
  const data = await must(promise, what);
  if (data === null || data === undefined) throw new Error(`${what}: no row returned`);
  return data as NonNullable<T>;
}

/** Runs independent jobs, a few at a time, and stops starting new ones after the first failure. */
async function inParallel(jobs: (() => Promise<void>)[], limit = 4) {
  let next = 0;
  let failed = false;
  const worker = async () => {
    while (!failed && next < jobs.length) {
      const job = jobs[next++];
      try {
        await job();
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  };
  const results = await Promise.allSettled(Array.from({ length: limit }, worker));
  const failure = results.find((r) => r.status === "rejected");
  if (failure) throw failure.reason;
}

const lessonIds = new Map<string, string>();
const directionLinks: { id: string; slug: string; prerequisites: string[] }[] = [];
const pendingLinks: { lesson: string; prerequisites: string[]; related: string[] }[] = [];

async function importDirection(dir: string) {
  const source: DirectionSource = yamlFile(join(dir, "direction.yaml"), directionSource);
  report.directions++;
  const lessonsDir = join(dir, "lessons");

  // Validate every lesson file first so a broken file never leaves a half-imported direction.
  const lessons = new Map<string, ReturnType<typeof loadLesson>>();
  for (const mod of source.modules) {
    for (const topic of mod.topics) {
      for (const slug of topic.lessons) lessons.set(slug, loadLesson(join(lessonsDir, slug), slug));
      if (dryRun) report.lessons += topic.lessons.length;
    }
  }
  const projects = loadProjects(dir);
  if (dryRun) report.projects += projects.length;
  if (!db) return;

  const direction = await row(
    db
      .from("directions")
      .upsert(
        {
          slug: source.slug,
          kind: source.kind,
          position: source.position,
          icon: source.icon,
          status: source.status,
        },
        { onConflict: "slug" },
      )
      .select("id")
      .single(),
    `direction ${source.slug}`,
  );
  await must(
    db.from("direction_translations").upsert(
      LOCALES.map((locale) => ({
        direction_id: direction.id,
        locale,
        title: source.title[locale],
        summary: source.summary[locale],
      })),
    ),
    "direction translations",
  );

  directionLinks.push({ id: direction.id, slug: source.slug, prerequisites: source.prerequisites });

  const lessonJobs: (() => Promise<void>)[] = [];
  for (const [mIndex, mod] of source.modules.entries()) {
    const moduleRow = await row(
      db
        .from("modules")
        .upsert(
          { direction_id: direction.id, slug: mod.slug, position: mIndex, status: "published" },
          { onConflict: "direction_id,slug" },
        )
        .select("id")
        .single(),
      `module ${mod.slug}`,
    );
    await must(
      db.from("module_translations").upsert(
        LOCALES.map((locale) => ({
          module_id: moduleRow.id,
          locale,
          title: mod.title[locale],
          summary: mod.summary[locale],
        })),
      ),
      "module translations",
    );

    for (const [tIndex, topic] of mod.topics.entries()) {
      const topicRow = await row(
        db
          .from("topics")
          .upsert(
            { module_id: moduleRow.id, slug: topic.slug, position: tIndex, status: "published" },
            { onConflict: "module_id,slug" },
          )
          .select("id")
          .single(),
        `topic ${topic.slug}`,
      );
      await must(
        db.from("topic_translations").upsert(
          LOCALES.map((locale) => ({
            topic_id: topicRow.id,
            locale,
            title: topic.title[locale],
            summary: topic.summary[locale] ?? "",
          })),
        ),
        "topic translations",
      );

      for (const [lIndex, slug] of topic.lessons.entries()) {
        if (onlyLesson && slug !== onlyLesson) continue;
        lessonJobs.push(() => saveLesson(lessons.get(slug)!, topicRow.id, lIndex, source.slug));
      }
    }
  }

  // Lessons do not depend on each other; links between them are saved at the end.
  await inParallel(lessonJobs);

  await importExams(dir, direction.id);
  if (!onlyLesson) await saveProjects(projects, direction.id);
}

function loadLesson(dir: string, slug: string) {
  if (!existsSync(dir)) throw new Error(`Lesson folder missing: ${dir}`);
  const meta = yamlFile(join(dir, "meta.yaml"), lessonMetaSource);
  const translations = Object.fromEntries(
    LOCALES.map((locale) => {
      const path = join(dir, `${locale}.md`);
      if (!existsSync(path)) {
        report.missing.push(`${slug} (${locale})`);
        return [locale, null];
      }
      return [locale, readLessonMarkdown(path)];
    }),
  ) as Record<(typeof LOCALES)[number], ReturnType<typeof readLessonMarkdown> | null>;

  const exercises = existsSync(join(dir, "exercises.yaml"))
    ? (parseYaml(readFileSync(join(dir, "exercises.yaml"), "utf8")) as unknown[]).map((e, i) => {
        try {
          return exerciseSource.parse(e);
        } catch (error) {
          throw new Error(
            `${dir}/exercises.yaml #${i + 1}: ${error instanceof Error ? error.message : error}`,
          );
        }
      })
    : [];
  const quiz = existsSync(join(dir, "quiz.yaml"))
    ? (parseYaml(readFileSync(join(dir, "quiz.yaml"), "utf8")) as unknown[]).map((q, i) => {
        try {
          return questionSource.parse(q);
        } catch (error) {
          throw new Error(`${dir}/quiz.yaml #${i + 1}: ${error instanceof Error ? error.message : error}`);
        }
      })
    : [];

  // Every exercise referenced in the lesson must exist, and the other way round.
  const referenced = new Set<string>();
  for (const t of Object.values(translations)) {
    t?.doc.blocks.forEach(function visit(b): void {
      if (b.type === "exercise") referenced.add(b.slug);
      if (b.type === "layers") [...b.beginner, ...b.deep].forEach(visit);
    });
  }
  for (const e of exercises) {
    if (!referenced.has(e.slug))
      report.warnings.push(`${slug}: exercise ${e.slug} is not placed in the lesson`);
    if (["multiple_choice", "fill_blanks", "predict_output"].includes(e.type) && !e.answer) {
      throw new Error(`${slug}: exercise ${e.slug} needs an answer key`);
    }
    if (
      !["multiple_choice", "fill_blanks", "predict_output"].includes(e.type) &&
      e.tests.filter((t) => t.mandatory).length === 0
    ) {
      throw new Error(`${slug}: exercise ${e.slug} needs at least one mandatory test`);
    }
  }
  for (const ref of referenced) {
    if (!exercises.some((e) => e.slug === ref))
      throw new Error(`${slug}: lesson references unknown exercise ${ref}`);
  }
  if (meta.completion.knowledgeCheck && quiz.length === 0) {
    throw new Error(`${slug}: completion requires a knowledge check but quiz.yaml is missing`);
  }
  return { slug, meta, translations, exercises, quiz };
}

async function saveLesson(
  lesson: ReturnType<typeof loadLesson>,
  topicId: string,
  position: number,
  directionSlug: string,
) {
  if (!db) return;
  report.lessons++;
  const { meta } = lesson;
  const existing = await must(
    db.from("lessons").select("id, content_version").eq("slug", lesson.slug).maybeSingle(),
    "lesson lookup",
  );
  const lessonRow = await row(
    db
      .from("lessons")
      .upsert(
        {
          slug: lesson.slug,
          topic_id: topicId,
          position,
          difficulty: meta.difficulty,
          estimated_minutes: meta.minutes,
          completion_rule: meta.completion as unknown as Json,
          status: "published",
          published_at: new Date().toISOString(),
        },
        { onConflict: "slug" },
      )
      .select("id, content_version")
      .single(),
    `lesson ${lesson.slug}`,
  );
  lessonIds.set(lesson.slug, lessonRow.id);
  pendingLinks.push({ lesson: lesson.slug, prerequisites: meta.prerequisites, related: meta.related });

  let changed = !existing;
  for (const locale of LOCALES) {
    const t = lesson.translations[locale];
    if (!t) continue;
    const current = await must(
      db
        .from("lesson_translations")
        .select("body, title")
        .eq("lesson_id", lessonRow.id)
        .eq("locale", locale)
        .maybeSingle(),
      "translation lookup",
    );
    const body = t.doc as unknown as Json;
    if (current && stable(current.body) === stable(body) && current.title === t.title) continue;
    changed = true;
    const versionInfo = {
      ...meta.version,
      notes: meta.version.notes?.[locale] ?? undefined,
    } as unknown as Json;
    await must(
      db.from("lesson_translations").upsert({
        lesson_id: lessonRow.id,
        locale,
        title: t.title,
        summary: t.summary,
        objectives: t.objectives,
        body,
        body_text: documentToText(t.doc),
        version_info: versionInfo,
        status: "published",
      }),
      `translation ${lesson.slug}/${locale}`,
    );
  }

  if (changed) {
    const version = (existing?.content_version ?? 0) + 1;
    await must(
      db.from("lessons").update({ content_version: version }).eq("id", lessonRow.id),
      "version bump",
    );
    for (const locale of LOCALES) {
      const t = lesson.translations[locale];
      if (!t) continue;
      await must(
        db.from("content_versions").upsert(
          {
            entity_type: "lesson",
            entity_id: lessonRow.id,
            locale,
            version,
            snapshot: {
              title: t.title,
              summary: t.summary,
              objectives: t.objectives,
              body: t.doc,
            } as unknown as Json,
            note: `Imported from src/content (${directionSlug})`,
          },
          { onConflict: "entity_type,entity_id,locale,version" },
        ),
        "version snapshot",
      );
    }
  }

  await must(db.from("lesson_references").delete().eq("lesson_id", lessonRow.id), "clear references");
  await must(
    db
      .from("lesson_references")
      .insert(meta.references.map((r, i) => ({ lesson_id: lessonRow.id, ...r, position: i }))),
    "references",
  );

  const exerciseJobs = lesson.exercises.map((ex, index) => async () => {
    report.exercises++;
    const exRow = await row(
      db
        .from("exercises")
        .upsert(
          {
            slug: ex.slug,
            lesson_id: lessonRow.id,
            type: ex.type,
            difficulty: ex.difficulty,
            position: index,
            xp_reward: ex.xp ?? null,
            runtime: ex.runtime,
            status: "published",
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      `exercise ${ex.slug}`,
    );
    await must(
      db.from("exercise_translations").upsert(
        LOCALES.map((locale) => ({
          exercise_id: exRow.id,
          locale,
          title: ex[locale].title,
          objective: ex[locale].objective,
          prompt: md(ex[locale].prompt),
          requirements: ex[locale].requirements,
          starter_code: ex[locale].starter,
          options: ex[locale].options as unknown as Json,
          hints: ex[locale].hints,
        })),
      ),
      "exercise translations",
    );
    if (ex.tests.length) {
      await must(
        db.from("exercise_tests").upsert(
          ex.tests.map((t, i) => ({
            exercise_id: exRow.id,
            key: t.key,
            name: t.name,
            kind: t.kind,
            code: t.code,
            mandatory: t.mandatory,
            position: i,
          })),
          { onConflict: "exercise_id,key" },
        ),
        "exercise tests",
      );
    }
    if (ex.answer) {
      await must(
        db.from("exercise_answer_keys").upsert({ exercise_id: exRow.id, answer: ex.answer as Json }),
        "answer key",
      );
    }
    await must(
      db.from("exercise_solutions").upsert(
        LOCALES.map((locale) => ({
          exercise_id: exRow.id,
          locale,
          solution_code: ex[locale].solution,
          explanation: md(ex[locale].explanation),
        })),
      ),
      "solutions",
    );
  });
  await inParallel(exerciseJobs, 2);

  if (lesson.quiz.length) {
    const bank = await row(
      db
        .from("question_banks")
        .upsert(
          { slug: `kc-${lesson.slug}`, lesson_id: lessonRow.id, title: `Knowledge check: ${lesson.slug}` },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      "question bank",
    );
    for (const [i, q] of lesson.quiz.entries()) {
      report.questions++;
      const qRow = await row(
        db
          .from("questions")
          .upsert(
            {
              bank_id: bank.id,
              key: q.key,
              type: q.type,
              difficulty: q.difficulty,
              status: "published",
              position: i,
            },
            { onConflict: "bank_id,key" },
          )
          .select("id")
          .single(),
        `question ${q.key}`,
      );
      await must(
        db.from("question_translations").upsert(
          LOCALES.map((locale) => ({
            question_id: qRow.id,
            locale,
            prompt: q.prompt[locale],
            code: q.code ?? null,
            options: q.options[locale] as unknown as Json,
          })),
        ),
        "question translations",
      );
      await must(
        db.from("question_answer_keys").upsert({
          question_id: qRow.id,
          correct: q.correct as Json,
          explanation: q.explanation as unknown as Json,
        }),
        "question key",
      );
    }
  }
}

async function importExams(dir: string, directionId: string) {
  const path = join(dir, "exams.yaml");
  if (!db || !existsSync(path)) return;
  const exams = (parseYaml(readFileSync(path, "utf8")) as unknown[]).map((e) => examSource.parse(e));
  const wanted = onlyLesson ? exams.filter((e) => e.banks.includes(onlyLesson)) : exams;
  const examJobs = wanted.map((exam) => async () => {
    const moduleId = exam.scope.module
      ? (
          await row(
            db
              .from("modules")
              .select("id")
              .eq("direction_id", directionId)
              .eq("slug", exam.scope.module)
              .single(),
            "exam module",
          )
        ).id
      : null;
    const saved = await row(
      db
        .from("exams")
        .upsert(
          {
            slug: exam.slug,
            kind: exam.kind,
            direction_id: directionId,
            module_id: moduleId,
            question_count: exam.questionCount,
            pass_threshold: exam.passThreshold,
            xp_reward: exam.xp ?? null,
            status: "published",
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      `exam ${exam.slug}`,
    );
    await must(
      db.from("exam_translations").upsert(
        LOCALES.map((locale) => ({
          exam_id: saved.id,
          locale,
          title: exam.title[locale],
          description: exam.description[locale],
        })),
      ),
      "exam translations",
    );
    for (const lessonSlug of exam.banks) {
      const bank = await row(
        db.from("question_banks").select("id").eq("slug", `kc-${lessonSlug}`).single(),
        `bank kc-${lessonSlug}`,
      );
      await must(db.from("exam_banks").upsert({ exam_id: saved.id, bank_id: bank.id }), "exam bank");
    }
    for (const [i, exSlug] of exam.tasks.entries()) {
      const ex = await row(db.from("exercises").select("id").eq("slug", exSlug).single(), `task ${exSlug}`);
      await must(
        db.from("exam_tasks").upsert({ exam_id: saved.id, exercise_id: ex.id, position: i }),
        "exam task",
      );
    }
  });
  await inParallel(examJobs);
}

function loadProjects(dir: string): LearningProjectSource[] {
  const folder = join(dir, "projects");
  if (!existsSync(folder)) return [];
  return readdirSync(folder)
    .filter((f) => f.endsWith(".yaml"))
    .map((file) => {
      const project = yamlFile(join(folder, file), learningProjectSource);
      const keys = project.steps.flatMap((step) => step.tests.map((t) => t.key));
      const twice = keys.find((key, i) => keys.indexOf(key) !== i);
      if (twice) throw new Error(`${join(folder, file)}: two tests have the key ${twice}`);
      for (const locale of LOCALES) {
        markdownToDocument(project.brief[locale]);
        for (const step of project.steps) markdownToDocument(step.body[locale]);
      }
      return project;
    });
}

async function saveProjects(projects: LearningProjectSource[], directionId: string) {
  if (!db) return;
  for (const p of projects) {
    report.projects++;
    const moduleId = p.module
      ? (
          await row(
            db.from("modules").select("id").eq("direction_id", directionId).eq("slug", p.module).single(),
            "project module",
          )
        ).id
      : null;
    const saved = await row(
      db
        .from("learning_projects")
        .upsert(
          {
            slug: p.slug,
            kind: p.kind,
            direction_id: directionId,
            module_id: moduleId,
            runtime: p.runtime,
            difficulty: p.difficulty,
            estimated_minutes: p.minutes,
            starter_files: { main: p.starter },
            xp_reward: p.xp ?? null,
            position: p.position,
            status: "published",
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single(),
      `project ${p.slug}`,
    );
    await must(
      db.from("learning_project_translations").upsert(
        LOCALES.map((locale) => ({
          project_id: saved.id,
          locale,
          title: p.title[locale],
          brief: md(p.brief[locale]),
          requirements: p.requirements[locale],
          steps: p.steps.map((s) => ({
            title: s.title[locale],
            body: markdownToDocument(s.body[locale]),
            hints: s.hints[locale],
          })) as unknown as Json,
        })),
      ),
      "project translations",
    );
    await must(
      db.from("learning_project_tests").upsert(
        p.steps.flatMap((step, s) =>
          step.tests.map((t, i) => ({
            project_id: saved.id,
            key: t.key,
            name: t.name,
            kind: t.kind,
            code: t.code,
            mandatory: t.mandatory,
            step: s + 1,
            position: i,
          })),
        ),
        { onConflict: "project_id,key" },
      ),
      "project tests",
    );
    await must(
      db
        .from("learning_project_solutions")
        .upsert(projectSolutions(p).map((code, i) => ({ project_id: saved.id, step: i + 1, code }))),
      "project solutions",
    );
  }
}

async function linkLessons() {
  if (!db) return;
  for (const link of directionLinks) {
    await must(
      db.from("direction_prerequisites").delete().eq("direction_id", link.id),
      "clear direction prerequisites",
    );
    for (const slug of link.prerequisites) {
      const target = await must(
        db.from("directions").select("id").eq("slug", slug).maybeSingle(),
        "direction lookup",
      );
      if (!target) {
        report.warnings.push(`${link.slug}: prerequisite direction ${slug} not imported yet`);
        continue;
      }
      await must(
        db.from("direction_prerequisites").insert({ direction_id: link.id, prerequisite_id: target.id }),
        "direction prerequisite",
      );
    }
  }
  const linkJobs = pendingLinks.map((link) => async () => {
    const id = lessonIds.get(link.lesson)!;
    await must(db.from("lesson_prerequisites").delete().eq("lesson_id", id), "clear prerequisites");
    await must(db.from("lesson_related").delete().eq("lesson_id", id), "clear related");
    for (const [table, column, slugs] of [
      ["lesson_prerequisites", "prerequisite_id", link.prerequisites],
      ["lesson_related", "related_id", link.related],
    ] as const) {
      for (const slug of slugs) {
        const target =
          lessonIds.get(slug) ??
          (await must(db.from("lessons").select("id").eq("slug", slug).maybeSingle(), "link lookup"))?.id;
        if (!target) {
          report.warnings.push(
            `${link.lesson}: unknown ${table === "lesson_related" ? "related" : "prerequisite"} lesson ${slug}`,
          );
          continue;
        }
        await must(db.from(table).insert({ lesson_id: id, [column]: target } as never), table);
      }
    }
  });
  await inParallel(linkJobs);
}

async function main() {
  if (!existsSync(ROOT)) throw new Error(`No content folder at ${ROOT}`);
  const dirs = readdirSync(ROOT, { withFileTypes: true })
    .filter((d) => d.isDirectory() && (!filter || d.name.includes(filter)))
    .map((d) => join(ROOT, d.name));
  for (const dir of dirs) await importDirection(dir);
  if (onlyLesson && !dryRun && report.lessons === 0) throw new Error(`No lesson named ${onlyLesson}`);
  await linkLessons();

  console.log(
    `${dryRun ? "Validated" : "Imported"} ${report.directions} directions, ${report.lessons} lessons, ${report.exercises} exercises, ${report.questions} questions, ${report.projects} projects.`,
  );
  if (report.missing.length) console.log(`Missing translations:\n  ${report.missing.join("\n  ")}`);
  if (report.warnings.length) console.log(`Warnings:\n  ${report.warnings.join("\n  ")}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
