"use server";

import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { isThemePreference, THEME_COOKIE } from "@/lib/theme";

const ONE_YEAR = 60 * 60 * 24 * 365;

const cookieOptions = {
  path: "/",
  maxAge: ONE_YEAR,
  sameSite: "lax" as const,
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
};

export async function setLocalePreference(locale: string): Promise<void> {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, cookieOptions);
  // Persisted to user_settings as well once the user is signed in (see features/settings).
}

export async function setThemePreference(theme: string): Promise<void> {
  if (!isThemePreference(theme)) return;
  (await cookies()).set(THEME_COOKIE, theme, cookieOptions);
}
