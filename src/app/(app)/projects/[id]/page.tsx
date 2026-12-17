import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectEditor } from "@/features/projects/components";
import { requireUserPage } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  const [{ id }, user] = await Promise.all([params, requireUserPage()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await createClient();
  // RLS returns the project only to its owner; anyone else gets a 404.
  const { data: project } = await supabase
    .from("projects")
    .select("id, name, kind, folders, total_bytes, project_files(path)")
    .eq("id", id)
    .maybeSingle();
  if (!project) notFound();

  return (
    <main id="main" className="flex h-[calc(100dvh-3.5rem)] min-h-[32rem] flex-col">
      <h1 className="sr-only">{project.name}</h1>
      <ProjectEditor
        userId={user.id}
        project={{
          id: project.id,
          name: project.name,
          kind: project.kind as "browser" | "node",
          totalBytes: Number(project.total_bytes),
        }}
        paths={project.project_files.map((f) => f.path).sort()}
        folders={project.folders}
      />
    </main>
  );
}
