import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createStudent,
  deleteCreatedUsers,
  deleteDirection,
  seedLesson,
  service,
  type TestUser,
} from "./helpers";

let s: TestUser;
let seeded: Awaited<ReturnType<typeof seedLesson>>;
let mcId: string;
let codeId: string;
let mandatoryTestId: string;
let optionalTestId: string;
let revealedId: string;
let examId: string;

const xp = async () => {
  const { data } = await s.client.rpc("xp_summary", {});
  return (data as { total: number }).total;
};

beforeAll(async () => {
  s = await createStudent("learner");
  seeded = await seedLesson({ completionRule: { read: true, knowledgeCheck: true, exercises: "all" } });
  const { ins, tag, lessonId } = seeded;

  const mc = await ins("exercises", {
    lesson_id: lessonId,
    slug: `mc-${tag}`,
    type: "multiple_choice",
    difficulty: "beginner",
    status: "published",
  });
  await ins("exercise_answer_keys", { exercise_id: mc.id, answer: { correct: [2] } });
  mcId = mc.id;

  const code = await ins("exercises", {
    lesson_id: lessonId,
    slug: `code-${tag}`,
    type: "coding",
    difficulty: "intermediate",
    status: "published",
  });
  mandatoryTestId = (
    await ins("exercise_tests", {
      exercise_id: code.id,
      name: "adds",
      code: "expect(add(1,2)).toBe(3)",
      mandatory: true,
    })
  ).id;
  optionalTestId = (
    await ins("exercise_tests", { exercise_id: code.id, name: "fast", code: "...", mandatory: false })
  ).id;
  codeId = code.id;

  const rv = await ins("exercises", {
    lesson_id: null,
    slug: `rv-${tag}`,
    type: "predict_output",
    status: "published",
  });
  await ins("exercise_answer_keys", { exercise_id: rv.id, answer: { output: "1\n2" } });
  await ins("exercise_solutions", {
    exercise_id: rv.id,
    locale: "en",
    solution_code: "console.log(1); console.log(2);",
  });
  revealedId = rv.id;

  const bank = await ins("question_banks", { slug: `kc-${tag}`, lesson_id: lessonId, title: "KC" });
  for (const [i, correct] of [
    [0, 1],
    [1, 0],
  ] as const) {
    const q = await ins("questions", { bank_id: bank.id, type: "single_choice", status: "published" });
    await ins("question_translations", {
      question_id: q.id,
      locale: "en",
      prompt: `Q${i}`,
      options: ["a", "b", "c"],
    });
    await ins("question_answer_keys", {
      question_id: q.id,
      correct: { correct: [correct] },
      explanation: { en: `because ${i}` },
    });
  }
  const exam = await ins("exams", {
    slug: `exam-${tag}`,
    kind: "topic",
    question_count: 2,
    status: "published",
    xp_reward: 60,
  });
  await ins("exam_banks", { exam_id: exam.id, bank_id: bank.id });
  examId = exam.id;
});

afterAll(async () => {
  await service.from("exercises").delete().eq("id", revealedId);
  await deleteDirection(seeded.directionId);
  await deleteCreatedUsers();
});

describe("deterministic exercises", () => {
  it("grades a wrong answer without XP", async () => {
    const { data, error } = await s.client.rpc("submit_exercise_answer", {
      p_exercise: mcId,
      p_answer: { selected: [1] },
    });
    expect(error).toBeNull();
    expect(data).toMatchObject({ correct: false, xpAwarded: 0 });
    expect(await xp()).toBe(0);
  });

  it("awards XP once for a correct answer", async () => {
    const first = await s.client.rpc("submit_exercise_answer", {
      p_exercise: mcId,
      p_answer: { selected: [2] },
    });
    expect(first.data).toMatchObject({ correct: true, xpAwarded: 5 }); // beginner 10 x 0.5
    const again = await s.client.rpc("submit_exercise_answer", {
      p_exercise: mcId,
      p_answer: { selected: [2] },
    });
    expect(again.data).toMatchObject({ correct: true, xpAwarded: 0 });
    expect(await xp()).toBe(5);
  });
});

describe("code exercises", () => {
  it("does not pass when a mandatory test is missing from the report", async () => {
    const { data } = await s.client.rpc("record_exercise_run", {
      p_exercise: codeId,
      p_results: { tests: [{ id: optionalTestId, passed: true }] },
    });
    expect(data).toMatchObject({ passed: false, xpAwarded: 0 });
  });

  it("passes with mandatory tests and gives the bonus only with all tests", async () => {
    const { data } = await s.client.rpc("record_exercise_run", {
      p_exercise: codeId,
      p_results: {
        tests: [
          { id: mandatoryTestId, passed: true },
          { id: optionalTestId, passed: false },
        ],
      },
    });
    expect(data).toMatchObject({ passed: true, xpAwarded: 20 });
    const bonus = await s.client.rpc("record_exercise_run", {
      p_exercise: codeId,
      p_results: {
        tests: [
          { id: mandatoryTestId, passed: true },
          { id: optionalTestId, passed: true },
        ],
      },
    });
    expect(bonus.data).toMatchObject({ passed: true, xpAwarded: 4 }); // 20% of 20
    expect(await xp()).toBe(29);
  });
});

describe("solution reveal", () => {
  it("returns the solution and disables XP for that exercise", async () => {
    const { data } = await s.client.rpc("reveal_solution", { p_exercise: revealedId, p_locale: "en" });
    expect((data as { solutionCode: string }).solutionCode).toContain("console.log");
    const result = await s.client.rpc("submit_exercise_answer", {
      p_exercise: revealedId,
      p_answer: { output: "1  \r\n2\n" },
    });
    expect(result.data).toMatchObject({ correct: true, xpAwarded: 0, solutionRevealed: true });
  });
});

describe("lesson completion", () => {
  it("requires every rule before completing and then awards lesson XP once", async () => {
    const read = await s.client.rpc("mark_lesson_read", { p_lesson: seeded.lessonId });
    expect(read.data).toBe(false); // knowledge check still missing

    const { data: qs } = await s.client
      .from("questions")
      .select("id, question_translations(prompt)")
      .in(
        "bank_id",
        (await s.client.from("question_banks").select("id").eq("lesson_id", seeded.lessonId)).data!.map(
          (b) => b.id,
        ),
      );
    const answers = Object.fromEntries(
      qs!.map((q) => [q.id, { selected: [q.question_translations[0].prompt === "Q0" ? 1 : 0] }]),
    );
    const kc = await s.client.rpc("submit_knowledge_check", {
      p_lesson: seeded.lessonId,
      p_answers: answers,
    });
    expect(kc.error).toBeNull();
    expect(kc.data).toMatchObject({ passed: true, score: 100, lessonCompleted: true });

    const { data: progress } = await s.client
      .from("lesson_progress")
      .select("completed_at")
      .eq("lesson_id", seeded.lessonId)
      .single();
    expect(progress!.completed_at).not.toBeNull();
    expect(await xp()).toBe(34); // +5 lesson
  });
});

describe("exams", () => {
  it("selects questions on the server, grades, and awards XP once", async () => {
    const start = await s.client.rpc("start_exam", { p_exam: examId });
    expect(start.error).toBeNull();
    const attemptId = start.data as string;
    const { data: attempt } = await s.client
      .from("exam_attempts")
      .select("question_ids, option_orders")
      .eq("id", attemptId)
      .single();
    expect(attempt!.question_ids).toHaveLength(2);

    const wrong = Object.fromEntries(attempt!.question_ids.map((id) => [id, { selected: [2] }]));
    const failed = await s.client.rpc("submit_exam", { p_attempt: attemptId, p_answers: wrong });
    expect(failed.data).toMatchObject({ passed: false, score: 0, xpAwarded: 0 });

    const resubmit = await s.client.rpc("submit_exam", { p_attempt: attemptId, p_answers: wrong });
    expect(resubmit.error).not.toBeNull();

    const { data: keys } = await service
      .from("question_answer_keys")
      .select("question_id, correct")
      .in("question_id", attempt!.question_ids);
    const right = Object.fromEntries(
      keys!.map((k) => [k.question_id, { selected: (k.correct as { correct: number[] }).correct }]),
    );
    const second = (await s.client.rpc("start_exam", { p_exam: examId })).data as string;
    const passed = await s.client.rpc("submit_exam", { p_attempt: second, p_answers: right });
    expect(passed.data).toMatchObject({ passed: true, score: 100, xpAwarded: 75 }); // 60 + 25% perfect bonus

    const third = (await s.client.rpc("start_exam", { p_exam: examId })).data as string;
    const repeat = await s.client.rpc("submit_exam", { p_attempt: third, p_answers: right });
    expect(repeat.data).toMatchObject({ passed: true, xpAwarded: 0 });
    expect(await xp()).toBe(109);
  });

  it("does not let a student submit another student's attempt", async () => {
    const other = await createStudent("other");
    const attemptId = (await s.client.rpc("start_exam", { p_exam: examId })).data as string;
    const { error } = await other.client.rpc("submit_exam", { p_attempt: attemptId, p_answers: {} });
    expect(error).not.toBeNull();
  });
});

describe("completion rules listing exercises by slug", () => {
  it("completes once the listed exercise passes", async () => {
    const other = await seedLesson({ completionRule: { read: true, exercises: [] } });
    const ex = await other.ins("exercises", {
      lesson_id: other.lessonId,
      slug: `listed-${other.tag}`,
      type: "multiple_choice",
      status: "published",
    });
    await other.ins("exercise_answer_keys", { exercise_id: ex.id, answer: { correct: [0] } });
    await service
      .from("lessons")
      .update({ completion_rule: { read: true, exercises: [ex.slug] } })
      .eq("id", other.lessonId);

    const learner = await createStudent("slug-rule");
    await learner.client.rpc("mark_lesson_read", { p_lesson: other.lessonId });
    const answer = await learner.client.rpc("submit_exercise_answer", {
      p_exercise: ex.id,
      p_answer: { selected: [0] },
    });
    expect(answer.error).toBeNull();
    const { data } = await learner.client
      .from("lesson_progress")
      .select("completed_at")
      .eq("lesson_id", other.lessonId)
      .single();
    expect(data!.completed_at).not.toBeNull();
    await deleteDirection(other.directionId);
  });
});

describe("suspended accounts", () => {
  it("cannot use learning functions", async () => {
    const victim = await createStudent("suspended");
    await service.from("profiles").update({ status: "suspended" }).eq("id", victim.id);
    const { error } = await victim.client.rpc("mark_lesson_read", { p_lesson: seeded.lessonId });
    expect(error?.message).toContain("suspended");
  });
});
