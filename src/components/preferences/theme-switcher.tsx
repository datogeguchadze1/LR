"use client";

import { clsx } from "clsx";
import { Monitor, Moon, Sun } from "lucide-react";
import { useId, useSyncExternalStore, useTransition } from "react";
import { setThemePreference } from "@/features/preferences/actions";
import { useI18n } from "@/lib/i18n/client";
import type { ThemePreference } from "@/lib/theme";

const options: { value: ThemePreference; Icon: typeof Sun }[] = [
  { value: "system", Icon: Monitor },
  { value: "light", Icon: Sun },
  { value: "dark", Icon: Moon },
];

function applyTheme(pref: ThemePreference) {
  const root = document.documentElement;
  root.dataset.themePref = pref;
  root.dataset.theme =
    pref === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : pref;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme-pref"] });
  return () => observer.disconnect();
}

function readPreference(): ThemePreference {
  const value = document.documentElement.dataset.themePref;
  return value === "light" || value === "dark" ? value : "system";
}

export function ThemeSwitcher({ className }: { className?: string }) {
  const { t } = useI18n();
  const [, startTransition] = useTransition();
  // Two switchers can be on the page (header and mobile menu); each needs its own radio group.
  const group = useId();
  const current = useSyncExternalStore(subscribe, readPreference, () => "system" as ThemePreference);

  return (
    <fieldset className={clsx("inline-flex rounded-md border border-border bg-surface p-0.5", className)}>
      <legend className="sr-only">{t.theme.label}</legend>
      {options.map(({ value, Icon }) => (
        <label
          key={value}
          className={clsx(
            "relative inline-flex size-7 cursor-pointer items-center justify-center rounded-[5px] text-subtle",
            "transition-colors hover:text-fg has-[:checked]:bg-surface-3 has-[:checked]:text-fg",
            "has-[:focus-visible]:outline-focus has-[:focus-visible]:outline-2",
          )}
          title={t.theme[value]}
        >
          <input
            type="radio"
            name={group}
            value={value}
            className="sr-only"
            checked={current === value}
            onChange={() => {
              applyTheme(value);
              startTransition(() => setThemePreference(value));
            }}
          />
          <Icon className="size-3.5" aria-hidden />
          <span className="sr-only">{t.theme[value]}</span>
        </label>
      ))}
    </fieldset>
  );
}
