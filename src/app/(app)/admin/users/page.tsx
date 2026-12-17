import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Badge, EmptyState } from "@/components/ui/feedback";
import { AddStudentButtons } from "@/features/admin/user-components";
import { requireAdminPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Students" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const [, locale, params] = await Promise.all([requireAdminPage(), getLocale(), searchParams]);
  const t = await getDictionary(locale);
  const u = t.admin.users;
  const q = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const supabase = await createClient();
  const { data: students } = await supabase.rpc("admin_student_stats", q ? { p_search: q } : {});
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "medium" });

  return (
    <main id="main" className="px-4 py-8 sm:px-8">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{u.title}</h1>
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <form action="/admin/users" role="search" className="w-full max-w-sm">
          <label className="relative block">
            <span className="sr-only">{u.search}</span>
            <Search
              className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-subtle"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={q}
              placeholder={u.search}
              className="h-9 w-full rounded-md border border-border-strong bg-bg pr-3 pl-8 text-sm outline-none focus-visible:border-accent"
            />
          </label>
        </form>
        <AddStudentButtons />
      </div>

      {!students?.length ? (
        <EmptyState className="mt-8" title={u.empty} />
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs text-subtle">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">
                  {u.displayName}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {u.status}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {u.xp}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {u.lessons}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {u.exercises}
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  {u.exams}
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  {u.lastActivity}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-surface">
                  <td className="px-3 py-2">
                    <Link href={`/admin/users/${s.id}`} className="font-medium hover:text-accent">
                      {s.display_name}
                    </Link>
                    <span className="block text-xs text-subtle">{s.email}</span>
                  </td>
                  <td className="px-3 py-2">
                    <Badge tone={s.status === "active" ? "success" : "warning"}>
                      {s.status === "active" ? u.active : u.suspended}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.xp_total}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.lessons_completed}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.exercises_passed}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{s.exams_passed}</td>
                  <td className="px-3 py-2 text-muted">
                    {s.last_activity_at ? dateFormat.format(new Date(s.last_activity_at)) : u.never}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
