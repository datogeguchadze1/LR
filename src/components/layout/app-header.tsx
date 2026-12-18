"use client";

import { clsx } from "clsx";
import { ChevronDown, LogOut, Menu, Settings, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/preferences/locale-switcher";
import { ThemeSwitcher } from "@/components/preferences/theme-switcher";
import { signOut } from "@/features/auth/actions";
import { SearchDialog } from "@/features/search/search-dialog";
import { useI18n } from "@/lib/i18n/client";
import { adminItem, isActive, navItems, type NavItem } from "./nav-items";

type ShellUser = { displayName: string; email: string; role: "admin" | "student" };

function NavLink({
  item,
  pathname,
  onNavigate,
  compact,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
  /** Icon-only below 2xl so the full set fits on laptop screens. */
  compact?: boolean;
}) {
  const { t } = useI18n();
  const active = isActive(pathname, item.href);
  const className = clsx(
    "inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors",
    active ? "bg-surface-2 text-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
  );
  const content = (
    <>
      <item.icon className="size-4" aria-hidden />
      <span className={compact ? "sr-only 2xl:not-sr-only" : undefined}>{t.nav[item.label]}</span>
    </>
  );
  // Isolated workspace routes need a document load so COOP/COEP apply.
  return item.hardNavigation ? (
    <a
      href={item.href}
      className={className}
      aria-current={active ? "page" : undefined}
      title={t.nav[item.label]}
    >
      {content}
    </a>
  ) : (
    <Link
      href={item.href}
      className={className}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
    >
      {content}
    </Link>
  );
}

function UserMenu({ user }: { user: ShellUser }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const initials = user.displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t.shell.userMenu}
        className="inline-flex items-center gap-1.5 rounded-md p-1 text-muted hover:bg-surface-2 hover:text-fg"
      >
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent-soft-fg">
          {initials}
        </span>
        <ChevronDown className="size-3.5" aria-hidden />
      </button>
      {open ? (
        <div
          id={menuId}
          className="absolute right-0 z-40 mt-2 w-64 rounded-lg border border-border bg-bg p-1.5 shadow-pop"
        >
          <div className="px-2.5 py-2">
            <p className="text-xs text-subtle">{t.shell.signedInAs}</p>
            <p className="truncate text-sm font-medium">{user.displayName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <div className="my-1 h-px bg-border" />
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-fg hover:bg-surface-2"
          >
            <Settings className="size-4 text-subtle" aria-hidden />
            {t.nav.settings}
          </Link>
          <form action={() => signOut("local")}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-sm text-fg hover:bg-surface-2"
            >
              <LogOut className="size-4 text-subtle" aria-hidden />
              {t.nav.signOut}
            </button>
          </form>
          <form action={() => signOut("global")}>
            <button
              type="submit"
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-muted hover:bg-surface-2 hover:text-fg"
            >
              <LogOut className="size-4 text-subtle" aria-hidden />
              {t.shell.signOutEverywhere}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

export function AppHeader({ user }: { user: ShellUser }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const items = user.role === "admin" ? [...navItems, adminItem] : navItems;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur supports-[backdrop-filter]:bg-bg/75">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-4">
        <button
          type="button"
          className="inline-flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg xl:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? t.a11y.closeNavigation : t.a11y.openNavigation}
        >
          {mobileOpen ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
        <Link href="/dashboard" className="mr-2 rounded-md">
          <Logo />
        </Link>
        <nav aria-label={t.a11y.mainNavigation} className="hidden items-center gap-0.5 xl:flex">
          {items.map((item) => (
            <NavLink key={item.href} item={item} pathname={pathname} compact />
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <SearchDialog />
          <div className="hidden sm:block xl:hidden 2xl:block">
            <LocaleSwitcher />
          </div>
          {/* Below sm the bar has no room for these; they move into the mobile menu. */}
          <ThemeSwitcher className="max-sm:hidden" />
          <UserMenu user={user} />
        </div>
      </div>
      {mobileOpen ? (
        <nav
          id="mobile-nav"
          aria-label={t.a11y.mainNavigation}
          className="border-t border-border bg-bg px-3 pt-2 pb-4 xl:hidden"
        >
          <ul className="grid gap-0.5 sm:grid-cols-2">
            {items.map((item) => (
              <li key={item.href}>
                <NavLink item={item} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-3 sm:hidden">
            <LocaleSwitcher />
            <ThemeSwitcher />
          </div>
        </nav>
      ) : null}
    </header>
  );
}
