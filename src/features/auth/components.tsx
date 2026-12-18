"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { useI18n } from "@/lib/i18n/client";
import type { Dictionary } from "@/lib/i18n/dictionaries/en";
import { signIn } from "./actions";
import { idle, type FormState } from "./schemas";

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
      <p className="text-center text-sm text-muted">{t.auth.forgotPassword}</p>
    </form>
  );
}
