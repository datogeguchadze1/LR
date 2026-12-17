"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { useI18n } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { requestPasswordReset, setPassword, signIn } from "./actions";
import { idle, PASSWORD_MIN, type FormState } from "./schemas";

type AuthKey = keyof Dictionary["auth"];

function useAuthText() {
  const { t } = useI18n();
  return (key: string | undefined) => (key && key in t.auth ? t.auth[key as AuthKey] : undefined);
}

function FormMessage({ state }: { state: FormState }) {
  const text = useAuthText();
  const message = text(state.message);
  if (!message) return null;
  return <Alert tone={state.status === "success" ? "success" : "danger"}>{message}</Alert>;
}

export function SignInForm({ next, linkError }: { next?: string; linkError?: boolean }) {
  const { t } = useI18n();
  const text = useAuthText();
  const [state, action, pending] = useActionState(signIn, idle);

  return (
    <form action={action} className="space-y-4" noValidate>
      {linkError && state.status === "idle" ? <Alert tone="danger">{t.auth.linkInvalid}</Alert> : null}
      <FormMessage state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label={t.auth.email} error={text(state.fieldErrors?.email)}>
        {(p) => <Input {...p} name="email" type="email" autoComplete="email" required autoFocus />}
      </Field>
      <Field label={t.auth.password}>
        {(p) => <Input {...p} name="password" type="password" autoComplete="current-password" required />}
      </Field>
      <Button type="submit" className="w-full" loading={pending}>
        {t.auth.submitSignIn}
      </Button>
      <p className="text-center text-sm">
        <Link href="/forgot-password" className="text-accent hover:underline">
          {t.auth.forgotPassword}
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { t } = useI18n();
  const text = useAuthText();
  const [state, action, pending] = useActionState(requestPasswordReset, idle);

  if (state.status === "success") return <FormMessage state={state} />;

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field label={t.auth.email} error={text(state.fieldErrors?.email)}>
        {(p) => <Input {...p} name="email" type="email" autoComplete="email" required autoFocus />}
      </Field>
      <Button type="submit" className="w-full" loading={pending}>
        {t.auth.sendResetLink}
      </Button>
    </form>
  );
}

export function SetPasswordForm() {
  const { t } = useI18n();
  const text = useAuthText();
  const [state, action, pending] = useActionState(setPassword, idle);

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <Field
        label={t.auth.newPassword}
        error={text(state.fieldErrors?.password)}
        description={t.auth.passwordTooShort}
      >
        {(p) => (
          <Input
            {...p}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            required
            autoFocus
          />
        )}
      </Field>
      <Field label={t.auth.confirmPassword} error={text(state.fieldErrors?.confirm)}>
        {(p) => <Input {...p} name="confirm" type="password" autoComplete="new-password" required />}
      </Field>
      <Button type="submit" className="w-full" loading={pending}>
        {t.auth.setPasswordSubmit}
      </Button>
    </form>
  );
}
