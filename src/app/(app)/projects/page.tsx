import type { Metadata } from "next";
import { ProjectList } from "@/features/projects/components";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage() {
  const [user, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const t = await getDictionary(locale);
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id, name, kind, file_count, total_bytes, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  return (
    <main id="main" className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.projects.title}</h1>
      <p className="mt-2 max-w-3xl text-muted">{t.projects.lead}</p>
      <ProjectList
        locale={locale}
        projects={(data ?? []).map((p) => ({
          id: p.id,
          name: p.name,
          kind: p.kind as "browser" | "node",
          fileCount: p.file_count,
          totalBytes: Number(p.total_bytes),
          updatedAt: p.updated_at,
        }))}
      />
    </main>
  );
}
