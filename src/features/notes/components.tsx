"use client";

import { Bookmark, BookmarkCheck, FolderPlus, NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import {
  createFolder,
  createNote,
  deleteFolder,
  deleteNote,
  renameFolder,
  setNoteTags,
  toggleLessonBookmark,
  toggleUrlBookmark,
  updateNote,
} from "./actions";
import { useAutosave } from "@/lib/use-autosave";
import { RichTextEditor } from "./note-editor";

export function NewNoteButton({
  lessonId,
  folderId,
  label,
}: {
  lessonId?: string;
  folderId?: string;
  label?: string;
}) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      // Long labels (Georgian) wrap instead of overflowing the narrow lesson sidebar.
      className="h-auto! min-h-8 max-w-full py-1.5 text-left whitespace-normal!"
      size="sm"
      icon={<Plus className="size-4" aria-hidden />}
      loading={pending}
      onClick={() =>
        start(async () => {
          const result = await createNote({ lessonId: lessonId ?? null, folderId: folderId ?? null });
          if (result.ok) router.push(`/notes/${result.data.id}`);
        })
      }
    >
      {label ?? t.notes.newNote}
    </Button>
  );
}

export function FolderManager({ folders }: { folders: { id: string; name: string }[] }) {
  const { t } = useI18n();
  const n = t.notes;
  const [dialog, setDialog] = useState<
    null | { kind: "create" } | { kind: "rename" | "delete"; id: string; name: string }
  >(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = () =>
    start(async () => {
      if (!dialog) return;
      const result =
        dialog.kind === "create"
          ? await createFolder(value)
          : dialog.kind === "rename"
            ? await renameFolder(dialog.id, value)
            : await deleteFolder(dialog.id);
      if (!result.ok) setError(result.error === "exists" ? n.exists : t.common.unknownError);
      else setDialog(null);
    });

  return (
    <>
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold tracking-wide text-subtle uppercase">{n.folders}</h2>
        <button
          type="button"
          className="inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
          aria-label={n.newFolder}
          title={n.newFolder}
          onClick={() => {
            setValue("");
            setError(null);
            setDialog({ kind: "create" });
          }}
        >
          <FolderPlus className="size-4" aria-hidden />
        </button>
      </div>
      <ul className="mt-1 space-y-0.5 text-sm">
        {folders.map((f) => (
          <li key={f.id} className="group flex items-center">
            <Link
              href={`/notes?folder=${f.id}`}
              className="min-w-0 flex-1 truncate rounded-md px-2 py-1 text-muted hover:bg-surface-2 hover:text-fg"
            >
              {f.name}
            </Link>
            <button
              type="button"
              className="hidden size-6 items-center justify-center rounded-sm text-subtle group-focus-within:inline-flex group-hover:inline-flex hover:text-fg"
              aria-label={`${n.renameFolder}: ${f.name}`}
              onClick={() => {
                setValue(f.name);
                setError(null);
                setDialog({ kind: "rename", id: f.id, name: f.name });
              }}
            >
              <Pencil className="size-3" aria-hidden />
            </button>
            <button
              type="button"
              className="hidden size-6 items-center justify-center rounded-sm text-subtle group-focus-within:inline-flex group-hover:inline-flex hover:text-danger"
              aria-label={`${n.deleteFolder}: ${f.name}`}
              onClick={() => {
                setError(null);
                setDialog({ kind: "delete", id: f.id, name: f.name });
              }}
            >
              <Trash2 className="size-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <Dialog
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={
          dialog?.kind === "create"
            ? n.newFolder
            : dialog?.kind === "rename"
              ? n.renameFolder
              : n.deleteFolder
        }
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant={dialog?.kind === "delete" ? "danger" : "primary"}
              loading={pending}
              onClick={submit}
            >
              {dialog?.kind === "delete" ? t.common.delete : t.common.save}
            </Button>
          </>
        }
      >
        {error ? (
          <Alert tone="danger" className="mb-3">
            {error}
          </Alert>
        ) : null}
        {dialog?.kind === "delete" ? (
          <p className="text-sm">{format(n.deleteFolderConfirm, { name: dialog.name })}</p>
        ) : (
          <Field label={n.folderName}>
            {(p) => (
              <Input
                {...p}
                value={value}
                maxLength={80}
                onChange={(e) => setValue(e.target.value)}
                autoFocus
              />
            )}
          </Field>
        )}
      </Dialog>
    </>
  );
}

export function NoteDetail({
  note,
  folders,
  locale,
}: {
  note: {
    id: string;
    title: string;
    body: Record<string, unknown>;
    updatedAt: string;
    folderId: string | null;
    tags: string[];
    lesson: { id: string; title: string; href: string } | null;
  };
  folders: { id: string; name: string }[];
  locale: string;
}) {
  const { t } = useI18n();
  const n = t.notes;
  const router = useRouter();
  const [title, setTitle] = useState(note.title);
  const [tags, setTags] = useState(note.tags.join(", "));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const timeFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { timeStyle: "short" });

  const persist = useCallback(
    async (patch: Parameters<typeof updateNote>[1]) => {
      const result = await updateNote(note.id, patch);
      return result.ok ? { ok: true, at: result.data.updatedAt } : { ok: false };
    },
    [note.id],
  );
  // Title and body are saved together so a pending title never overwrites newer body text.
  const draft = useRef<{ title?: string; body?: Record<string, unknown>; bodyText?: string }>({});
  const { status, queue, retry } = useAutosave(persist);

  const statusText =
    status.state === "saving"
      ? n.saving
      : status.state === "error"
        ? n.saveError
        : status.state === "saved" && status.at
          ? format(n.savedAt, { time: timeFormat.format(new Date(status.at)) })
          : n.saved;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/notes" className="text-sm text-subtle hover:text-fg">
          {n.backToNotes}
        </Link>
        <span
          aria-live="polite"
          className={status.state === "error" ? "text-xs font-medium text-danger" : "text-xs text-subtle"}
        >
          {statusText}
        </span>
        {status.state === "error" ? (
          <Button size="sm" variant="secondary" onClick={() => void retry()}>
            {n.retry}
          </Button>
        ) : null}
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto"
          icon={<Trash2 className="size-4" aria-hidden />}
          onClick={() => setConfirmDelete(true)}
        >
          {n.delete}
        </Button>
      </div>

      <input
        value={title}
        maxLength={200}
        placeholder={n.titlePlaceholder}
        aria-label={n.titlePlaceholder}
        onChange={(e) => {
          setTitle(e.target.value);
          draft.current.title = e.target.value;
          queue({ ...draft.current });
        }}
        className="w-full border-0 bg-transparent text-2xl font-semibold tracking-[-0.01em] outline-none placeholder:text-subtle"
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={n.folders}>
          {(p) => (
            <Select
              {...p}
              defaultValue={note.folderId ?? ""}
              onChange={(e) =>
                void persist({ folderId: e.target.value || null }).then(() => router.refresh())
              }
            >
              <option value="">{n.noFolder}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={n.tags} description={n.tagsHelp}>
          {(p) => (
            <Input
              {...p}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              onBlur={() =>
                void setNoteTags(
                  note.id,
                  tags
                    .split(",")
                    .map((x) => x.trim())
                    .filter(Boolean),
                )
              }
            />
          )}
        </Field>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">{n.linkedLesson}</p>
          {note.lesson ? (
            <Link href={note.lesson.href} className="block truncate text-sm text-accent hover:underline">
              {note.lesson.title}
            </Link>
          ) : (
            <p className="text-sm text-subtle">{n.noLesson}</p>
          )}
        </div>
      </div>

      <RichTextEditor
        initial={note.body}
        label={n.title}
        onChange={(body, text) => {
          draft.current.body = body;
          draft.current.bodyText = text;
          queue({ ...draft.current });
        }}
      />

      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={n.delete}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmDelete(false)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() =>
                start(async () => {
                  const result = await deleteNote(note.id);
                  if (result.ok) router.push("/notes");
                })
              }
            >
              {t.common.delete}
            </Button>
          </>
        }
      >
        <p className="text-sm">{n.deleteConfirm}</p>
      </Dialog>
    </div>
  );
}

export function LessonBookmarkButton({
  lessonId,
  title,
  bookmarked,
}: {
  lessonId: string;
  title: string;
  bookmarked: boolean;
}) {
  const { t } = useI18n();
  const path = usePathname();
  const [state, setState] = useState(bookmarked);
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant={state ? "secondary" : "ghost"}
      loading={pending}
      aria-pressed={state}
      icon={
        state ? (
          <BookmarkCheck className="size-4 text-accent" aria-hidden />
        ) : (
          <Bookmark className="size-4" aria-hidden />
        )
      }
      onClick={() =>
        start(async () => {
          const result = await toggleLessonBookmark(lessonId, title, path);
          if (result.ok) setState(result.data.bookmarked);
        })
      }
    >
      {state ? t.bookmarks.bookmarked : t.bookmarks.add}
    </Button>
  );
}

export function UrlBookmarkButton({
  url,
  title,
  bookmarked,
  type = "resource",
}: {
  url: string;
  title: string;
  bookmarked: boolean;
  type?: "doc" | "resource";
}) {
  const { t } = useI18n();
  const path = usePathname();
  const [state, setState] = useState(bookmarked);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={state}
      aria-label={`${state ? t.bookmarks.remove : t.bookmarks.add}: ${title}`}
      title={state ? t.bookmarks.remove : t.bookmarks.add}
      onClick={() =>
        start(async () => {
          const result = await toggleUrlBookmark({ url, title, type }, path);
          if (result.ok) setState(result.data.bookmarked);
        })
      }
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-subtle hover:bg-surface-2 hover:text-fg"
    >
      {state ? (
        <BookmarkCheck className="size-3.5 text-accent" aria-hidden />
      ) : (
        <Bookmark className="size-3.5" aria-hidden />
      )}
    </button>
  );
}

export function LessonNotesPanel({
  lessonId,
  notes,
}: {
  lessonId: string;
  notes: { id: string; title: string }[];
}) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="lesson-notes-title">
      <p
        id="lesson-notes-title"
        className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-subtle uppercase"
      >
        <NotebookPen className="size-3.5" aria-hidden />
        {t.notes.lessonNotes}
      </p>
      {notes.length ? (
        <ul className="mb-2 space-y-1 text-sm">
          {notes.map((note) => (
            <li key={note.id}>
              <Link href={`/notes/${note.id}`} className="text-muted hover:text-fg">
                {note.title || t.notes.untitled}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 text-sm text-subtle">{t.notes.noLessonNotes}</p>
      )}
      <NewNoteButton lessonId={lessonId} label={t.notes.newNoteForLesson} />
    </section>
  );
}
