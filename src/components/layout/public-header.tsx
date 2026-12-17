import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { LocaleSwitcher } from "@/components/preferences/locale-switcher";
import { ThemeSwitcher } from "@/components/preferences/theme-switcher";
import { LinkButton } from "@/components/ui/button";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";

export function PublicHeader({ t, signedIn }: { t: Dictionary; signedIn?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur supports-[backdrop-filter]:bg-bg/75">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="rounded-md" aria-label={t.common.appName}>
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <div className="hidden sm:block">
            <LocaleSwitcher />
          </div>
          <ThemeSwitcher />
          <LinkButton href={signedIn ? "/dashboard" : "/login"} size="sm">
            {signedIn ? t.nav.dashboard : t.nav.signIn}
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
