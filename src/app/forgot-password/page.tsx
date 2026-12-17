import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components";
import { getDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage() {
  const t = await getDictionary();
  return (
    <AuthShell
      title={t.auth.forgotTitle}
      lead={t.auth.forgotLead}
      footer={
        <Link href="/login" className="text-accent hover:underline">
          {t.auth.backToSignIn}
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
