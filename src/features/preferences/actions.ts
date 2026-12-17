"use server";

import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth/guards";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { isThemePreference, THEME_COOKIE } from "@/lib/theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

const cookieOptions = {
  path: "/",
  maxAge: ONE_YEAR,
  sameSite: "lax" as const,
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
};

/** Saves to the cookie (all visitors) and to user_settings (signed-in users). */
export async function setLocalePreference(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, cookieOptions);
  const user = await getCurrentUser();
  if (user) {
    const supabase = await createClient();
    await supabase.from("user_settings").update({ locale }).eq("user_id", user.id);
  }
}

export async function setThemePreference(theme: string): Promise<void> {
  if (!isThemePreference(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, cookieOptions);
  const user = await getCurrentUser();
  if (user) {
    const supabase = await createClient();
    await supabase.from("user_settings").update({ theme }).eq("user_id", user.id);
  }
}
