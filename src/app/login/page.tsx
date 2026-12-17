import type { Metadata } from "next";
import { AuthShell } from "@/components/layout/auth-shell";
import { SignInForm } from "@/features/auth/components";
import { getDictionary } from "@/lib/i18n/server";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [t, params] = await Promise.all([getDictionary(), searchParams]);
  const next = typeof params.next === "string" ? safeNextPath(params.next) : undefined;

  return (
    <AuthShell title={t.auth.signInTitle} lead={t.auth.signInLead} footer={t.welcome.accessNote}>
      <SignInForm next={next} linkError={params.error === "link"} />
    </AuthShell>
  );
}
