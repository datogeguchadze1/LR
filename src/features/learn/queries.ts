import "server-only";
import { cache } from "react";
import { document as documentSchema, type LessonDocument } from "@/features/content/blocks";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

/** Guests have no progress, and no access to the progress tables. */
const noProgress = { data: null };

type Translated = { locale: string; title: string; summary?: string };

/** Picks the requested locale, falling back to English. */
export function pick<T extends { locale: string }>(
  rows: T[] | null | undefined,
  locale: Locale,
): T | undefined {
  return rows?.find((r) => r.locale === locale) ?? rows?.find((r) => r.locale === "en");
}

export type DirectionSummary = {
  id: string;
  slug: string;
  kind: "core" | "specialization";
  position: number;
  icon: string;
  title: string;
  summary: string;
  lessonCount: number;
  completedCount: number;
  prerequisites: { slug: string; title: string }[];
};

export const getDirections = cache(
  async (locale: Locale, userId: string | null): Promise<DirectionSummary[]> => {
    const supabase = await createClient();
    const [{ data: directions }, { data: lessons }, { data: progress }, { data: prereqs }] =
      await Promise.all([
        supabase
          .from("directions")
          .select("id, slug, kind, position, icon, direction_translations(locale, title, summary)")
          .order("kind")
          .order("position"),
        supabase.from("lessons").select("id, topics!inner(modules!inner(direction_id))"),
        userId
          ? supabase
              .from("lesson_progress")
              .select("lesson_id")
              .eq("user_id", userId)
              .not("completed_at", "is", null)
          : noProgress,
        supabase.from("direction_prerequisites").select("direction_id, prerequisite_id"),
      ]);

    const done = new Set((progress ?? []).map((p) => p.lesson_id));
    const totals = new Map<string, { total: number; done: number }>();
    for (const lesson of lessons ?? []) {
      const directionId = lesson.topics.modules.direction_id;
      const entry = totals.get(directionId) ?? { total: 0, done: 0 };
      entry.total += 1;
      if (done.has(lesson.id)) entry.done += 1;
      totals.set(directionId, entry);
    }

    const list = (directions ?? []).map((d) => {
      const t = pick(d.direction_translations, locale);
      return {
        id: d.id,
        slug: d.slug,
        kind: d.kind,
        position: d.position,
        icon: d.icon,
        title: t?.title ?? d.slug,
        summary: t?.summary ?? "",
        lessonCount: totals.get(d.id)?.total ?? 0,
        completedCount: totals.get(d.id)?.done ?? 0,
        prerequisites: [] as { slug: string; title: string }[],
      };
    });
    const byId = new Map(list.map((d) => [d.id, d]));
    for (const p of prereqs ?? []) {
      const target = byId.get(p.prerequisite_id);
      if (target) byId.get(p.direction_id)?.prerequisites.push({ slug: target.slug, title: target.title });
    }
    return list;
  },
);

export type TreeLesson = {
  id: string;
  slug: string;
  title: string;
  difficulty: string;
  minutes: number;
  completed: boolean;
};
export type TreeTopic = { id: string; slug: string; title: string; lessons: TreeLesson[] };
export type TreeModule = { id: string; slug: string; title: string; summary: string; topics: TreeTopic[] };
export type DirectionTree = {
  id: string;
  slug: string;
  kind: "core" | "specialization";
  title: string;
  summary: string;
  modules: TreeModule[];
  /** Lessons in reading order, for previous/next navigation. */
  order: TreeLesson[];
};

export const getDirectionTree = cache(
  async (slug: string, locale: Locale, userId: string | null): Promise<DirectionTree | null> => {
    const supabase = await createClient();
    const { data: direction } = await supabase
      .from("directions")
      .select(
        `id, slug, kind, direction_translations(locale, title, summary),
         modules(id, slug, position, module_translations(locale, title, summary),
           topics(id, slug, position, topic_translations(locale, title),
             lessons(id, slug, position, difficulty, estimated_minutes, lesson_translations(locale, title))))`,
      )
      .eq("slug", slug)
      .maybeSingle();
    if (!direction) return null;

    const { data: progress } = userId
      ? await supabase
          .from("lesson_progress")
          .select("lesson_id")
          .eq("user_id", userId)
          .not("completed_at", "is", null)
      : noProgress;
    const done = new Set((progress ?? []).map((p) => p.lesson_id));

    const byPos = <T extends { position: number }>(a: T, b: T) => a.position - b.position;
    const order: TreeLesson[] = [];
    const modules = [...direction.modules].sort(byPos).map((m) => ({
      id: m.id,
      slug: m.slug,
      title: pick(m.module_translations, locale)?.title ?? m.slug,
      summary: pick(m.module_translations, locale)?.summary ?? "",
      topics: [...m.topics].sort(byPos).map((tp) => ({
        id: tp.id,
        slug: tp.slug,
        title: pick(tp.topic_translations, locale)?.title ?? tp.slug,
        lessons: [...tp.lessons].sort(byPos).map((l) => {
          const lesson: TreeLesson = {
            id: l.id,
            slug: l.slug,
            title: pick(l.lesson_translations as Translated[], locale)?.title ?? l.slug,
            difficulty: l.difficulty,
            minutes: l.estimated_minutes,
            completed: done.has(l.id),
          };
          order.push(lesson);
          return lesson;
        }),
      })),
    }));

    const t = pick(direction.direction_translations, locale);
    return {
      id: direction.id,
      slug: direction.slug,
      kind: direction.kind,
      title: t?.title ?? direction.slug,
      summary: t?.summary ?? "",
      modules,
      order,
    };
  },
);

export type VersionInfo = {
  ecmascript?: string;
  node?: string;
  browsers?: string;
  deprecated?: string[];
  notes?: string;
};

export type LessonPage = {
  id: string;
  slug: string;
  difficulty: string;
  minutes: number;
  contentVersion: number;
  updatedAt: string;
  locale: Locale;
  /** True when the requested language is missing and English is shown instead. */
  fallback: boolean;
  title: string;
  summary: string;
  objectives: string[];
  body: LessonDocument;
  versionInfo: VersionInfo;
  references: { title: string; url: string; source: string }[];
  prerequisites: { slug: string; title: string; directionSlug: string; completed: boolean }[];
  related: { slug: string; title: string; directionSlug: string }[];
  completionRule: { read?: boolean; knowledgeCheck?: boolean; exercises?: "all" | string[] };
  progress: { readAt: string | null; knowledgeCheckPassedAt: string | null; completedAt: string | null };
  hasKnowledgeCheck: boolean;
};

export const getLesson = cache(
  async (lessonSlug: string, locale: Locale, userId: string | null): Promise<LessonPage | null> => {
    const supabase = await createClient();
    const { data: lesson } = await supabase
      .from("lessons")
      .select(
        `id, slug, difficulty, estimated_minutes, content_version, updated_at, completion_rule,
         lesson_translations(locale, title, summary, objectives, body, version_info, updated_at),
         lesson_references(title, url, source, position)`,
      )
      .eq("slug", lessonSlug)
      .maybeSingle();
    if (!lesson) return null;
    const translation = pick(lesson.lesson_translations, locale);
    if (!translation) return null;

    const [{ data: prereqRows }, { data: relatedRows }, { data: progress }, { count: kcCount }] =
      await Promise.all([
        supabase.from("lesson_prerequisites").select("prerequisite_id").eq("lesson_id", lesson.id),
        supabase.from("lesson_related").select("related_id").eq("lesson_id", lesson.id),
        userId
          ? supabase
              .from("lesson_progress")
              .select("read_at, knowledge_check_passed_at, completed_at")
              .eq("user_id", userId)
              .eq("lesson_id", lesson.id)
              .maybeSingle()
          : noProgress,
        supabase
          .from("question_banks")
          .select("id", { count: "exact", head: true })
          .eq("lesson_id", lesson.id),
      ]);

    const linkedIds = [
      ...(prereqRows ?? []).map((r) => r.prerequisite_id),
      ...(relatedRows ?? []).map((r) => r.related_id),
    ];
    const linked = linkedIds.length
      ? ((
          await supabase
            .from("lessons")
            .select(
              "id, slug, lesson_translations(locale, title), topics!inner(modules!inner(directions!inner(slug)))",
            )
            .in("id", linkedIds)
        ).data ?? [])
      : [];
    const { data: linkedProgress } =
      userId && linkedIds.length
        ? await supabase
            .from("lesson_progress")
            .select("lesson_id")
            .eq("user_id", userId)
            .in("lesson_id", linkedIds)
            .not("completed_at", "is", null)
        : { data: [] };
    const completedLinked = new Set((linkedProgress ?? []).map((p) => p.lesson_id));
    const describe = (id: string) => {
      const l = linked.find((x) => x.id === id);
      if (!l) return null;
      return {
        slug: l.slug,
        title: pick(l.lesson_translations as Translated[], locale)?.title ?? l.slug,
        directionSlug: l.topics.modules.directions.slug,
      };
    };

    const parsed = documentSchema.safeParse(translation.body);

    return {
      id: lesson.id,
      slug: lesson.slug,
      difficulty: lesson.difficulty,
      minutes: lesson.estimated_minutes,
      contentVersion: lesson.content_version,
      updatedAt: translation.updated_at > lesson.updated_at ? translation.updated_at : lesson.updated_at,
      locale: translation.locale as Locale,
      fallback: translation.locale !== locale,
      title: translation.title,
      summary: translation.summary,
      objectives: translation.objectives,
      body: parsed.success ? parsed.data : { blocks: [] },
      versionInfo: (translation.version_info ?? {}) as VersionInfo,
      references: [...lesson.lesson_references].sort((a, b) => a.position - b.position),
      prerequisites: (prereqRows ?? [])
        .map((r) => describe(r.prerequisite_id))
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .map((x) => ({ ...x, completed: completedLinked.has(linked.find((l) => l.slug === x.slug)!.id) })),
      related: (relatedRows ?? [])
        .map((r) => describe(r.related_id))
        .filter((x): x is NonNullable<typeof x> => x !== null),
      completionRule: (lesson.completion_rule ?? {}) as LessonPage["completionRule"],
      progress: {
        readAt: progress?.read_at ?? null,
        knowledgeCheckPassedAt: progress?.knowledge_check_passed_at ?? null,
        completedAt: progress?.completed_at ?? null,
      },
      hasKnowledgeCheck: (kcCount ?? 0) > 0,
    };
  },
);

export type LessonExercise = {
  id: string;
  slug: string;
  type: string;
  difficulty: string;
  runtime: string;
  title: string;
  objective: string;
  prompt: LessonDocument;
  requirements: string[];
  starterCode: string;
  options: string[];
  hints: string[];
  tests: { id: string; name: string; kind: "unit" | "static" | "types"; code: string; mandatory: boolean }[];
  progress: { status: string; solutionRevealed: boolean; lastResult: unknown } | null;
};

export const getLessonExercises = cache(
  async (lessonId: string, locale: Locale, userId: string | null): Promise<LessonExercise[]> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("exercises")
      .select(
        `id, slug, type, difficulty, runtime, position,
         exercise_translations(locale, title, objective, prompt, requirements, starter_code, options, hints),
         exercise_tests(id, name, kind, code, mandatory, position)`,
      )
      .eq("lesson_id", lessonId)
      .order("position");
    const ids = (data ?? []).map((e) => e.id);
    const { data: progress } =
      userId && ids.length
        ? await supabase
            .from("exercise_progress")
            .select("exercise_id, status, solution_revealed, last_result")
            .eq("user_id", userId)
            .in("exercise_id", ids)
        : { data: [] };

    return (data ?? []).map((e) => {
      const t = pick(e.exercise_translations, locale);
      const p = progress?.find((x) => x.exercise_id === e.id);
      const prompt = documentSchema.safeParse(t?.prompt);
      return {
        id: e.id,
        slug: e.slug,
        type: e.type,
        difficulty: e.difficulty,
        runtime: e.runtime,
        title: t?.title ?? e.slug,
        objective: t?.objective ?? "",
        prompt: prompt.success ? prompt.data : { blocks: [] },
        requirements: t?.requirements ?? [],
        starterCode: t?.starter_code ?? "",
        options: Array.isArray(t?.options) ? (t.options as string[]) : [],
        hints: t?.hints ?? [],
        tests: [...e.exercise_tests]
          .sort((a, b) => a.position - b.position)
          .map((x) => ({
            id: x.id,
            name: x.name,
            kind: x.kind as "unit" | "static" | "types",
            code: x.code,
            mandatory: x.mandatory,
          })),
        progress: p
          ? { status: p.status, solutionRevealed: p.solution_revealed, lastResult: p.last_result }
          : null,
      };
    });
  },
);

export type KnowledgeQuestion = {
  id: string;
  type: "single_choice" | "multiple_choice" | "true_false" | "predict_output" | "fill_blanks";
  prompt: string;
  code: string | null;
  options: string[];
};

export const getKnowledgeCheck = cache(
  async (lessonId: string, locale: Locale): Promise<KnowledgeQuestion[]> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("questions")
      .select(
        "id, type, position, question_banks!inner(lesson_id), question_translations(locale, prompt, code, options)",
      )
      .eq("question_banks.lesson_id", lessonId)
      .order("position");
    return (data ?? []).map((q) => {
      const t = pick(q.question_translations, locale);
      return {
        id: q.id,
        type: q.type,
        prompt: t?.prompt ?? "",
        code: t?.code ?? null,
        options: Array.isArray(t?.options) ? (t.options as string[]) : [],
      };
    });
  },
);
