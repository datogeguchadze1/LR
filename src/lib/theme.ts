export const themePreferences = ["system", "light", "dark"] as const;
export type ThemePreference = (typeof themePreferences)[number];
export const THEME_COOKIE = "cc-theme";

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (themePreferences as readonly string[]).includes(value);
}

/**
 * Runs before first paint. Resolves "system" with matchMedia so the page never
 * flashes the wrong theme, and keeps following the OS while the preference is "system".
 */
export const themeBootScript = `(() => {
  try {
    const root = document.documentElement;
    const pref = root.dataset.themePref || "system";
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const p = root.dataset.themePref || "system";
      root.dataset.theme = p === "system" ? (mq.matches ? "dark" : "light") : p;
    };
    if (pref === "system") apply();
    mq.addEventListener("change", apply);
  } catch (_) {}
})();`;
