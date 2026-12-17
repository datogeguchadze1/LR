import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/feedback";
import { StudentActions } from "@/features/admin/user-components";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Student" };

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  const [{ id }, , locale] = await Promise.all([params, requireAdminPage(), getLocale()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const t = await getDictionary(locale);
  const u = t.admin.users;
  const supabase = await createClient();
  const { data: rows } = await supabase.rpc("admin_student_stats", {});
  const student = rows?.find((r) => r.id === id);
  if (!student) notFound();

  // Admin read access to progress, attempts and XP comes from RLS; projects and notes are not readable.
  const [{ data: xp }, { data: attempts }, { data: completed }] = await Promise.all([
    supabase.from("xp_transactions").select("source, amount").eq("user_id", id),
    supabase
      .from("exam_attempts")
      .select("score, passed, submitted_at, exams(exam_translations(locale, title))")
      .eq("user_id", id)
      .not("submitted_at", "is", null)
      .order("submitted_at", { ascending: false })
      .limit(20),
    supabase
      .from("lesson_progress")
      .select("completed_at, lessons(slug, lesson_translations(locale, title))")
      .eq("user_id", id)
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(50),
  ]);
  const bySource = new Map<string, number>();
  for (const row of xp ?? []) bySource.set(row.source, (bySource.get(row.source) ?? 0) + row.amount);
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "medium" });

  const stats = [
    { label: u.xp, value: student.xp_total },
    { label: u.lessons, value: student.lessons_completed },
    { label: u.exercises, value: student.exercises_passed },
    { label: u.exams, value: student.exams_passed },
  ];

  return (
    <main id="main" className="max-w-5xl px-4 py-8 sm:px-8">
      <Link href="/admin/users" className="text-sm text-subtle hover:text-fg">
        {u.back}
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.01em]">{student.display_name}</h1>
        <Badge tone={student.status === "active" ? "success" : "warning"}>
          {student.status === "active" ? u.active : u.suspended}
        </Badge>
      </div>
      <p className="mt-1 text-sm text-muted">
        {student.email} · {u.joined.replace("{date}", dateFormat.format(new Date(student.created_at)))} ·{" "}
        {u.lastSignIn}:{" "}
        {student.last_sign_in_at ? dateFormat.format(new Date(student.last_sign_in_at)) : u.never}
      </p>

      <div className="mt-6">
        <StudentActions
          id={student.id}
          name={student.display_name}
          email={student.email}
          suspended={student.status === "suspended"}
        />
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 rounded-lg border border-border p-5 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label}>
            <dt className="text-xs text-subtle">{s.label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="learning-title" className="rounded-lg border border-border p-5">
          <h2 id="learning-title" className="text-sm font-semibold text-subtle">
            {u.learning}
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {(completed ?? []).map((row, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="truncate">
                  {row.lessons
                    ? (pick(row.lessons.lesson_translations, locale)?.title ?? row.lessons.slug)
                    : ""}
                </span>
                <span className="shrink-0 text-xs text-subtle">
                  {dateFormat.format(new Date(row.completed_at!))}
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="exam-title" className="rounded-lg border border-border p-5">
          <h2 id="exam-title" className="text-sm font-semibold text-subtle">
            {u.examResults}
          </h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {(attempts ?? []).map((a, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="truncate">
                  {a.exams ? (pick(a.exams.exam_translations, locale)?.title ?? "") : ""}
                </span>
                <Badge tone={a.passed ? "success" : "warning"}>{Math.round(Number(a.score ?? 0))}%</Badge>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="xp-title" className="rounded-lg border border-border p-5 lg:col-span-2">
          <h2 id="xp-title" className="text-sm font-semibold text-subtle">
            {u.xpBreakdown}
          </h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            {[...bySource.entries()].map(([source, amount]) => (
              <div key={source}>
                <dt className="text-xs text-subtle">{source}</dt>
                <dd className="font-medium tabular-nums">{amount}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-subtle">{u.xpNote}</p>
        </section>
      </div>
    </main>
  );
}
