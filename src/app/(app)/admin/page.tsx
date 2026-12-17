import type { Metadata } from "next";
import { pick } from "@/features/learn/queries";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Administration" };

export default async function AdminOverviewPage() {
  const [, locale] = await Promise.all([requireAdminPage(), getLocale()]);
  const t = await getDictionary(locale);
  const o = t.admin.overview;
  const supabase = await createClient();
  const [{ data: students }, { data: directions }, { count: exercises }, { count: exams }] =
    await Promise.all([
      supabase.rpc("admin_student_stats", {}),
      supabase
        .from("directions")
        .select(
          "id, kind, position, status, direction_translations(locale, title), modules(topics(lessons(id, status, lesson_translations(locale, status))))",
        )
        .order("kind")
        .order("position"),
      supabase.from("exercises").select("id", { count: "exact", head: true }).eq("status", "published"),
      supabase.from("exams").select("id", { count: "exact", head: true }).eq("status", "published"),
    ]);

  const rows = (directions ?? []).map((d) => {
    const lessons = d.modules.flatMap((m) => m.topics.flatMap((tp) => tp.lessons));
    const published = (locale: string) =>
      lessons.filter((l) =>
        l.lesson_translations.some((tr) => tr.locale === locale && tr.status === "published"),
      ).length;
    return {
      id: d.id,
      title: pick(d.direction_translations, locale)?.title ?? "",
      total: lessons.length,
      en: published("en"),
      ka: published("ka"),
    };
  });
  const totalLessons = rows.reduce((n, r) => n + r.en, 0);
  const missingKa = rows.reduce((n, r) => n + (r.total - r.ka), 0);

  const cards = [
    { label: o.students, value: students?.length ?? 0 },
    { label: o.active, value: students?.filter((s) => s.status === "active").length ?? 0 },
    { label: o.suspended, value: students?.filter((s) => s.status === "suspended").length ?? 0 },
    { label: o.lessons, value: totalLessons },
    { label: o.missingKa, value: missingKa },
    { label: o.exercises, value: exercises ?? 0 },
    { label: o.exams, value: exams ?? 0 },
  ];

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.admin.title}</h1>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {cards.map((c) => (
          <div key={c.label} className="rounded-lg border border-border p-4">
            <dt className="text-xs text-subtle">{c.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{c.value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="completeness-title" className="mt-8">
        <h2 id="completeness-title" className="text-base font-semibold">
          {o.completeness}
        </h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs text-subtle">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  {o.direction}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {o.english}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {o.georgian}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2">{r.title}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {r.en} / {r.total}
                  </td>
                  <td className={`px-3 py-2 text-right tabular-nums ${r.ka < r.total ? "text-warning" : ""}`}>
                    {r.ka} / {r.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
