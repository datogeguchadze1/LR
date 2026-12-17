import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LocaleSwitcher } from "@/components/preferences/locale-switcher";
import { ThemeSwitcher } from "@/components/preferences/theme-switcher";
import {
  AvatarForm,
  EmailForm,
  LearningPrefsForm,
  PasswordForm,
  ProfileForm,
} from "@/features/settings/components";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-border py-8 md:grid-cols-[14rem_minmax(0,1fr)]">
      <h2 className="text-base font-semibold">{title}</h2>
      <div className="max-w-lg space-y-8">{children}</div>
    </section>
  );
}

export default async function SettingsPage() {
  const [user, t, supabase] = await Promise.all([requireUserPage(), getDictionary(), createClient()]);
  const { data: settings } = await supabase
    .from("user_settings")
    .select("learning_prefs")
    .eq("user_id", user.id)
    .single();
  const prefs = (settings?.learning_prefs ?? {}) as { defaultLayer?: "beginner" | "deep" };
  const avatarUrl = user.avatarPath
    ? supabase.storage.from("avatars").getPublicUrl(user.avatarPath).data.publicUrl
    : null;
  const initials = user.displayName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{t.settings.title}</h1>
      <div className="mt-8">
        <Section title={t.settings.profile}>
          <AvatarForm avatarUrl={avatarUrl} initials={initials} />
          <ProfileForm displayName={user.displayName} />
        </Section>
        <Section title={t.settings.account}>
          <EmailForm email={user.email} />
          <PasswordForm />
        </Section>
        <Section title={t.settings.preferences}>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t.language.label}</p>
            <LocaleSwitcher />
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">{t.theme.label}</p>
            <ThemeSwitcher />
          </div>
          <LearningPrefsForm defaultLayer={prefs.defaultLayer === "deep" ? "deep" : "beginner"} />
        </Section>
      </div>
    </main>
  );
}
