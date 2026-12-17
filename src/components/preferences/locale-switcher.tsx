"use client";

import { clsx } from "clsx";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocalePreference } from "@/features/preferences/actions";
import { useI18n } from "@/lib/i18n/client";
import { localeNames, locales } from "@/lib/i18n/config";

export function LocaleSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <label className={clsx("relative inline-flex items-center", className)}>
      <span className="sr-only">{t.language.label}</span>
      <Languages className="pointer-events-none absolute left-2 size-3.5 text-subtle" aria-hidden />
      <select
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value;
          startTransition(async () => {
            await setLocalePreference(next);
            router.refresh();
          });
        }}
        className="h-8 appearance-none rounded-md border border-border bg-surface pr-3 pl-7 text-xs font-medium text-fg hover:bg-surface-2"
      >
        {locales.map((l) => (
          <option key={l} value={l}>
            {localeNames[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
