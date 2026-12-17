"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { PASSWORD_MIN, type FormState } from "@/features/auth/schemas";
import { publicEnv } from "@/lib/env";
import { AuthError, requireUser } from "@/lib/auth/guards";
import { createClient } from "@/lib/supabase/server";

const AVATAR_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;
const AVATAR_MAX = 2 * 1024 * 1024;

function failure(error: unknown): FormState {
  if (error instanceof AuthError) return { status: "error", message: "unknownError" };
  return { status: "error", message: "unknownError" };
}

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser();
    const parsed = z.string().trim().min(1).max(80).safeParse(formData.get("displayName"));
    if (!parsed.success) return { status: "error", fieldErrors: { displayName: "nameInvalid" } };
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ display_name: parsed.data }).eq("id", user.id);
    if (error) return failure(error);
    revalidatePath("/", "layout");
    return { status: "success", message: "saved" };
  } catch (error) {
    return failure(error);
  }
}

export async function uploadAvatar(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser();
    const file = formData.get("avatar");
    if (
      !(file instanceof File) ||
      !(file.type in AVATAR_TYPES) ||
      file.size === 0 ||
      file.size > AVATAR_MAX
    ) {
      return { status: "error", fieldErrors: { avatar: "fileInvalid" } };
    }
    // Check the magic bytes too; the browser-supplied MIME type is not trusted.
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    const isWebp =
      String.fromCharCode(...head.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...head.slice(8, 12)) === "WEBP";
    if (!isPng && !isJpeg && !isWebp) return { status: "error", fieldErrors: { avatar: "fileInvalid" } };

    const ext = AVATAR_TYPES[file.type as keyof typeof AVATAR_TYPES];
    const path = `${user.id}/avatar-${Date.now()}.${ext}`;
    const supabase = await createClient();
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) return failure(uploadError);

    if (user.avatarPath) await supabase.storage.from("avatars").remove([user.avatarPath]);
    await supabase.from("profiles").update({ avatar_path: path }).eq("id", user.id);
    revalidatePath("/", "layout");
    return { status: "success", message: "saved" };
  } catch (error) {
    return failure(error);
  }
}

export async function removeAvatar(): Promise<void> {
  const user = await requireUser();
  if (!user.avatarPath) return;
  const supabase = await createClient();
  await supabase.storage.from("avatars").remove([user.avatarPath]);
  await supabase.from("profiles").update({ avatar_path: null }).eq("id", user.id);
  revalidatePath("/", "layout");
}

export async function changeEmail(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    await requireUser();
    const parsed = z.email().max(254).safeParse(formData.get("email"));
    if (!parsed.success) return { status: "error", fieldErrors: { email: "emailInvalid" } };
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser(
      { email: parsed.data },
      { emailRedirectTo: `${publicEnv.NEXT_PUBLIC_SITE_URL}/settings` },
    );
    if (error) return error.status === 429 ? { status: "error", message: "tooManyRequests" } : failure(error);
    return { status: "success", message: "emailChangeSent" };
  } catch (error) {
    return failure(error);
  }
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  try {
    const user = await requireUser();
    const current = z.string().min(1).max(200).safeParse(formData.get("current"));
    const next = z.string().min(PASSWORD_MIN).max(200).safeParse(formData.get("password"));
    if (!current.success) return { status: "error", fieldErrors: { current: "wrongPassword" } };
    if (!next.success) return { status: "error", fieldErrors: { password: "passwordTooShort" } };

    const supabase = await createClient();
    // Re-verify the current password before changing it.
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: current.data,
    });
    if (verifyError) return { status: "error", fieldErrors: { current: "wrongPassword" } };

    const { error } = await supabase.auth.updateUser({ password: next.data });
    if (error) return { status: "error", fieldErrors: { password: "passwordTooShort" } };
    return { status: "success", message: "passwordChanged" };
  } catch (error) {
    return failure(error);
  }
}

export async function updateLearningPrefs(defaultLayer: string): Promise<void> {
  const user = await requireUser();
  if (defaultLayer !== "beginner" && defaultLayer !== "deep") return;
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_settings")
    .select("learning_prefs")
    .eq("user_id", user.id)
    .single();
  const prefs = { ...((data?.learning_prefs as Record<string, unknown>) ?? {}), defaultLayer };
  await supabase.from("user_settings").update({ learning_prefs: prefs }).eq("user_id", user.id);
}
