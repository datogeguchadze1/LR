"use server";

import { redirect } from "next/navigation";
import { applyStoredPreferences } from "@/features/preferences/server";
import { safeNextPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";
import { signInSchema, type FormState } from "./schemas";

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

export async function signOut(scope: "local" | "global" = "local"): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope });
  redirect("/login");
}
