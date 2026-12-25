import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anon,
  createStudent,
  deleteCreatedUsers,
  deleteDirection,
  seedLesson,
  service,
  type TestUser,
} from "./helpers";

let a: TestUser;
let b: TestUser;
let seeded: Awaited<ReturnType<typeof seedLesson>>;
let draftDirectionId: string;

beforeAll(async () => {
  a = await createStudent("student-a");
  b = await createStudent("student-b");
  seeded = await seedLesson();
  const { data } = await service
    .from("directions")
    .insert({ slug: `draft-${seeded.tag}`, kind: "core", status: "draft" })
    .select()
    .single();
  draftDirectionId = data!.id;
});

afterAll(async () => {
  await deleteDirection(seeded.directionId);
  await deleteDirection(draftDirectionId);
  await deleteCreatedUsers();
});

describe("authentication", () => {
  it("rejects public self-registration", async () => {
    const { data, error } = await anon().auth.signUp({
      email: `intruder-${seeded.tag}@test.codecraft.local`,
      password: "a-long-enough-password",
    });
    expect(error).not.toBeNull();
    expect(data.user).toBeNull();
  });
});

describe("anonymous visitors", () => {
  it("can read published lessons but not drafts", async () => {
    const client = anon();
    const { data } = await client.from("lesson_translations").select("body").eq("lesson_id", seeded.lessonId);
    expect(JSON.stringify(data)).toContain("secret lesson body");
    const drafts = await client.from("directions").select("id").eq("id", draftDirectionId);
    expect(drafts.data).toEqual([]);

    await service.from("lessons").update({ status: "draft" }).eq("id", seeded.lessonId);
    const hidden = await client.from("lesson_translations").select("body").eq("lesson_id", seeded.lessonId);
    await service.from("lessons").update({ status: "published" }).eq("id", seeded.lessonId);
    expect(hidden.data).toEqual([]);
  });

  it("see only the exercises and questions of visible lessons", async () => {
    const make = async (lessonId: string | null, name: string) => {
      const slug = `${name}-${seeded.tag}`;
      const exercise = await seeded.ins("exercises", {
        lesson_id: lessonId,
        slug,
        type: "coding",
        status: "published",
      });
      await seeded.ins("exercise_translations", { exercise_id: exercise.id, locale: "en", title: slug });
      await seeded.ins("exercise_tests", { exercise_id: exercise.id, name: slug, code: "1" });
      const bank = await seeded.ins("question_banks", { lesson_id: lessonId, slug, title: slug });
      const question = await seeded.ins("questions", {
        bank_id: bank.id,
        type: "true_false",
        status: "published",
      });
      await seeded.ins("question_translations", { question_id: question.id, locale: "en", prompt: slug });
      return { exercise: exercise.id, bank: bank.id, question: question.id };
    };
    const open = await make(seeded.lessonId, "guest-open");
    const examOnly = await make(null, "guest-exam");
    try {
      const client = anon();
      const seen = async (ids: typeof open) =>
        (
          await Promise.all([
            client.from("exercises").select("id").eq("id", ids.exercise),
            client.from("exercise_translations").select("title").eq("exercise_id", ids.exercise),
            client.from("exercise_tests").select("id").eq("exercise_id", ids.exercise),
            client.from("question_banks").select("id").eq("id", ids.bank),
            client.from("questions").select("id").eq("id", ids.question),
            client.from("question_translations").select("prompt").eq("question_id", ids.question),
          ])
        ).map((r) => r.data?.length);
      expect(await seen(open)).toEqual([1, 1, 1, 1, 1, 1]);
      expect(await seen(examOnly)).toEqual([0, 0, 0, 0, 0, 0]);
    } finally {
      await service.from("exercises").delete().in("id", [open.exercise, examOnly.exercise]);
      await service.from("question_banks").delete().in("id", [open.bank, examOnly.bank]);
    }
  });

  it.each([
    "profiles",
    "user_settings",
    "app_config",
    "content_drafts",
    "content_versions",
    "exercise_answer_keys",
    "exercise_solutions",
    "question_answer_keys",
    "exams",
    "exam_translations",
    "learning_projects",
    "learning_project_tests",
    "learning_project_solutions",
    "lesson_progress",
    "exercise_progress",
    "xp_transactions",
    "notes",
    "bookmarks",
    "projects",
    "project_files",
  ] as const)("have no access to %s", async (table) => {
    const { data, error } = await anon().from(table).select("*").limit(1);
    expect(error?.code).toBe("42501");
    expect(data).toBeNull();
  });

  it("cannot change lessons", async () => {
    const client = anon();
    const update = await client.from("lessons").update({ position: 99 }).eq("id", seeded.lessonId);
    const remove = await client.from("lessons").delete().eq("id", seeded.lessonId);
    expect(update.error?.code).toBe("42501");
    expect(remove.error?.code).toBe("42501");
  });

  it("can read the public roadmap without lesson content", async () => {
    const { data, error } = await anon().rpc("public_roadmap", { p_locale: "en" });
    expect(error).toBeNull();
    const row = data!.find((r) => r.id === seeded.directionId)!;
    expect(row.lesson_count).toBe(1);
    expect(JSON.stringify(row)).not.toContain("secret lesson body");
  });

  it("cannot call learning functions", async () => {
    const { error } = await anon().rpc("mark_lesson_read", { p_lesson: seeded.lessonId });
    expect(error).not.toBeNull();
  });
});

describe("roles", () => {
  it("prevents a student from promoting themselves", async () => {
    const { error } = await a.client.from("profiles").update({ role: "admin" }).eq("id", a.id);
    expect(error).not.toBeNull();
    const { data } = await service.from("profiles").select("role").eq("id", a.id).single();
    expect(data!.role).toBe("student");
  });

  it("prevents a student from changing their status", async () => {
    const { error } = await a.client.from("profiles").update({ status: "active" }).eq("id", a.id);
    expect(error).not.toBeNull();
  });

  it("allows a student to change their display name", async () => {
    const { error } = await a.client.from("profiles").update({ display_name: "Renamed" }).eq("id", a.id);
    expect(error).toBeNull();
  });

  it("allows at most one admin, even for the service role", async () => {
    const { error } = await service.from("profiles").update({ role: "admin" }).eq("id", b.id);
    expect(error?.code).toBe("23505");
  });

  it("refuses a second admin bootstrap", async () => {
    const { data } = await service.rpc("bootstrap_admin", { target: b.id });
    expect(data).toBe("already_bootstrapped");
  });

  it("does not let students call the bootstrap function", async () => {
    const { error } = await a.client.rpc("bootstrap_admin", { target: a.id });
    expect(error).not.toBeNull();
  });

  it("does not let students read the bootstrap flag or edit config", async () => {
    const { data } = await a.client.from("app_config").select("key");
    expect(data!.map((r) => r.key)).not.toContain("admin_bootstrapped");
    const { error } = await a.client.from("app_config").update({ value: 1 }).eq("key", "xp_rules");
    const { data: rules } = await service.from("app_config").select("value").eq("key", "xp_rules").single();
    expect(error === null ? typeof rules!.value : "rejected").not.toBe("number");
  });
});

describe("cross-user isolation", () => {
  it("hides other students' profiles", async () => {
    const { data } = await a.client.from("profiles").select("id");
    expect(data!.map((r) => r.id)).toEqual([a.id]);
  });

  it("isolates notes", async () => {
    const { data: note, error } = await b.client
      .from("notes")
      .insert({ title: "B private", body_text: "private" })
      .select()
      .single();
    expect(error).toBeNull();
    const read = await a.client.from("notes").select("id").eq("id", note!.id);
    expect(read.data).toEqual([]);
    const upd = await a.client.from("notes").update({ title: "hacked" }).eq("id", note!.id).select();
    expect(upd.data ?? []).toEqual([]);
    const del = await a.client.from("notes").delete().eq("id", note!.id).select();
    expect(del.data ?? []).toEqual([]);
  });

  it("refuses notes inserted on behalf of another user", async () => {
    const { error } = await a.client.from("notes").insert({ user_id: b.id, title: "forged" });
    expect(error).not.toBeNull();
  });

  it("refuses attaching another user's folder to a note", async () => {
    const { data: folder } = await b.client
      .from("note_folders")
      .insert({ name: "B folder" })
      .select()
      .single();
    const { error } = await a.client.from("notes").insert({ title: "x", folder_id: folder!.id });
    expect(error).not.toBeNull();
  });

  it("isolates bookmarks and projects", async () => {
    await b.client
      .from("bookmarks")
      .insert({ target_type: "lesson", lesson_id: seeded.lessonId, title: "B" });
    const { data: project } = await b.client
      .from("projects")
      .insert({ name: "B app", kind: "browser" })
      .select()
      .single();
    expect((await a.client.from("bookmarks").select("id")).data).toEqual([]);
    expect((await a.client.from("projects").select("id").eq("id", project!.id)).data).toEqual([]);
  });
});

describe("search privacy", () => {
  it("never returns another student's notes or projects", async () => {
    const word = `privateword${seeded.tag}`;
    await b.client.from("notes").insert({ title: word, body_text: `${word} secret` });
    await b.client.from("projects").insert({ name: `${word} project`, kind: "browser" });
    const own = await b.client.rpc("search_all", { p_query: word, p_kinds: ["note", "project"] });
    expect(own.data?.map((r) => r.kind).sort()).toEqual(["note", "project"]);
    const other = await a.client.rpc("search_all", { p_query: word, p_kinds: ["note", "project"] });
    expect(other.error).toBeNull();
    expect(other.data).toEqual([]);
  });

  it("does not let anonymous visitors search", async () => {
    const { error } = await anon().rpc("search_all", { p_query: "closure" });
    expect(error).not.toBeNull();
  });
});

describe("protected content", () => {
  it("hides drafts from students", async () => {
    const { data } = await a.client.from("directions").select("id").eq("id", draftDirectionId);
    expect(data).toEqual([]);
  });

  it("hides answer keys and solutions from students", async () => {
    const ex = await seeded.ins("exercises", {
      lesson_id: seeded.lessonId,
      slug: `mc-${seeded.tag}`,
      type: "multiple_choice",
      status: "published",
    });
    await seeded.ins("exercise_answer_keys", { exercise_id: ex.id, answer: { correct: [1] } });
    await seeded.ins("exercise_solutions", { exercise_id: ex.id, locale: "en", solution_code: "solution" });
    expect((await a.client.from("exercise_answer_keys").select("*")).data).toEqual([]);
    expect((await a.client.from("exercise_solutions").select("*")).data).toEqual([]);
    expect((await a.client.from("question_answer_keys").select("*")).data).toEqual([]);
    expect((await a.client.from("exercises").select("id").eq("id", ex.id)).data).toHaveLength(1);
  });

  it("hides drafts and version history tables", async () => {
    expect((await a.client.from("content_drafts").select("*")).data).toEqual([]);
    expect((await a.client.from("content_versions").select("*")).data).toEqual([]);
  });

  it("blocks students from editing curriculum", async () => {
    const { data } = await a.client
      .from("lesson_translations")
      .update({ title: "defaced" })
      .eq("lesson_id", seeded.lessonId)
      .select();
    expect(data ?? []).toEqual([]);
  });
});

describe("XP integrity", () => {
  it("has no direct write access to the XP ledger", async () => {
    const { error } = await a.client
      .from("xp_transactions")
      .insert({ user_id: a.id, source: "exercise", source_id: seeded.lessonId, amount: 1000 });
    expect(error).not.toBeNull();
  });

  it("does not expose award_xp", async () => {
    const { error } = await a.client.rpc("award_xp" as never, {} as never);
    expect(error).not.toBeNull();
  });

  it("blocks direct writes to progress tables", async () => {
    const { error } = await a.client
      .from("exercise_progress")
      .insert({ user_id: a.id, exercise_id: seeded.lessonId, status: "passed" });
    expect(error).not.toBeNull();
  });

  it("does not let a student read another student's XP summary", async () => {
    const { error } = await a.client.rpc("xp_summary", { p_user: b.id });
    expect(error).not.toBeNull();
  });
});

describe("project limits and storage", () => {
  it("refuses direct project file metadata writes", async () => {
    const { data: project } = await a.client
      .from("projects")
      .insert({ name: "A app", kind: "node" })
      .select()
      .single();
    const { error } = await a.client
      .from("project_files")
      .insert({ project_id: project!.id, path: "index.js", size_bytes: 1, sha256: "0".repeat(64) });
    expect(error).not.toBeNull();
  });

  it("enforces 20 projects per student", async () => {
    const existing = (await a.client.from("projects").select("id")).data!.length;
    for (let i = existing; i < 20; i++) {
      const { error } = await a.client.from("projects").insert({ name: `p${i}`, kind: "browser" });
      expect(error).toBeNull();
    }
    const { error } = await a.client.from("projects").insert({ name: "p21", kind: "browser" });
    expect(error?.message).toContain("project limit");
  });

  it("rejects unsafe project file paths at the database level", async () => {
    const { data: project } = await service
      .from("projects")
      .insert({ user_id: b.id, name: "paths", kind: "node" })
      .select()
      .single();
    for (const path of ["../etc/passwd", "/abs.js", "a/../../b", "a\\b.js", "a//b"]) {
      const { error } = await service
        .from("project_files")
        .insert({ project_id: project!.id, path, size_bytes: 1, sha256: "0".repeat(64) });
      expect(error, path).not.toBeNull();
    }
  });

  it("rejects a project total over 50 MB", async () => {
    const { data: project } = await service
      .from("projects")
      .insert({ user_id: b.id, name: "big", kind: "node" })
      .select()
      .single();
    await service.from("project_files").insert({
      project_id: project!.id,
      path: "a.bin",
      size_bytes: 40 * 1024 * 1024,
      sha256: "0".repeat(64),
    });
    const { error } = await service.from("project_files").insert({
      project_id: project!.id,
      path: "b.bin",
      size_bytes: 20 * 1024 * 1024,
      sha256: "0".repeat(64),
    });
    expect(error).not.toBeNull();
  });

  it("blocks direct uploads to the private project bucket", async () => {
    const { error } = await a.client.storage
      .from("project-files")
      .upload(`${a.id}/x/index.js`, new Blob(["x"]), { upsert: true });
    expect(error).not.toBeNull();
  });

  it("blocks reading another student's project objects", async () => {
    await service.storage
      .from("project-files")
      .upload(`${b.id}/p/secret.js`, new Blob(["secret"]), { upsert: true });
    const { data } = await a.client.storage.from("project-files").download(`${b.id}/p/secret.js`);
    expect(data).toBeNull();
    const own = await b.client.storage.from("project-files").download(`${b.id}/p/secret.js`);
    expect(await own.data?.text()).toBe("secret");
    await service.storage.from("project-files").remove([`${b.id}/p/secret.js`]);
  });

  it("restricts avatar uploads to the owner's folder", async () => {
    const png = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
    const other = await a.client.storage.from("avatars").upload(`${b.id}/avatar.png`, png);
    expect(other.error).not.toBeNull();
    const own = await a.client.storage.from("avatars").upload(`${a.id}/avatar.png`, png, { upsert: true });
    expect(own.error).toBeNull();
    await service.storage.from("avatars").remove([`${a.id}/avatar.png`]);
  });
});
