import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { signOut } from "@/features/auth/actions";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Account suspended" };

export default async function SuspendedPage() {
  const t = await getDictionary();
  return (
    <AuthShell title={t.common.appName}>
      <div className="space-y-4">
        <Alert tone="warning">{t.auth.suspended}</Alert>
        <form
          action={async () => {
            "use server";
            await signOut();
          }}
        >
          <Button type="submit" variant="secondary" className="w-full">
            {t.nav.signOut}
          </Button>
        </form>
      </div>
    </AuthShell>
  );
}
