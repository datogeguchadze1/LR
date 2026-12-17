"use client";

import { clsx } from "clsx";
import { BookOpenText, Gauge, ListChecks, Medal, Users, Library } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";

const items = [
  { href: "/admin", key: "overview", Icon: Gauge, exact: true },
  { href: "/admin/curriculum", key: "curriculum", Icon: BookOpenText },
  { href: "/admin/banks", key: "banks", Icon: Library },
  { href: "/admin/exams", key: "exams", Icon: ListChecks },
  { href: "/admin/users", key: "users", Icon: Users },
  { href: "/admin/xp", key: "xp", Icon: Medal },
] as const;

export function AdminNav() {
  const { t } = useI18n();
  const pathname = usePathname();
  return (
    <nav
      aria-label={t.admin.title}
      className="border-b border-border bg-surface px-3 py-3 md:sticky md:top-14 md:h-[calc(100dvh-3.5rem)] md:w-56 md:shrink-0 md:border-r md:border-b-0 md:py-6"
    >
      <p className="mb-2 hidden px-2 text-xs font-semibold tracking-wide text-subtle uppercase md:block">
        {t.admin.title}
      </p>
      <ul className="flex gap-1 overflow-x-auto md:flex-col">
        {items.map(({ href, key, Icon, ...rest }) => {
          const active = "exact" in rest ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={clsx(
                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap",
                  active
                    ? "bg-bg font-medium text-fg shadow-sm"
                    : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <Icon className="size-4" aria-hidden />
                {t.admin.nav[key]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
