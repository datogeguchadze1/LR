import "server-only";
import { getDirections, pick } from "@/features/learn/queries";
import type { XpSummary } from "@/features/progress/levels";
import type { Locale } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";

export type LessonLink = {
  slug: string;
  title: string;
  directionSlug: string;
  directionTitle: string;
  completed: boolean;
};

export type DashboardData = {
  xp: XpSummary;
  lessonsCompleted: number;
  lessonsTotal: number;
  directionsCompleted: number;
  directionsStarted: number;
  examsPassed: number;
  continueLesson: LessonLink | null;
  recommended: LessonLink | null;
  recent: (LessonLink & { visitedAt: string })[];
  directions: Awaited<ReturnType<typeof getDirections>>;
  exams: { title: string; score: number; passed: boolean; submittedAt: string }[];
};

export async function getDashboard(locale: Locale, userId: string): Promise<DashboardData> {
  const supabase = await createClient();
  const [
    directions,
    xpResult,
    { data: visits },
    { data: lessons },
    { data: attempts },
    { data: passedRows },
  ] = await Promise.all([
    getDirections(locale, userId),
    supabase.rpc("xp_summary", {}),
    supabase
      .from("lesson_progress")
      .select("lesson_id, last_visited_at, completed_at")
      .eq("user_id", userId)
      .order("last_visited_at", { ascending: false })
      .limit(50),
    supabase
      .from("lessons")
      .select(
        "id, slug, position, lesson_translations(locale, title), topics!inner(position, modules!inner(position, directions!inner(id, slug, kind, position)))",
      ),
    supabase
      .from("exam_attempts")
      .select("score, passed, submitted_at, exams!inner(exam_translations(locale, title))")
      .eq("user_id", userId)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(5),
    supabase.from("exam_attempts").select("exam_id").eq("user_id", userId).eq("passed", true),
  ]);

  const completed = new Set((visits ?? []).filter((v) => v.completed_at).map((v) => v.lesson_id));
  // The visit query is limited; completion totals come from the directions summary.
  const lessonsCompleted = directions.reduce((n, d) => n + d.completedCount, 0);
  const lessonsTotal = directions.reduce((n, d) => n + d.lessonCount, 0);
  const directionTitle = new Map(directions.map((d) => [d.slug, d.title]));

  // Reading order: core before specializations, then direction, module, topic, lesson position.
  const ordered = [...(lessons ?? [])].sort((a, b) => {
    const da = a.topics.modules.directions;
    const db = b.topics.modules.directions;
    return (
      (da.kind === db.kind ? 0 : da.kind === "core" ? -1 : 1) ||
      da.position - db.position ||
      a.topics.modules.position - b.topics.modules.position ||
      a.topics.position - b.topics.position ||
      a.position - b.position
    );
  });
  const toLink = (lesson: (typeof ordered)[number]): LessonLink => ({
    slug: lesson.slug,
    title: pick(lesson.lesson_translations, locale)?.title ?? lesson.slug,
    directionSlug: lesson.topics.modules.directions.slug,
    directionTitle: directionTitle.get(lesson.topics.modules.directions.slug) ?? "",
    completed: completed.has(lesson.id),
  });
  const byId = new Map(ordered.map((l) => [l.id, l]));

  const recent = (visits ?? []).slice(0, 5).flatMap((v) => {
    const lesson = byId.get(v.lesson_id);
    return lesson ? [{ ...toLink(lesson), visitedAt: v.last_visited_at }] : [];
  });

  const lastIncomplete = (visits ?? []).find((v) => !v.completed_at && byId.has(v.lesson_id));
  const continueLesson = lastIncomplete ? toLink(byId.get(lastIncomplete.lesson_id)!) : null;

  // Recommended: the next unfinished lesson in the direction the student is working in,
  // otherwise the first unfinished lesson in reading order.
  const currentDirection = recent[0]?.directionSlug;
  const nextInDirection = ordered.find(
    (l) =>
      l.topics.modules.directions.slug === currentDirection &&
      !completed.has(l.id) &&
      l.slug !== continueLesson?.slug,
  );
  const nextOverall = ordered.find((l) => !completed.has(l.id) && l.slug !== continueLesson?.slug);
  const recommendedLesson = nextInDirection ?? nextOverall;

  const xp = (xpResult.data as XpSummary | null) ?? { total: 0, level: 1, levelStart: 0, nextLevelAt: null };

  return {
    xp,
    lessonsCompleted,
    lessonsTotal,
    directionsCompleted: directions.filter((d) => d.lessonCount > 0 && d.completedCount === d.lessonCount)
      .length,
    directionsStarted: directions.filter((d) => d.completedCount > 0).length,
    examsPassed: new Set((passedRows ?? []).map((r) => r.exam_id)).size,
    continueLesson,
    recommended: recommendedLesson ? toLink(recommendedLesson) : null,
    recent,
    directions,
    exams: (attempts ?? []).map((a) => ({
      title: pick(a.exams.exam_translations, locale)?.title ?? "",
      score: Number(a.score ?? 0),
      passed: Boolean(a.passed),
      submittedAt: a.submitted_at!,
    })),
  };
}
