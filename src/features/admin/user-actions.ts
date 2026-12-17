"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { publicEnv } from "@/lib/env";
import { AuthError, requireAdmin } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Account management for the single admin. Every action re-checks the admin
 * role on the server before using the secret-key client. There is deliberately
 * no way to change roles, create admins or edit XP balances.
 */

export type AdminResult = { ok: true } | { ok: false; error: string };
const uuid = z.uuid();
const studentInput = z.object({
  email: z
    .email()
    .max(254)
    .transform((e) => e.toLowerCase()),
  displayName: z.string().trim().min(1).max(80),
});

function fail(error: unknown): { ok: false; error: string } {
  if (error instanceof AuthError) return { ok: false, error: error.code };
  if (error instanceof z.ZodError) return { ok: false, error: "invalid" };
  return { ok: false, error: error instanceof Error ? error.message : "unknown" };
}

const setPasswordRedirect = () => `${publicEnv.NEXT_PUBLIC_SITE_URL}/auth/set-password`;

/** Target must be an existing student (never the admin). */
async function requireStudent(userId: string) {
  uuid.parse(userId);
  const admin = createAdminClient();
  const { data } = await admin.from("profiles").select("id, email, role").eq("id", userId).maybeSingle();
  if (!data) throw new Error("not-found");
  if (data.role !== "student") throw new Error("not-a-student");
  return data;
}

/** Manual creation: the account is created confirmed and the student receives a set-password email. */
export async function createStudent(input: z.input<typeof studentInput>): Promise<AdminResult> {
  try {
    await requireAdmin();
    const { email, displayName } = studentInput.parse(input);
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.createUser({
      email,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    if (error) return { ok: false, error: error.code === "email_exists" ? "exists" : error.message };
    // Sends the recovery email (template: "Set your password"); the link lands on /auth/confirm.
    const supabase = await createClient();
    const { error: mailError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: setPasswordRedirect(),
    });
    if (mailError) return { ok: false, error: "created-but-email-failed" };
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/** Invitation through Supabase Auth Admin (server-side only). */
export async function inviteStudent(input: z.input<typeof studentInput>): Promise<AdminResult> {
  try {
    await requireAdmin();
    const { email, displayName } = studentInput.parse(input);
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { display_name: displayName },
      redirectTo: setPasswordRedirect(),
    });
    if (error) return { ok: false, error: error.code === "email_exists" ? "exists" : error.message };
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setSuspended(userId: string, suspended: boolean): Promise<AdminResult> {
  try {
    await requireAdmin();
    await requireStudent(userId);
    const admin = createAdminClient();
    // The ban stops token refresh; the status column is checked by the app and by RLS helpers.
    const { error: banError } = await admin.auth.admin.updateUserById(userId, {
      ban_duration: suspended ? "876000h" : "none",
    });
    if (banError) return { ok: false, error: banError.message };
    const { error } = await admin
      .from("profiles")
      .update({ status: suspended ? "suspended" : "active" })
      .eq("id", userId);
    if (error) return { ok: false, error: error.message };
    if (suspended) {
      // Sign the student out everywhere.
      await admin.auth.admin.signOut(userId, "global").catch(() => undefined);
    }
    revalidatePath("/admin/users");
    revalidatePath(`/admin/users/${userId}`);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function sendPasswordReset(userId: string): Promise<AdminResult> {
  try {
    await requireAdmin();
    const student = await requireStudent(userId);
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(student.email, {
      redirectTo: setPasswordRedirect(),
    });
    if (error) return { ok: false, error: error.status === 429 ? "rate-limited" : error.message };
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

/**
 * Deletion policy: Storage objects (project files, avatar) are removed first,
 * because they are not covered by foreign keys; deleting the auth user then
 * cascades to the profile and every student-owned row.
 */
export async function deleteStudent(userId: string, confirmEmail: string): Promise<AdminResult> {
  try {
    await requireAdmin();
    const student = await requireStudent(userId);
    if (confirmEmail.trim().toLowerCase() !== student.email.toLowerCase())
      return { ok: false, error: "confirm-mismatch" };
    const admin = createAdminClient();

    const { data: files } = await admin
      .from("project_files")
      .select("path, projects!inner(id, user_id)")
      .eq("projects.user_id", userId);
    const objects = (files ?? []).map((f) => `${userId}/${f.projects.id}/${f.path}`);
    for (let i = 0; i < objects.length; i += 100) {
      await admin.storage.from("project-files").remove(objects.slice(i, i + 100));
    }
    const { data: avatars } = await admin.storage.from("avatars").list(userId);
    if (avatars?.length)
      await admin.storage.from("avatars").remove(avatars.map((a) => `${userId}/${a.name}`));

    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) return { ok: false, error: error.message };
    revalidatePath("/admin/users");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}
