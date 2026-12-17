import { NotebookPen, Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { clsx } from "clsx";
import { EmptyState } from "@/components/ui/feedback";
import { FolderManager, NewNoteButton } from "@/features/notes/components";
import { listFoldersAndTags, listNotes, type NoteSummary } from "@/features/notes/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Notes" };

function NoteItem({
  note,
  untitled,
  dateFormat,
}: {
  note: NoteSummary;
  untitled: string;
  dateFormat: Intl.DateTimeFormat;
}) {
  return (
    <li>
      <Link href={`/notes/${note.id}`} className="block rounded-md px-3 py-2.5 hover:bg-surface">
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate font-medium">{note.title || untitled}</span>
          <span className="shrink-0 text-xs text-subtle">{dateFormat.format(new Date(note.updatedAt))}</span>
        </span>
        {note.excerpt ? (
          <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{note.excerpt}</span>
        ) : null}
        {note.tags.length ? (
          <span className="mt-1 flex flex-wrap gap-1">
            {note.tags.map((tag) => (
              <span key={tag} className="rounded-sm bg-surface-2 px-1.5 text-xs text-muted">
                {tag}
              </span>
            ))}
          </span>
        ) : null}
      </Link>
    </li>
  );
}

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const [, locale, params] = await Promise.all([requireUserPage(), getLocale(), searchParams]);
  const str = (v: unknown) => (typeof v === "string" && v.length <= 200 ? v : undefined);
  const filter = {
    folder: str(params.folder),
    tag: str(params.tag),
    q: str(params.q),
    lesson: str(params.lesson),
  };
  const filtered = Boolean(filter.folder || filter.tag || filter.q || filter.lesson);
  const [t, notes, { folders, tags }] = await Promise.all([
    getDictionary(locale),
    listNotes(locale, filter),
    listFoldersAndTags(),
  ]);
  const n = t.notes;
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", { dateStyle: "medium" });

  // Automatic grouping: by learning direction, then lesson; unlinked notes last.
  const groups = new Map<
    string,
    { title: string; lessons: Map<string, { title: string; notes: NoteSummary[] }> }
  >();
  const unlinked: NoteSummary[] = [];
  for (const note of notes) {
    if (!note.lesson) {
      unlinked.push(note);
      continue;
    }
    const dir = groups.get(note.lesson.directionSlug) ?? {
      title: note.lesson.directionTitle,
      lessons: new Map(),
    };
    const lesson = dir.lessons.get(note.lesson.id) ?? { title: note.lesson.title, notes: [] };
    lesson.notes.push(note);
    dir.lessons.set(note.lesson.id, lesson);
    groups.set(note.lesson.directionSlug, dir);
  }

  const link = (active: boolean) =>
    clsx(
      "block truncate rounded-md px-2 py-1 text-sm",
      active ? "bg-accent-soft text-accent-soft-fg" : "text-muted hover:bg-surface-2 hover:text-fg",
    );

  return (
    <main
      id="main"
      className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-10 sm:px-6 md:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <aside className="space-y-6">
        <form action="/notes" role="search">
          <label className="relative block">
            <span className="sr-only">{n.searchNotes}</span>
            <Search
              className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-subtle"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={filter.q}
              placeholder={n.searchNotes}
              className="h-9 w-full rounded-md border border-border-strong bg-bg pr-3 pl-8 text-sm outline-none focus-visible:border-accent"
            />
          </label>
        </form>
        <nav aria-label={n.title} className="space-y-0.5">
          <Link href="/notes" className={link(!filtered)}>
            {n.all}
          </Link>
          <Link href="/notes?folder=none" className={link(filter.folder === "none")}>
            {n.noFolder}
          </Link>
        </nav>
        <div>
          <FolderManager folders={folders} />
        </div>
        {tags.length ? (
          <div>
            <h2 className="text-xs font-semibold tracking-wide text-subtle uppercase">{n.tags}</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/notes?tag=${encodeURIComponent(tag)}`}
                    className={clsx(
                      "rounded-sm px-1.5 py-0.5 text-xs",
                      filter.tag === tag
                        ? "bg-accent-soft text-accent-soft-fg"
                        : "bg-surface-2 text-muted hover:text-fg",
                    )}
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </aside>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.01em]">{n.title}</h1>
            <p className="mt-1 text-sm text-muted">{n.lead}</p>
          </div>
          <NewNoteButton folderId={filter.folder && filter.folder !== "none" ? filter.folder : undefined} />
        </div>

        {notes.length === 0 ? (
          <EmptyState className="mt-8" icon={<NotebookPen />} title={filtered ? n.emptyFiltered : n.empty} />
        ) : filtered ? (
          <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
            {notes.map((note) => (
              <NoteItem key={note.id} note={note} untitled={n.untitled} dateFormat={dateFormat} />
            ))}
          </ul>
        ) : (
          <div className="mt-6 space-y-8">
            {[...groups.entries()].map(([slug, dir]) => (
              <section key={slug} aria-labelledby={`dir-${slug}`}>
                <h2 id={`dir-${slug}`} className="text-sm font-semibold text-subtle">
                  {dir.title}
                </h2>
                {[...dir.lessons.entries()].map(([lessonId, lesson]) => (
                  <div key={lessonId} className="mt-3">
                    <Link
                      href={`/notes?lesson=${lessonId}`}
                      className="text-sm font-medium hover:text-accent"
                    >
                      {lesson.title}
                    </Link>
                    <ul className="mt-1 divide-y divide-border rounded-lg border border-border">
                      {lesson.notes.map((note) => (
                        <NoteItem key={note.id} note={note} untitled={n.untitled} dateFormat={dateFormat} />
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
            ))}
            {unlinked.length ? (
              <section aria-labelledby="unlinked-title">
                <h2 id="unlinked-title" className="text-sm font-semibold text-subtle">
                  {n.unlinked}
                </h2>
                <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                  {unlinked.map((note) => (
                    <NoteItem key={note.id} note={note} untitled={n.untitled} dateFormat={dateFormat} />
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        )}
      </section>
    </main>
  );
}
