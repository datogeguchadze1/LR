import { AppHeader } from "@/components/layout/app-header";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const [user, t] = await Promise.all([requireUserPage(), getDictionary()]);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-accent-fg focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t.a11y.skipToContent}
      </a>
      <AppHeader user={{ displayName: user.displayName, email: user.email, role: user.role }} />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
