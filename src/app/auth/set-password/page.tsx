import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { Alert } from "@/components/ui/feedback";
import { SetPasswordForm } from "@/features/auth/components";
import { getCurrentUser } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Set password" };

/** Reached from invitation and recovery links after /auth/confirm created a session. */
export default async function SetPasswordPage() {
  const [t, user] = await Promise.all([getDictionary(), getCurrentUser()]);

  return (
    <AuthShell
      title={t.auth.setPasswordTitle}
      lead={user ? t.auth.setPasswordLead : undefined}
      footer={
        <Link href="/login" className="text-accent hover:underline">
          {t.auth.backToSignIn}
        </Link>
      }
    >
      {user ? <SetPasswordForm /> : <Alert tone="danger">{t.auth.linkInvalid}</Alert>}
    </AuthShell>
  );
}
