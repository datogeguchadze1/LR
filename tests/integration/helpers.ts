import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import type { Database } from "@/lib/supabase/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publishable = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const secret = process.env.SUPABASE_SECRET_KEY!;

if (!url || !publishable || !secret) {
  throw new Error(
    "Integration tests need NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY",
  );
}
if (!/127\.0\.0\.1|localhost/.test(url)) {
  throw new Error("Refusing to run integration tests against a non-local Supabase URL");
}

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export type Client = SupabaseClient<Database>;

export const service: Client = createClient<Database>(url, secret, noSession);
export const anon = (): Client => createClient<Database>(url, publishable, noSession);

export type TestUser = { id: string; email: string; client: Client };

const created: string[] = [];

export async function createStudent(label: string): Promise<TestUser> {
  const email = `${label}-${randomUUID().slice(0, 8)}@test.codecraft.local`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: label },
  });
  if (error) throw error;
  created.push(data.user.id);
  const client = anon();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw signInError;
  return { id: data.user.id, email, client };
}

export async function deleteCreatedUsers() {
  for (const id of created.splice(0)) {
    await service.auth.admin.deleteUser(id);
  }
}

/** Inserts a published direction > module > topic > lesson chain. Returns ids. */
export async function seedLesson(opts: { completionRule?: Record<string, unknown> } = {}) {
  const tag = randomUUID().slice(0, 8);
  const ins = async <T extends keyof Database["public"]["Tables"]>(
    table: T,
    row: Database["public"]["Tables"][T]["Insert"],
  ) => {
    const { data, error } = await service
      .from(table)
      .insert(row as never)
      .select()
      .single();
    if (error) throw new Error(`${table}: ${error.message}`);
    return data as unknown as Database["public"]["Tables"][T]["Row"];
  };

  const direction = await ins("directions", { slug: `dir-${tag}`, kind: "core", status: "published" });
  await ins("direction_translations", {
    direction_id: direction.id,
    locale: "en",
    title: `Direction ${tag}`,
  });
  const mod = await ins("modules", { direction_id: direction.id, slug: `mod-${tag}`, status: "published" });
  const topic = await ins("topics", { module_id: mod.id, slug: `top-${tag}`, status: "published" });
  const lesson = await ins("lessons", {
    topic_id: topic.id,
    slug: `les-${tag}`,
    status: "published",
    completion_rule: (opts.completionRule ?? { read: true }) as never,
  });
  await ins("lesson_translations", {
    lesson_id: lesson.id,
    locale: "en",
    title: `Lesson ${tag}`,
    body: { blocks: [{ type: "paragraph", text: "secret lesson body" }] } as never,
    body_text: "secret lesson body",
    status: "published",
  });
  return { tag, directionId: direction.id, moduleId: mod.id, topicId: topic.id, lessonId: lesson.id, ins };
}

export async function deleteDirection(id: string) {
  await service.from("directions").delete().eq("id", id);
}
