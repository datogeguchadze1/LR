import { z } from "zod";

export const PASSWORD_MIN = 10;

export const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
  next: z.string().max(500).optional(),
});

export const emailSchema = z.object({ email: z.email().max(254) });

export const setPasswordSchema = z
  .object({
    password: z.string().min(PASSWORD_MIN).max(200),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "mismatch" });

export type FormState = {
  status: "idle" | "error" | "success";
  /** Dictionary key under `auth` for the message to show. */
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
};

export const idle: FormState = { status: "idle" };
