"use server";

import { redirect } from "next/navigation";
import { applyStoredPreferences } from "@/features/preferences/server";
import { publicEnv } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, setPasswordSchema, signInSchema, type FormState } from "./schemas";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", fieldErrors: { email: "emailInvalid" } };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    if (error.code === "email_not_confirmed") return { status: "error", message: "emailNotConfirmed" };
    if (error.status === 429) return { status: "error", message: "tooManyRequests" };
    if (error.code === "user_banned") return { status: "error", message: "suspended" };
    return { status: "error", message: "invalidCredentials" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("status")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile?.status !== "active") {
    await supabase.auth.signOut();
    return { status: "error", message: "suspended" };
  }

  await applyStoredPreferences(data.user.id);
  redirect(safeNextPath(parsed.data.next));
}

export async function requestPasswordReset(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { status: "error", fieldErrors: { email: "emailInvalid" } };
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/set-password`,
  });
  if (error?.status === 429) return { status: "error", message: "tooManyRequests" };
  // Same answer whether or not the account exists, so addresses cannot be probed.
  return { status: "success", message: "resetSent" };
}

export async function setPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = setPasswordSchema.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return issue?.path[0] === "confirm"
      ? { status: "error", fieldErrors: { confirm: "passwordsDoNotMatch" } }
      : { status: "error", fieldErrors: { password: "passwordTooShort" } };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return { status: "error", message: "linkInvalid" };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password" || error.code === "weak_password") {
      return { status: "error", fieldErrors: { password: "passwordTooShort" } };
    }
    return { status: "error", message: "linkInvalid" };
  }
  redirect("/dashboard");
}

export async function signOut(scope: "local" | "global" = "local"): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope });
  redirect("/login");
}
