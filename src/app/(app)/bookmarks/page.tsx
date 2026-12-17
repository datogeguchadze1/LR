import { Bookmark, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/ui/feedback";
import { pick } from "@/features/learn/queries";
import { requireUserPage } from "@/lib/auth/guards";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { RemoveBookmarkButton } from "./remove-button";

export const metadata: Metadata = { title: "Bookmarks" };

export default async function BookmarksPage() {
  const [, locale] = await Promise.all([requireUserPage(), getLocale()]);
  const t = await getDictionary(locale);
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookmarks")
    .select(
      "id, target_type, url, title, created_at, lessons(slug, lesson_translations(locale, title), topics(modules(directions(slug, direction_translations(locale, title)))))",
    )
    .order("created_at", { ascending: false });
  const rows = data ?? [];
  const b = t.bookmarks;

  const sections = [
    { key: "lesson", title: b.lessons, items: rows.filter((r) => r.target_type === "lesson") },
    { key: "doc", title: b.docs, items: rows.filter((r) => r.target_type === "doc") },
    { key: "resource", title: b.resources, items: rows.filter((r) => r.target_type === "resource") },
  ].filter((s) => s.items.length);

  return (
    <main id="main" className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-[-0.01em]">{b.title}</h1>
      <p className="mt-1 text-muted">{b.lead}</p>
      {sections.length === 0 ? (
        <EmptyState className="mt-8" icon={<Bookmark />} title={b.empty} />
      ) : (
        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.key} aria-labelledby={`bm-${section.key}`}>
              <h2 id={`bm-${section.key}`} className="text-sm font-semibold text-subtle">
                {section.title}
              </h2>
              <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                {section.items.map((item) => {
                  const lesson = item.lessons;
                  const direction = lesson?.topics?.modules?.directions;
                  const href =
                    lesson && direction ? `/learn/${direction.slug}/${lesson.slug}` : (item.url ?? "#");
                  const title = lesson
                    ? (pick(lesson.lesson_translations, locale)?.title ?? item.title)
                    : item.title;
                  const external = href.startsWith("https://");
                  return (
                    <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="min-w-0 flex-1">
                        {external ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="inline-flex items-center gap-1.5 font-medium hover:text-accent"
                          >
                            {title}
                            <ExternalLink className="size-3.5 text-subtle" aria-hidden />
                          </a>
                        ) : (
                          <Link href={href} className="font-medium hover:text-accent">
                            {title}
                          </Link>
                        )}
                        <p className="truncate text-xs text-subtle">
                          {direction
                            ? (pick(direction.direction_translations, locale)?.title ?? "")
                            : item.url}
                        </p>
                      </div>
                      <RemoveBookmarkButton id={item.id} label={`${b.remove}: ${title}`} />
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
