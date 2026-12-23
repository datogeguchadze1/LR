import { z } from "zod";

/** Schemas for the curriculum source files under src/content. */

const slug = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  .max(80);
const localized = z.object({ en: z.string().min(1), ka: z.string().min(1) });
const localizedOptional = z.object({ en: z.string(), ka: z.string() }).partial();
const difficulty = z.enum(["beginner", "intermediate", "advanced", "expert"]);

export const directionSource = z.object({
  slug,
  kind: z.enum(["core", "specialization"]),
  position: z.number().int(),
  icon: z.string().regex(/^[a-z0-9-]{1,40}$/),
  status: z.enum(["draft", "published"]).default("published"),
  prerequisites: z.array(slug).default([]),
  title: localized,
  summary: localized,
  modules: z.array(
    z.object({
      slug,
      title: localized,
      summary: localized,
      topics: z.array(
        z.object({
          slug,
          title: localized,
          summary: localizedOptional.default({}),
          lessons: z.array(slug).min(1),
        }),
      ),
    }),
  ),
});
export type DirectionSource = z.infer<typeof directionSource>;

export const lessonMetaSource = z.object({
  difficulty,
  minutes: z.number().int().min(1).max(600),
  completion: z
    .object({
      read: z.boolean().default(true),
      knowledgeCheck: z.boolean().default(false),
      exercises: z.union([z.literal("all"), z.array(slug)]).optional(),
    })
    .default({ read: true, knowledgeCheck: false }),
  prerequisites: z.array(slug).default([]),
  related: z.array(slug).default([]),
  references: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        url: z.string().regex(/^https:\/\//),
        source: z.string().min(1).max(60),
      }),
    )
    .min(1),
  version: z
    .object({
      ecmascript: z.string().optional(),
      node: z.string().optional(),
      browsers: z.string().optional(),
      deprecated: z.array(z.string()).optional(),
      notes: localizedOptional.optional(),
    })
    .default({}),
});
export type LessonMetaSource = z.infer<typeof lessonMetaSource>;

export const lessonFrontmatter = z.object({
  title: z.string().min(1).max(160),
  summary: z.string().min(1).max(800),
  objectives: z.array(z.string().min(1)).min(1).max(12),
});

const exerciseLocale = z.object({
  title: z.string().min(1),
  objective: z.string().default(""),
  prompt: z.string().min(1),
  requirements: z.array(z.string()).default([]),
  starter: z.string().default(""),
  options: z.array(z.string()).default([]),
  hints: z.array(z.string()).default([]),
  solution: z.string().default(""),
  explanation: z.string().min(1),
});

export const exerciseSource = z.object({
  slug,
  type: z.enum([
    "coding",
    "multiple_choice",
    "fill_blanks",
    "debugging",
    "predict_output",
    "refactoring",
    "challenge",
    "real_world",
  ]),
  difficulty,
  xp: z.number().int().min(0).max(1000).optional(),
  runtime: z.enum(["browser", "dom", "typescript", "react", "python", "csharp"]).default("browser"),
  tests: z
    .array(
      z.object({
        key: slug,
        name: z.string().min(1),
        kind: z.enum(["unit", "static", "types"]).default("unit"),
        code: z.string().min(1),
        mandatory: z.boolean().default(true),
      }),
    )
    .default([]),
  answer: z.record(z.string(), z.unknown()).optional(),
  en: exerciseLocale,
  ka: exerciseLocale,
});
export type ExerciseSource = z.infer<typeof exerciseSource>;

export const questionSource = z.object({
  key: slug,
  type: z.enum(["single_choice", "multiple_choice", "true_false", "predict_output", "fill_blanks"]),
  difficulty: difficulty.default("beginner"),
  code: z.string().optional(),
  prompt: localized,
  options: z.object({ en: z.array(z.string()), ka: z.array(z.string()) }).default({ en: [], ka: [] }),
  correct: z.record(z.string(), z.unknown()),
  explanation: localized,
});
export type QuestionSource = z.infer<typeof questionSource>;

export const examSource = z.object({
  slug,
  kind: z.enum(["quick_quiz", "topic", "practical", "final"]),
  scope: z.object({ module: slug.optional(), topic: slug.optional() }).default({}),
  questionCount: z.number().int().min(1).max(200).default(10),
  passThreshold: z.number().min(0).max(100).default(70),
  xp: z.number().int().optional(),
  title: localized,
  description: localized,
  /** Question banks by lesson slug (knowledge checks) or extra bank files. */
  banks: z.array(slug).default([]),
  tasks: z.array(slug).default([]),
});
export type ExamSource = z.infer<typeof examSource>;

export const learningProjectSource = z.object({
  slug,
  kind: z.enum(["guided", "independent", "capstone"]),
  module: slug.optional(),
  runtime: z.enum(["browser", "dom", "node"]),
  xp: z.number().int().optional(),
  position: z.number().int().default(0),
  starterFiles: z.record(z.string(), z.string()).default({}),
  tests: z.array(
    z.object({
      key: slug,
      name: z.string().min(1),
      kind: z.enum(["unit", "structure", "static"]).default("unit"),
      target: z.string().default("index.js"),
      code: z.string().min(1),
      mandatory: z.boolean().default(true),
    }),
  ),
  en: z.object({
    title: z.string().min(1),
    brief: z.string().min(1),
    requirements: z.array(z.string()).min(1),
    constraints: z.array(z.string()).default([]),
    evaluation: z.array(z.string()).default([]),
    steps: z
      .array(z.object({ title: z.string(), body: z.string(), hints: z.array(z.string()).default([]) }))
      .default([]),
  }),
  ka: z.object({
    title: z.string().min(1),
    brief: z.string().min(1),
    requirements: z.array(z.string()).min(1),
    constraints: z.array(z.string()).default([]),
    evaluation: z.array(z.string()).default([]),
    steps: z
      .array(z.object({ title: z.string(), body: z.string(), hints: z.array(z.string()).default([]) }))
      .default([]),
  }),
});
export type LearningProjectSource = z.infer<typeof learningProjectSource>;
