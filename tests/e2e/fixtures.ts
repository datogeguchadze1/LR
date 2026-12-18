import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url ?? "")) {
  throw new Error("E2E tests only run against a local Supabase stack");
}
export const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
export const adminCredentials = { email: process.env.ADMIN_EMAIL!, password: process.env.ADMIN_PASSWORD! };

export async function newStudent(label = "e2e") {
  const email = `${label}-${randomUUID().slice(0, 8)}@e2e.codecraft.local`;
  const password = `pw-${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: `E2E ${label}` },
  });
  if (error) throw error;
  return { id: data.user.id, email, password };
}

export async function signIn(page: Page, user: { email: string; password: string }, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator("input[name=email]").fill(user.email);
  await page.locator("input[name=password]").fill(user.password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((u) => u.pathname === next, { timeout: 60_000 });
  await page.waitForLoadState("networkidle");
}

export async function xpTotal(userId: string): Promise<number> {
  const { data } = await admin.from("xp_transactions").select("amount").eq("user_id", userId);
  return (data ?? []).reduce((n, r) => n + r.amount, 0);
}

export { expect };
