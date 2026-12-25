import { AppHeader } from "@/components/layout/app-header";
import { PublicHeader } from "@/components/layout/public-header";
import { LocaleSwitcher } from "@/components/preferences/locale-switcher";
import { getReader } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";

/** Pages anyone can read. Signed-in users get the normal app header. */
export default async function OpenLayout({ children }: LayoutProps<"/">) {
  const [user, t] = await Promise.all([getReader(), getDictionary()]);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.a11y.skipToContent}
      </a>
      {user ? (
        <AppHeader user={{ displayName: user.displayName, email: user.email, role: user.role }} />
      ) : (
        <>
          <PublicHeader t={t} />
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border bg-surface px-4 py-2 text-sm text-muted sm:px-6">
            <p>{t.guest.notice}</p>
            {/* The header has no room for the language switcher below sm. */}
            <div className="sm:hidden">
              <LocaleSwitcher />
            </div>
          </div>
        </>
      )}
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
