import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoteDetail } from "@/features/notes/components";
import { getNote, listFoldersAndTags } from "@/features/notes/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { getLocale } from "@/lib/i18n/server";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({ params }: PageProps<"/notes/[id]">) {
  const [{ id }, , locale] = await Promise.all([params, requireUserPage(), getLocale()]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  // RLS: only the owner can read the note; others get a 404.
  const [note, { folders }] = await Promise.all([getNote(id, locale), listFoldersAndTags()]);
  if (!note) notFound();
  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <NoteDetail note={note} folders={folders} locale={locale} />
    </main>
  );
}
