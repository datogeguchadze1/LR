import { z } from "zod";

export const PASSWORD_MIN = 10;

export const signInSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(200),
  next: z.string().max(500).optional(),
});

export type FormState = {
  status: "idle" | "error" | "success";
  /** Dictionary key under `auth` for the message to show. */
  message?: string;
  fieldErrors?: Partial<Record<string, string>>;
};

export const idle: FormState = { status: "idle" };
