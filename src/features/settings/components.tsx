"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { idle, PASSWORD_MIN, type FormState } from "@/features/auth/schemas";
import { useI18n } from "@/lib/i18n/client";
import {
  changeEmail,
  changePassword,
  removeAvatar,
  updateLearningPrefs,
  updateProfile,
  uploadAvatar,
} from "./actions";

/** Resolves a message key from the settings, auth or common dictionaries. */
function useMessage() {
  const { t } = useI18n();
  return (key?: string) => {
    if (!key) return undefined;
    for (const group of [t.settings, t.auth, t.common] as Record<string, string>[]) {
      if (key in group) return group[key];
    }
    return t.common.unknownError;
  };
}

function Status({ state }: { state: FormState }) {
  const message = useMessage()(state.message);
  if (!message) return null;
  return <Alert tone={state.status === "success" ? "success" : "danger"}>{message}</Alert>;
}

export function ProfileForm({ displayName }: { displayName: string }) {
  const { t } = useI18n();
  const msg = useMessage();
  const [state, action, pending] = useActionState(updateProfile, idle);
  return (
    <form action={action} className="space-y-4">
      <Status state={state} />
      <Field label={t.settings.displayName} error={msg(state.fieldErrors?.displayName)}>
        {(p) => <Input {...p} name="displayName" defaultValue={displayName} maxLength={80} required />}
      </Field>
      <Button type="submit" loading={pending}>
        {t.common.save}
      </Button>
    </form>
  );
}

export function AvatarForm({ avatarUrl, initials }: { avatarUrl: string | null; initials: string }) {
  const { t } = useI18n();
  const msg = useMessage();
  const [state, action, pending] = useActionState(uploadAvatar, idle);
  const [removing, startRemove] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <Status state={state} />
      <div className="flex items-center gap-4">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- user upload served from Supabase Storage
          <img src={avatarUrl} alt="" className="size-16 rounded-full border border-border object-cover" />
        ) : (
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-accent-soft text-lg font-semibold text-accent-soft-fg">
            {initials}
          </span>
        )}
        <div className="space-y-2">
          <Field
            label={t.settings.avatar}
            description={t.settings.avatarHelp}
            error={msg(state.fieldErrors?.avatar)}
          >
            {(p) => (
              <input
                {...p}
                type="file"
                name="avatar"
                accept="image/png,image/jpeg,image/webp"
                className="block w-full max-w-full text-sm text-muted file:mr-3 file:rounded-md file:border file:border-border-strong file:bg-surface file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-fg hover:file:bg-surface-2"
                onChange={() => formRef.current?.requestSubmit()}
              />
            )}
          </Field>
          {pending ? <p className="text-xs text-subtle">{t.common.saving}</p> : null}
          {avatarUrl ? (
            <Button
              variant="ghost"
              size="sm"
              loading={removing}
              onClick={() => startRemove(() => removeAvatar())}
            >
              {t.settings.removeAvatar}
            </Button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

export function EmailForm({ email }: { email: string }) {
  const { t } = useI18n();
  const msg = useMessage();
  const [state, action, pending] = useActionState(changeEmail, idle);
  return (
    <form action={action} className="space-y-4">
      <Status state={state} />
      <Field label={t.auth.email} description={t.settings.emailHelp} error={msg(state.fieldErrors?.email)}>
        {(p) => <Input {...p} name="email" type="email" defaultValue={email} autoComplete="email" required />}
      </Field>
      <Button type="submit" variant="secondary" loading={pending}>
        {t.settings.changeEmail}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const { t } = useI18n();
  const msg = useMessage();
  const [state, action, pending] = useActionState(changePassword, idle);
  return (
    <form action={action} className="space-y-4">
      <Status state={state} />
      <Field label={t.settings.currentPassword} error={msg(state.fieldErrors?.current)}>
        {(p) => <Input {...p} name="current" type="password" autoComplete="current-password" required />}
      </Field>
      <Field
        label={t.auth.newPassword}
        description={t.auth.passwordTooShort}
        error={msg(state.fieldErrors?.password)}
      >
        {(p) => (
          <Input
            {...p}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            required
          />
        )}
      </Field>
      <Button type="submit" variant="secondary" loading={pending}>
        {t.settings.changePassword}
      </Button>
    </form>
  );
}

export function LearningPrefsForm({ defaultLayer }: { defaultLayer: "beginner" | "deep" }) {
  const { t } = useI18n();
  const [value, setValue] = useState(defaultLayer);
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  return (
    <div className="space-y-2">
      <Field label={t.settings.defaultLayer}>
        {(p) => (
          <Select
            {...p}
            value={value}
            disabled={pending}
            onChange={(e) => {
              const next = e.target.value as "beginner" | "deep";
              setValue(next);
              setSaved(false);
              start(async () => {
                await updateLearningPrefs(next);
                setSaved(true);
              });
            }}
            className="max-w-xs"
          >
            <option value="beginner">{t.settings.layerBeginner}</option>
            <option value="deep">{t.settings.layerDeep}</option>
          </Select>
        )}
      </Field>
      <p aria-live="polite" className="text-xs text-subtle">
        {pending ? t.common.saving : saved ? t.common.saved : ""}
      </p>
    </div>
  );
}
