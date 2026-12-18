"use client";

import { KeyRound, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import {
  createStudent,
  deleteStudent,
  resetStudentPassword,
  setSuspended,
  type AdminResult,
} from "./user-actions";

function useUserError() {
  const { t } = useI18n();
  const errors = t.admin.users.errors;
  return (code: string) => (code in errors ? errors[code as keyof typeof errors] : errors.generic);
}

type IssuedPassword = { email: string; password: string };

/** Shown once, right after a password is generated; it cannot be retrieved later. */
function IssuedPasswordNotice({ title, issued }: { title: string; issued: IssuedPassword }) {
  const { t } = useI18n();
  const u = t.admin.users;
  return (
    <Alert tone="success">
      <p className="font-medium">{title}</p>
      <dl className="mt-2 space-y-1">
        <div className="flex flex-wrap gap-x-2">
          <dt>{u.email}:</dt>
          <dd className="break-all">{issued.email}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt>{t.auth.password}:</dt>
          <dd>
            <code className="font-mono select-all" data-testid="issued-password">
              {issued.password}
            </code>
          </dd>
        </div>
      </dl>
      <p className="mt-2">{u.passwordOnce}</p>
    </Alert>
  );
}

export function AddStudentButton() {
  const { t } = useI18n();
  const u = t.admin.users;
  const errorText = useUserError();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedPassword | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      setError(null);
      const response = await createStudent({ email, displayName: name });
      if (response.ok) {
        setIssued({ email, password: response.password });
        setOpen(false);
        setEmail("");
        setName("");
      } else setError(errorText(response.error));
    });

  return (
    <div className="space-y-3">
      <Button
        icon={<UserPlus className="size-4" aria-hidden />}
        onClick={() => {
          setError(null);
          setIssued(null);
          setOpen(true);
        }}
      >
        {u.create}
      </Button>
      {issued ? <IssuedPasswordNotice title={u.created} issued={issued} /> : null}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={u.create}
        description={u.createHelp}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button loading={pending} onClick={submit}>
              {u.create}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label={u.email}>
            {(p) => (
              <Input
                {...p}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="off"
                autoFocus
              />
            )}
          </Field>
          <Field label={u.displayName}>
            {(p) => <Input {...p} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />}
          </Field>
        </div>
      </Dialog>
    </div>
  );
}

export function StudentActions({
  id,
  name,
  email,
  suspended,
}: {
  id: string;
  name: string;
  email: string;
  suspended: boolean;
}) {
  const { t } = useI18n();
  const u = t.admin.users;
  const errorText = useUserError();
  const router = useRouter();
  const [dialog, setDialog] = useState<"reset" | "suspend" | "delete" | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [message, setMessage] = useState<{ tone: "danger"; text: string } | null>(null);
  const [issued, setIssued] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const resetPassword = () =>
    start(async () => {
      const result = await resetStudentPassword(id);
      setDialog(null);
      if (result.ok) setIssued(result.password);
      else setMessage({ tone: "danger", text: errorText(result.error) });
    });

  const run = (action: () => Promise<AdminResult>, after?: () => void) =>
    start(async () => {
      const result = await action();
      if (result.ok) {
        setDialog(null);
        after?.();
        router.refresh();
      } else setMessage({ tone: "danger", text: errorText(result.error) });
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={<KeyRound className="size-4" aria-hidden />}
          onClick={() => {
            setMessage(null);
            setIssued(null);
            setDialog("reset");
          }}
        >
          {u.resetPassword}
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setMessage(null);
            setDialog("suspend");
          }}
        >
          {suspended ? u.reactivate : u.suspend}
        </Button>
        <Button
          variant="danger"
          icon={<Trash2 className="size-4" aria-hidden />}
          onClick={() => {
            setMessage(null);
            setConfirmEmail("");
            setDialog("delete");
          }}
        >
          {u.delete}
        </Button>
      </div>
      {message && !dialog ? <Alert tone={message.tone}>{message.text}</Alert> : null}
      {issued ? <IssuedPasswordNotice title={u.passwordReset} issued={{ email, password: issued }} /> : null}

      <Dialog
        open={dialog === "reset"}
        onClose={() => setDialog(null)}
        title={u.resetPassword}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button loading={pending} onClick={resetPassword}>
              {u.resetPassword}
            </Button>
          </>
        }
      >
        <p className="text-sm">{format(u.resetConfirm, { name })}</p>
      </Dialog>

      <Dialog
        open={dialog === "suspend"}
        onClose={() => setDialog(null)}
        title={suspended ? u.reactivate : u.suspend}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant={suspended ? "primary" : "danger"}
              loading={pending}
              onClick={() => run(() => setSuspended(id, !suspended))}
            >
              {suspended ? u.reactivate : u.suspend}
            </Button>
          </>
        }
      >
        <p className="text-sm">{format(suspended ? u.reactivateConfirm : u.suspendConfirm, { name })}</p>
      </Dialog>

      <Dialog
        open={dialog === "delete"}
        onClose={() => setDialog(null)}
        title={u.delete}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              loading={pending}
              disabled={confirmEmail.trim().toLowerCase() !== email.toLowerCase()}
              onClick={() =>
                run(
                  () => deleteStudent(id, confirmEmail),
                  () => router.push("/admin/users"),
                )
              }
            >
              {u.delete}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {message?.tone === "danger" ? <Alert tone="danger">{message.text}</Alert> : null}
          <p className="text-sm">{format(u.deleteConfirm, { name })}</p>
          <Field label={u.email}>
            {(p) => (
              <Input
                {...p}
                value={confirmEmail}
                onChange={(e) => setConfirmEmail(e.target.value)}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
      </Dialog>
    </div>
  );
}
