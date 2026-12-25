import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "student";

export type CurrentUser = {
  id: string;
  email: string;
  displayName: string;
  avatarPath: string | null;
  role: Role;
  status: "active" | "suspended";
};

/**
 * Verified current user with profile, or null. Cached per request.
 * getClaims() verifies the JWT; the profile row is read through RLS.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, display_name, avatar_path, role, status")
    .eq("id", userId)
    .maybeSingle();
  if (!profile) return null;

  return {
    id: profile.id,
    email: profile.email,
    displayName: profile.display_name,
    avatarPath: profile.avatar_path,
    role: profile.role,
    status: profile.status,
  };
});

export class AuthError extends Error {
  constructor(public readonly code: "unauthenticated" | "suspended" | "forbidden") {
    super(code);
  }
}

/** For pages and layouts: redirects instead of throwing. */
export async function requireUserPage(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status !== "active") redirect("/auth/suspended");
  return user;
}

/** For pages open to everyone: the signed-in user, or null for a guest. */
export async function getReader(): Promise<CurrentUser | null> {
  const user = await getCurrentUser();
  if (user && user.status !== "active") redirect("/auth/suspended");
  return user;
}

export async function requireAdminPage(): Promise<CurrentUser> {
  const user = await requireUserPage();
  if (user.role !== "admin") redirect("/dashboard");
  return user;
}

/** For server actions and route handlers: throws AuthError. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthError("unauthenticated");
  if (user.status !== "active") throw new AuthError("suspended");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new AuthError("forbidden");
  return user;
}
