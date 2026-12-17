"use client";

import { Mail, Send, Trash2, UserPlus } from "lucide-react";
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
  inviteStudent,
  sendPasswordReset,
  setSuspended,
  type AdminResult,
} from "./user-actions";

function useUserError() {
  const { t } = useI18n();
  const errors = t.admin.users.errors;
  return (code: string) => (code in errors ? errors[code as keyof typeof errors] : errors.generic);
}

export function AddStudentButtons() {
  const { t } = useI18n();
  const u = t.admin.users;
  const errorText = useUserError();
  const [mode, setMode] = useState<"create" | "invite" | null>(null);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [result, setResult] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      const response =
        mode === "create"
          ? await createStudent({ email, displayName: name })
          : await inviteStudent({ email, displayName: name });
      if (response.ok) {
        setResult({ tone: "success", text: mode === "create" ? u.created : u.invited });
        setMode(null);
        setEmail("");
        setName("");
      } else setResult({ tone: "danger", text: errorText(response.error) });
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          icon={<UserPlus className="size-4" aria-hidden />}
          onClick={() => {
            setResult(null);
            setMode("create");
          }}
        >
          {u.create}
        </Button>
        <Button
          variant="secondary"
          icon={<Send className="size-4" aria-hidden />}
          onClick={() => {
            setResult(null);
            setMode("invite");
          }}
        >
          {u.invite}
        </Button>
      </div>
      {result && !mode ? <Alert tone={result.tone}>{result.text}</Alert> : null}
      <Dialog
        open={mode !== null}
        onClose={() => setMode(null)}
        title={mode === "create" ? u.create : u.invite}
        description={mode === "create" ? u.createHelp : u.inviteHelp}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMode(null)}>
              {t.common.cancel}
            </Button>
            <Button loading={pending} onClick={submit}>
              {mode === "create" ? u.create : u.invite}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {result?.tone === "danger" ? <Alert tone="danger">{result.text}</Alert> : null}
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
  const [dialog, setDialog] = useState<"suspend" | "delete" | null>(null);
  const [confirmEmail, setConfirmEmail] = useState("");
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [pending, start] = useTransition();

  const run = (action: () => Promise<AdminResult>, success?: string, after?: () => void) =>
    start(async () => {
      const result = await action();
      if (result.ok) {
        setDialog(null);
        if (success) setMessage({ tone: "success", text: success });
        after?.();
        router.refresh();
      } else setMessage({ tone: "danger", text: errorText(result.error) });
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={<Mail className="size-4" aria-hidden />}
          loading={pending && !dialog}
          onClick={() => run(() => sendPasswordReset(id), u.resetSent)}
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
                  undefined,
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
