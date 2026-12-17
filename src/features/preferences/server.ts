import "server-only";
import { cookies } from "next/headers";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import { THEME_COOKIE } from "@/lib/theme";

const cookieOptions = {
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
  sameSite: "lax" as const,
  httpOnly: false,
  secure: process.env.NODE_ENV === "production",
};

/** After sign-in, restore the account's saved preferences into cookies. */
export async function applyStoredPreferences(userId: string): Promise<void> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_settings")
    .select("locale, theme")
    .eq("user_id", userId)
    .maybeSingle();
  if (!data) return;
  const store = await cookies();
  store.set(LOCALE_COOKIE, data.locale, cookieOptions);
  store.set(THEME_COOKIE, data.theme, cookieOptions);
}
