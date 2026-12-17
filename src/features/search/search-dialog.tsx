"use client";

import { clsx } from "clsx";
import { BookOpenText, FlaskConical, FolderGit2, History, NotebookPen, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import { Kbd } from "@/components/ui/feedback";
import { Spinner } from "@/components/ui/spinner";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { search, searchFilters, type SearchHit, type SearchKind } from "./actions";

const KINDS: { kind: SearchKind; Icon: typeof BookOpenText }[] = [
  { kind: "lesson", Icon: BookOpenText },
  { kind: "exercise", Icon: FlaskConical },
  { kind: "note", Icon: NotebookPen },
  { kind: "project", Icon: FolderGit2 },
];
const RECENT_KEY = "cc-recent-searches";

function Highlight({ text }: { text: string }) {
  // ts_headline marks matches with << >>; render them as <mark> without HTML parsing.
  const parts = text.split(/(<<[^>]*>>)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("<<") && part.endsWith(">>") ? (
          <mark key={i} className="rounded-sm bg-accent-soft px-0.5 text-accent-soft-fg">
            {part.slice(2, -2)}
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function readRecent(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v) => typeof v === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function SearchDialog() {
  const { t } = useI18n();
  const s = t.search;
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [kinds, setKinds] = useState<SearchKind[]>(["lesson", "exercise", "note", "project"]);
  const [direction, setDirection] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("");
  const [directions, setDirections] = useState<{ id: string; title: string }[]>([]);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [searched, setSearched] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
  const [pending, start] = useTransition();

  // Ctrl+K / Cmd+K opens search anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setRecent(readRecent());
      inputRef.current?.select();
      if (!directions.length) void searchFilters().then(setDirections);
    }
    if (!open && dialog.open) dialog.close();
  }, [open, directions.length]);

  // Debounced search as you type.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      start(async () => {
        const hits = await search({
          query: q,
          kinds,
          direction: direction || null,
          difficulty: (difficulty || null) as "beginner" | null,
        });
        setResults(hits);
        setSearched(q);
        setActive(0);
      });
    }, 220);
    return () => clearTimeout(timer);
  }, [query, kinds, direction, difficulty]);

  const visible = query.trim().length >= 2 ? results : [];

  const go = (hit: SearchHit) => {
    const q = query.trim();
    const next = [q, ...readRecent().filter((r) => r !== q)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setOpen(false);
    // Workspace routes need a full document load (cross-origin isolation).
    if (hit.url.startsWith("/projects/")) window.location.assign(hit.url);
    else router.push(hit.url);
  };

  const grouped = KINDS.map(({ kind, Icon }) => ({
    kind,
    Icon,
    hits: visible.filter((h) => h.kind === kind),
  })).filter((g) => g.hits.length);
  const flat = grouped.flatMap((g) => g.hits);

  let index = -1;
  const select = "h-8 rounded-md border border-border bg-bg px-2 text-xs text-fg";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-surface px-2.5 text-sm text-subtle hover:bg-surface-2 hover:text-fg"
        aria-label={s.open}
        aria-keyshortcuts="Control+K"
      >
        <Search className="size-4" aria-hidden />
        <span className="hidden lg:inline">{s.open}</span>
        <span className="hidden lg:inline">
          <Kbd>Ctrl K</Kbd>
        </span>
      </button>
      <dialog
        ref={dialogRef}
        onClose={() => setOpen(false)}
        onClick={(e) => e.target === dialogRef.current && setOpen(false)}
        aria-label={s.label}
        className="m-auto mt-[10vh] w-[min(42rem,calc(100vw-1.5rem))] rounded-lg border border-border bg-bg p-0 text-fg shadow-pop backdrop:bg-black/50"
      >
        {open ? (
          <div className="flex max-h-[75vh] flex-col">
            <div className="flex items-center gap-2 border-b border-border px-3">
              {pending ? (
                <Spinner className="size-4 text-subtle" />
              ) : (
                <Search className="size-4 text-subtle" aria-hidden />
              )}
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={s.placeholder}
                role="combobox"
                aria-expanded={flat.length > 0}
                aria-controls={listId}
                aria-activedescendant={flat[active] ? `${listId}-${active}` : undefined}
                aria-autocomplete="list"
                className="h-12 flex-1 bg-transparent text-[0.9375rem] outline-none placeholder:text-subtle"
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(a + 1, flat.length - 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(a - 1, 0));
                  } else if (e.key === "Enter" && flat[active]) {
                    e.preventDefault();
                    go(flat[active]);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-subtle hover:bg-surface-2 hover:text-fg"
                aria-label={t.common.close}
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
              {KINDS.map(({ kind, Icon }) => {
                const on = kinds.includes(kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setKinds((k) => (on ? (k.length > 1 ? k.filter((x) => x !== kind) : k) : [...k, kind]))
                    }
                    className={clsx(
                      "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium",
                      on
                        ? "border-accent/40 bg-accent-soft text-accent-soft-fg"
                        : "border-border text-muted hover:text-fg",
                    )}
                  >
                    <Icon className="size-3.5" aria-hidden />
                    {s.kinds[kind]}
                  </button>
                );
              })}
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value)}
                className={select}
                aria-label={s.allDirections}
              >
                <option value="">{s.allDirections}</option>
                {directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className={select}
                aria-label={s.anyDifficulty}
              >
                <option value="">{s.anyDifficulty}</option>
                {(["beginner", "intermediate", "advanced", "expert"] as const).map((d) => (
                  <option key={d} value={d}>
                    {t.learn.difficulty[d]}
                  </option>
                ))}
              </select>
            </div>
            <div id={listId} role="listbox" aria-label={s.label} className="flex-1 overflow-y-auto p-2">
              {query.trim().length < 2 ? (
                recent.length ? (
                  <div>
                    <div className="flex items-center justify-between px-2 py-1">
                      <p className="text-xs font-semibold text-subtle">{s.recent}</p>
                      <button
                        type="button"
                        className="text-xs text-subtle hover:text-fg"
                        onClick={() => {
                          localStorage.removeItem(RECENT_KEY);
                          setRecent([]);
                        }}
                      >
                        {s.clearRecent}
                      </button>
                    </div>
                    {recent.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setQuery(r)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-muted hover:bg-surface-2 hover:text-fg"
                      >
                        <History className="size-3.5" aria-hidden />
                        {r}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="px-2 py-6 text-center text-sm text-subtle">{s.hint}</p>
                )
              ) : flat.length === 0 && !pending && searched === query.trim() ? (
                <p className="px-2 py-6 text-center text-sm text-subtle">
                  {format(s.noResults, { query: searched })}
                </p>
              ) : (
                grouped.map((group) => (
                  <div key={group.kind} role="group" aria-label={s.kinds[group.kind]} className="mb-2">
                    <p className="px-2 py-1 text-xs font-semibold text-subtle">{s.kinds[group.kind]}</p>
                    {group.hits.map((hit): ReactNode => {
                      index += 1;
                      const i = index;
                      return (
                        <div
                          key={`${hit.kind}-${hit.id}`}
                          id={`${listId}-${i}`}
                          role="option"
                          aria-selected={i === active}
                          onMouseEnter={() => setActive(i)}
                          onClick={() => go(hit)}
                          className={clsx(
                            "flex cursor-pointer gap-3 rounded-md px-2 py-2",
                            i === active ? "bg-surface-2" : "hover:bg-surface",
                          )}
                        >
                          <group.Icon className="mt-0.5 size-4 shrink-0 text-subtle" aria-hidden />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">{hit.title}</span>
                            {hit.snippet ? (
                              <span className="line-clamp-2 block text-xs text-muted">
                                <Highlight text={hit.snippet} />
                              </span>
                            ) : null}
                          </span>
                          {hit.difficulty ? (
                            <span className="ml-auto shrink-0 text-xs text-subtle">
                              {t.learn.difficulty[hit.difficulty as keyof typeof t.learn.difficulty]}
                            </span>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-4 border-t border-border px-3 py-2 text-xs text-subtle">
              <span>
                <Kbd>Up</Kbd> <Kbd>Down</Kbd> {s.navigate}
              </span>
              <span>
                <Kbd>Enter</Kbd> {s.select}
              </span>
              <span>
                <Kbd>Esc</Kbd> {s.close}
              </span>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
