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
let projectId: string;
let draftId: string;
let testIds: string[];

const xp = async (user: TestUser) =>
  ((await user.client.rpc("xp_summary", {})).data as { total: number }).total;
const results = (...passed: boolean[]) => ({
  tests: passed.map((p, i) => ({ id: testIds[i], passed: p })),
});

beforeAll(async () => {
  [a, b] = await Promise.all([createStudent("guided-a"), createStudent("guided-b")]);
  seeded = await seedLesson();
  const { ins, tag, directionId } = seeded;
  const base = { direction_id: directionId, kind: "guided", runtime: "python", xp_reward: 80 } as const;
  projectId = (await ins("learning_projects", { ...base, slug: `gp-${tag}`, status: "published" })).id;
  draftId = (await ins("learning_projects", { ...base, slug: `gd-${tag}`, status: "draft" })).id;
  testIds = [];
  for (const step of [1, 2]) {
    const row = { project_id: projectId, name: `t${step}`, code: "x", step, mandatory: true };
    testIds.push((await ins("learning_project_tests", row)).id);
    await ins("learning_project_solutions", { project_id: projectId, step, code: `solution ${step}` });
  }
});

afterAll(async () => {
  await deleteDirection(seeded.directionId);
  await deleteCreatedUsers();
});

describe("guided projects", () => {
  it("saves the code for its owner only", async () => {
    expect(
      (await a.client.rpc("save_project_code", { p_project: projectId, p_code: "one" })).error,
    ).toBeNull();
    await a.client.rpc("save_project_code", { p_project: projectId, p_code: "two" });
    const own = await a.client.from("learning_project_progress").select("code");
    expect(own.data).toEqual([{ code: "two" }]);
    expect((await b.client.from("learning_project_progress").select("code")).data).toEqual([]);
  });

  it("refuses code that is too long, drafts and visitors", async () => {
    const save = (client: TestUser["client"], project: string, code: string) =>
      client.rpc("save_project_code", { p_project: project, p_code: code });
    expect((await save(a.client, projectId, "x".repeat(100_001))).error).not.toBeNull();
    expect((await save(a.client, draftId, "x")).error).not.toBeNull();
    expect((await save(anon(), projectId, "x")).error).not.toBeNull();
  });

  it("hides solutions, and nobody writes progress directly", async () => {
    expect((await a.client.from("learning_project_solutions").select("code")).data).toEqual([]);
    const { error } = await a.client
      .from("learning_project_progress")
      .update({ status: "passed" })
      .eq("project_id", projectId);
    expect(error).not.toBeNull();
  });

  it("passes only with the tests of every step, and awards XP once", async () => {
    const record = (r: ReturnType<typeof results>) =>
      a.client.rpc("record_project_run", { p_project: projectId, p_results: r });
    expect((await record(results(true))).data).toMatchObject({ passed: false, xpAwarded: 0 });
    expect((await record(results(true, false))).data).toMatchObject({ passed: false, xpAwarded: 0 });
    expect((await record(results(true, true))).data).toMatchObject({ passed: true, xpAwarded: 80 });
    expect((await record(results(true, true))).data).toMatchObject({ passed: true, xpAwarded: 0 });
    expect(await xp(a)).toBe(80);
    // A later failing run keeps the project finished and the code untouched.
    expect((await record(results(false, true))).data).toMatchObject({ passed: false, status: "passed" });
    const { data } = await service
      .from("learning_project_progress")
      .select("status, code")
      .eq("user_id", a.id)
      .single();
    expect(data).toEqual({ status: "passed", code: "two" });
  });

  it("reveals the solution of a step and then awards no XP", async () => {
    const reveal = (step: number) =>
      b.client.rpc("reveal_project_solution", { p_project: projectId, p_step: step });
    expect((await reveal(3)).error).not.toBeNull();
    expect((await reveal(2)).data).toBe("solution 2");
    const { data } = await b.client.rpc("record_project_run", {
      p_project: projectId,
      p_results: results(true, true),
    });
    expect(data).toMatchObject({ passed: true, xpAwarded: 0, solutionRevealed: true });
    expect(await xp(b)).toBe(0);
  });

  it("refuses results that are not a list of tests", async () => {
    for (const broken of [{}, { tests: "all" }]) {
      const { error } = await a.client.rpc("record_project_run", { p_project: projectId, p_results: broken });
      expect(error).not.toBeNull();
    }
  });
});
