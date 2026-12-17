"use client";

import { clsx } from "clsx";
import {
  AlertTriangle,
  Eraser,
  ExternalLink,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { SimpleEditor } from "@/components/editor/simple-editor";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert } from "@/components/ui/feedback";
import { Field, Input } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { buildPreviewDocument } from "./browser-preview";
import { FileExplorer } from "./file-explorer";
import { dirname, normalizePath, type WorkspaceFiles } from "./files";
import type { TerminalHandle } from "./terminal";
import {
  detectNodeSupport,
  getWebContainer,
  startShell,
  teardownWebContainer,
  toFileSystemTree,
  type NodeSupport,
} from "./webcontainer";

const CodeEditor = dynamic(() => import("@/components/editor/code-editor").then((m) => m.CodeEditor), {
  ssr: false,
  loading: () => <div className="h-full animate-pulse bg-code" />,
});
const Terminal = dynamic(() => import("./terminal").then((m) => m.Terminal), { ssr: false });

type ConsoleLine = { level: string; text: string };
export type SaveHandler = (
  files: WorkspaceFiles,
  folders: string[],
) => Promise<{ ok: boolean; error?: string }>;

function subscribeWidth(cb: () => void) {
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function useIsDesktop() {
  return useSyncExternalStore(
    subscribeWidth,
    () => window.matchMedia("(min-width: 768px)").matches,
    () => true,
  );
}

export function Workspace({
  mode,
  initialFiles,
  initialFolders = [],
  onSave,
  toolbarStart,
  toolbarEnd,
  renderActions,
}: {
  mode: "browser" | "node";
  initialFiles: WorkspaceFiles;
  initialFolders?: string[];
  /** Absent for temporary workspaces. */
  onSave?: SaveHandler;
  toolbarStart?: ReactNode;
  toolbarEnd?: ReactNode;
  /** Extra toolbar actions that need the current workspace state (export, save as). */
  renderActions?: (state: { files: WorkspaceFiles; folders: string[]; active: string | null }) => ReactNode;
}) {
  const { t } = useI18n();
  const w = t.workspace;
  const isDesktop = useIsDesktop();

  const [files, setFiles] = useState<WorkspaceFiles>(initialFiles);
  const [folders, setFolders] = useState<string[]>(initialFolders);
  const [saved, setSaved] = useState<{ files: WorkspaceFiles; folders: string[] }>({
    files: initialFiles,
    folders: initialFolders,
  });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "error">("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const paths = useMemo(() => Object.keys(files).sort(), [files]);
  const defaultFile =
    paths.find((p) => /(^|\/)(index\.html|index\.js|script\.js)$/.test(p)) ?? paths[0] ?? null;
  const [active, setActive] = useState<string | null>(defaultFile);
  const [tabs, setTabs] = useState<string[]>(defaultFile ? [defaultFile] : []);

  const [dialog, setDialog] = useState<
    | { kind: "create"; type: "file" | "folder"; parent: string }
    | { kind: "rename"; path: string; type: "file" | "folder" }
    | { kind: "delete"; path: string; type: "file" | "folder" }
    | { kind: "discard" }
    | null
  >(null);
  const [nameValue, setNameValue] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);

  const dirtyFiles = useMemo(() => {
    const set = new Set<string>();
    for (const p of paths) if (saved.files[p] !== files[p]) set.add(p);
    return set;
  }, [files, paths, saved.files]);
  const dirty =
    dirtyFiles.size > 0 ||
    Object.keys(saved.files).some((p) => !(p in files)) ||
    saved.folders.join("|") !== folders.join("|");

  // ---- Saving -------------------------------------------------------------
  const save = useCallback(async () => {
    if (!onSave || saveState === "saving") return;
    setSaveState("saving");
    setSaveError(null);
    const snapshot = { files, folders };
    const result = await onSave(snapshot.files, snapshot.folders);
    if (result.ok) {
      setSaved(snapshot);
      setSaveState("idle");
    } else {
      setSaveState("error");
      setSaveError(result.error ?? w.saveFailed);
    }
  }, [files, folders, onSave, saveState, w.saveFailed]);

  useEffect(() => {
    if (!onSave || !dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onSave]);

  // Warn before in-app navigation away from unsaved work (links are full page loads here).
  useEffect(() => {
    if (!onSave || !dirty) return;
    const onClick = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (!window.confirm(w.leaveWarning)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [dirty, onSave, w.leaveWarning]);

  // ---- Browser runtime ----------------------------------------------------
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewDoc, setPreviewDoc] = useState(() =>
    mode === "browser" ? buildPreviewDocument(initialFiles) : "",
  );
  const [consoleLines, setConsoleLines] = useState<ConsoleLine[]>([]);
  const runBrowser = useCallback(() => {
    setConsoleLines([]);
    setPreviewDoc(buildPreviewDocument(files));
  }, [files]);

  useEffect(() => {
    if (mode !== "browser") return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const data = e.data as { source?: string; level?: string; text?: string };
      if (data?.source !== "codecraft-preview" || typeof data.text !== "string") return;
      setConsoleLines((lines) => [...lines.slice(-499), { level: data.level ?? "log", text: data.text! }]);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [mode]);

  // ---- Node runtime -------------------------------------------------------
  const [support, setSupport] = useState<NodeSupport | null>(null);
  const [nodeStatus, setNodeStatus] = useState<"idle" | "booting" | "ready" | "error">("idle");
  const [nodeError, setNodeError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const terminal = useRef<TerminalHandle | null>(null);
  const shell = useRef<{
    write: (d: string) => void;
    process: { resize: (s: { cols: number; rows: number }) => void };
  } | null>(null);
  const filesRef = useRef(files);
  const foldersRef = useRef(folders);
  useEffect(() => {
    filesRef.current = files;
    foldersRef.current = folders;
  }, [files, folders]);

  const bootNode = useCallback(async () => {
    if (!terminal.current) return;
    setNodeStatus("booting");
    try {
      const container = await getWebContainer();
      await container.mount(toFileSystemTree(filesRef.current, foldersRef.current));
      container.on("server-ready", (_port, url) => setPreviewUrl(url));
      container.on("error", (err) => setNodeError(err.message));
      shell.current = await startShell(container, terminal.current.size(), (data) =>
        terminal.current?.write(data),
      );
      setNodeStatus("ready");
    } catch (error) {
      setNodeStatus("error");
      setNodeError(error instanceof Error ? error.message : String(error));
    }
  }, []);

  useEffect(() => {
    if (mode !== "node") return;
    // Capability detection runs on the client only; render a neutral state until then.
    const detected = detectNodeSupport();
    queueMicrotask(() => setSupport(detected));
    return () => {
      shell.current = null;
      void teardownWebContainer();
    };
  }, [mode]);

  // Mirror edits into the container file system (debounced) so watchers pick them up.
  const syncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (mode !== "node" || nodeStatus !== "ready") return;
    clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      const container = await getWebContainer();
      for (const [path, content] of Object.entries(files)) {
        if (dirname(path)) await container.fs.mkdir(dirname(path), { recursive: true });
        await container.fs.writeFile(path, content);
      }
    }, 500);
    return () => clearTimeout(syncTimer.current);
  }, [files, mode, nodeStatus]);

  const runNode = () => {
    const hasStart = /"start"\s*:/.test(files["package.json"] ?? "");
    shell.current?.write(
      hasStart ? "npm start\n" : `node ${active?.endsWith(".js") ? active : "index.js"}\n`,
    );
  };

  // ---- File operations ----------------------------------------------------
  const open = (path: string) => {
    setActive(path);
    setTabs((t2) => (t2.includes(path) ? t2 : [...t2, path]));
  };
  const closeTab = (path: string) => {
    setTabs((current) => {
      const next = current.filter((p) => p !== path);
      if (active === path) setActive(next[next.length - 1] ?? null);
      return next;
    });
  };

  const withContainer = async (fn: (c: Awaited<ReturnType<typeof getWebContainer>>) => Promise<unknown>) => {
    if (mode === "node" && nodeStatus === "ready") {
      try {
        await fn(await getWebContainer());
      } catch {
        // The editor state stays authoritative; the next sync rewrites files.
      }
    }
  };

  const submitName = () => {
    if (!dialog || (dialog.kind !== "create" && dialog.kind !== "rename")) return;
    const base = dialog.kind === "create" ? dialog.parent : dirname(dialog.path);
    const target = normalizePath(base ? `${base}/${nameValue}` : nameValue);
    if (!target) return setNameError(w.invalidName);
    if (files[target] !== undefined || folders.includes(target)) return setNameError(w.exists);

    if (dialog.kind === "create") {
      if (dialog.type === "file") {
        setFiles((f) => ({ ...f, [target]: "" }));
        open(target);
        void withContainer(async (c) => {
          if (dirname(target)) await c.fs.mkdir(dirname(target), { recursive: true });
          await c.fs.writeFile(target, "");
        });
      } else {
        setFolders((f) => [...f, target].sort());
        void withContainer((c) => c.fs.mkdir(target, { recursive: true }));
      }
    } else if (dialog.type === "file") {
      setFiles((f) => {
        const { [dialog.path]: content, ...rest } = f;
        return { ...rest, [target]: content ?? "" };
      });
      setTabs((tb) => tb.map((p) => (p === dialog.path ? target : p)));
      if (active === dialog.path) setActive(target);
      void withContainer((c) => c.fs.rename(dialog.path, target));
    } else {
      const prefix = `${dialog.path}/`;
      setFiles((f) =>
        Object.fromEntries(
          Object.entries(f).map(([p, c]) => [
            p.startsWith(prefix) ? target + p.slice(dialog.path.length) : p,
            c,
          ]),
        ),
      );
      setFolders((f) =>
        f.map((p) => (p === dialog.path || p.startsWith(prefix) ? target + p.slice(dialog.path.length) : p)),
      );
      setTabs((tb) => tb.map((p) => (p.startsWith(prefix) ? target + p.slice(dialog.path.length) : p)));
      if (active?.startsWith(prefix)) setActive(target + active.slice(dialog.path.length));
      void withContainer((c) => c.fs.rename(dialog.path, target));
    }
    setDialog(null);
  };

  const confirmDelete = () => {
    if (!dialog || dialog.kind !== "delete") return;
    const { path, type } = dialog;
    if (type === "file") {
      setFiles((f) => {
        const { [path]: _removed, ...rest } = f;
        void _removed;
        return rest;
      });
      closeTab(path);
    } else {
      const prefix = `${path}/`;
      setFiles((f) => Object.fromEntries(Object.entries(f).filter(([p]) => !p.startsWith(prefix))));
      setFolders((f) => f.filter((p) => p !== path && !p.startsWith(prefix)));
      setTabs((tb) => tb.filter((p) => !p.startsWith(prefix)));
      if (active?.startsWith(prefix)) setActive(null);
    }
    void withContainer((c) => c.fs.rm(path, { recursive: true, force: true }));
    setDialog(null);
  };

  const discard = () => {
    setFiles(saved.files);
    setFolders(saved.folders);
    setTabs((tb) => tb.filter((p) => p in saved.files));
    if (active && !(active in saved.files)) setActive(Object.keys(saved.files)[0] ?? null);
    setDialog(null);
  };

  const formatApi = useRef<{ format: () => void } | null>(null);
  const run = mode === "browser" ? runBrowser : runNode;
  const nodeEnvironment = mode === "node" ? "node" : "browser";

  // ---- Status / toolbar -----------------------------------------------------
  const status = onSave ? (
    <span
      aria-live="polite"
      className={clsx(
        "text-xs",
        saveState === "error" ? "text-danger" : dirty ? "text-warning" : "text-subtle",
      )}
    >
      {saveState === "saving" ? w.saving : saveState === "error" ? w.saveFailed : dirty ? w.unsaved : w.saved}
    </span>
  ) : (
    <span className="rounded-sm bg-warning-soft px-1.5 py-0.5 text-xs font-medium text-warning">
      {w.temporary}
    </span>
  );

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2">
      {toolbarStart}
      {status}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {toolbarEnd}
        {renderActions?.({ files, folders, active })}
        {mode === "node" && support?.supported === false ? null : (
          <Button
            size="sm"
            onClick={run}
            icon={<Play className="size-3.5" aria-hidden />}
            disabled={mode === "node" && nodeStatus !== "ready"}
          >
            {w.run}
          </Button>
        )}
        {isDesktop ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => formatApi.current?.format()}
            icon={<Sparkles className="size-3.5" aria-hidden />}
          >
            {w.format}
          </Button>
        ) : null}
        {onSave ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              disabled={!dirty}
              onClick={() => setDialog({ kind: "discard" })}
              icon={<RotateCcw className="size-3.5" aria-hidden />}
            >
              {w.discard}
            </Button>
            <Button
              size="sm"
              variant={dirty ? "primary" : "secondary"}
              onClick={save}
              loading={saveState === "saving"}
              icon={<Save className="size-3.5" aria-hidden />}
              title="Ctrl+S"
            >
              {w.save}
            </Button>
          </>
        ) : null}
      </div>
    </div>
  );

  const nodeUnsupported =
    mode === "node" && support && !support.supported ? (
      <div className="m-4">
        <Alert tone="warning" title={w.nodeUnsupportedTitle}>
          <p>
            {support.reason === "mobile"
              ? w.nodeMobile
              : support.reason === "isolation"
                ? w.nodeIsolationMissing
                : w.nodeUnsupportedBody}
          </p>
        </Alert>
      </div>
    ) : null;

  const consolePanel = (
    <div className="flex h-full flex-col">
      <div className="flex h-8 items-center justify-between border-b border-border px-3">
        <span className="text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
          {w.console}
        </span>
        <button
          type="button"
          onClick={() => setConsoleLines([])}
          className="inline-flex size-6 items-center justify-center rounded-sm text-subtle hover:bg-surface-2 hover:text-fg"
          aria-label={w.clearConsole}
          title={w.clearConsole}
        >
          <Eraser className="size-3.5" aria-hidden />
        </button>
      </div>
      <pre
        role="log"
        aria-label={w.console}
        className="flex-1 overflow-auto bg-code px-3 py-2 font-mono text-xs leading-relaxed whitespace-pre-wrap"
      >
        {consoleLines.map((line, i) => (
          <div
            key={i}
            className={clsx(line.level === "error" && "text-danger", line.level === "warn" && "text-warning")}
          >
            {line.text}
          </div>
        ))}
      </pre>
    </div>
  );

  const previewPanel =
    mode === "browser" ? (
      <div className="flex h-full flex-col">
        <div className="flex h-8 items-center justify-between border-b border-border px-3">
          <span className="text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
            {w.preview}
          </span>
          <button
            type="button"
            onClick={runBrowser}
            className="inline-flex size-6 items-center justify-center rounded-sm text-subtle hover:bg-surface-2 hover:text-fg"
            aria-label={w.reloadPreview}
            title={w.reloadPreview}
          >
            <RefreshCw className="size-3.5" aria-hidden />
          </button>
        </div>
        <iframe
          ref={iframeRef}
          title={w.preview}
          sandbox="allow-scripts allow-modals allow-forms"
          srcDoc={previewDoc}
          className="flex-1 bg-white"
        />
      </div>
    ) : (
      <div className="flex h-full flex-col">
        <div className="flex h-8 items-center justify-between border-b border-border px-3">
          <span className="text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
            {w.preview}
          </span>
          {previewUrl ? (
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex size-6 items-center justify-center rounded-sm text-subtle hover:bg-surface-2 hover:text-fg"
              aria-label={w.openPreview}
              title={w.openPreview}
            >
              <ExternalLink className="size-3.5" aria-hidden />
            </a>
          ) : null}
        </div>
        {previewUrl ? (
          <iframe
            title={w.preview}
            src={previewUrl}
            className="flex-1 bg-white"
            allow="cross-origin-isolated"
          />
        ) : (
          <p className="p-4 text-sm text-muted">{w.previewWaiting}</p>
        )}
      </div>
    );

  const terminalPanel = (
    <div className="flex h-full flex-col">
      <div className="flex h-8 items-center gap-2 border-b border-border px-3">
        <span className="text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
          {w.terminal}
        </span>
        {nodeStatus === "booting" ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-subtle">
            <Spinner className="size-3" />
            {w.booting}
          </span>
        ) : nodeStatus === "ready" ? (
          <span className="text-xs text-success">{w.ready}</span>
        ) : null}
        <span className="ml-auto hidden text-xs text-subtle lg:inline">{w.nodeLimits}</span>
      </div>
      {nodeError ? (
        <p className="flex items-center gap-2 bg-danger-soft px-3 py-1.5 text-xs text-danger">
          <AlertTriangle className="size-3.5" aria-hidden />
          {format(w.nodeBootFailed, { message: nodeError })}
        </p>
      ) : null}
      <div className="min-h-0 flex-1">
        <Terminal
          label={w.terminal}
          onReady={(handle) => {
            terminal.current = handle;
            if (nodeStatus === "idle") void bootNode();
          }}
          onInput={(data) => shell.current?.write(data)}
          onResize={(size) => shell.current?.process.resize(size)}
        />
      </div>
    </div>
  );

  // ---- Layout ------------------------------------------------------------------
  const editor = active ? (
    isDesktop ? (
      <CodeEditor
        path={active}
        value={files[active] ?? ""}
        onChange={(value) => setFiles((f) => ({ ...f, [active]: value }))}
        onSave={onSave ? save : undefined}
        onRun={run}
        environment={nodeEnvironment}
        files={paths.map((p) => ({ path: p, content: files[p] }))}
        label={`${t.exercise.editorLabel}: ${active}`}
        onReady={(api) => (formatApi.current = api)}
      />
    ) : (
      <div className="h-full overflow-auto p-2">
        <SimpleEditor
          value={files[active] ?? ""}
          onChange={(value) => setFiles((f) => ({ ...f, [active]: value }))}
          onRun={run}
          label={`${t.exercise.editorLabel}: ${active}`}
          minRows={16}
        />
      </div>
    )
  ) : (
    <p className="p-4 text-sm text-muted">{w.noFileOpen}</p>
  );

  const nameDialogOpen = dialog?.kind === "create" || dialog?.kind === "rename";

  return (
    <div
      className="flex h-full min-h-0 flex-col"
      onKeyDown={(e) => {
        // Ctrl+S anywhere in the workspace (Monaco also handles it inside the editor).
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
          e.preventDefault();
          void save();
        }
      }}
    >
      {toolbar}
      {saveError ? (
        <Alert tone="danger" className="m-2">
          {saveError}
        </Alert>
      ) : null}

      {isDesktop ? (
        <div className="grid min-h-0 flex-1 grid-cols-[13rem_minmax(0,1fr)_minmax(0,38%)] grid-rows-[minmax(0,1fr)_13rem]">
          <aside className="row-span-2 border-r border-border bg-bg">
            <FileExplorer
              paths={paths}
              folders={folders}
              active={active}
              dirty={dirtyFiles}
              actions={{
                onOpen: open,
                onCreate: (type, parent) => {
                  setNameValue("");
                  setNameError(null);
                  setDialog({ kind: "create", type, parent });
                },
                onRename: (path, type) => {
                  setNameValue(path.slice(path.lastIndexOf("/") + 1));
                  setNameError(null);
                  setDialog({ kind: "rename", path, type });
                },
                onDelete: (path, type) => setDialog({ kind: "delete", path, type }),
              }}
            />
          </aside>
          <section className="flex min-h-0 min-w-0 flex-col" aria-label={t.exercise.editorLabel}>
            <div
              role="tablist"
              className="flex h-9 shrink-0 scrollbar-thin overflow-x-auto border-b border-border bg-surface"
            >
              {tabs.map((tab) => (
                <div
                  key={tab}
                  className={clsx(
                    "flex shrink-0 items-center gap-1 border-r border-border pr-1 text-xs",
                    tab === active ? "bg-bg text-fg" : "text-muted hover:text-fg",
                  )}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === active}
                    onClick={() => setActive(tab)}
                    className="flex h-full items-center gap-1.5 pl-3 font-mono"
                  >
                    {tab}
                    {dirtyFiles.has(tab) ? (
                      <span className="size-1.5 rounded-full bg-accent" aria-label={w.unsaved} />
                    ) : null}
                  </button>
                  <button
                    type="button"
                    onClick={() => closeTab(tab)}
                    className="rounded-sm p-0.5 text-subtle hover:bg-surface-2 hover:text-fg"
                    aria-label={`${t.common.close} ${tab}`}
                  >
                    <X className="size-3" aria-hidden />
                  </button>
                </div>
              ))}
            </div>
            <div className="min-h-0 flex-1">{editor}</div>
          </section>
          <section className="border-l border-border bg-bg" aria-label={w.preview}>
            {nodeUnsupported ?? previewPanel}
          </section>
          <section
            className="col-span-2 border-t border-border"
            aria-label={mode === "node" ? w.terminal : w.console}
          >
            {mode === "node" ? (support?.supported ? terminalPanel : null) : consolePanel}
          </section>
        </div>
      ) : (
        <div className="flex-1 space-y-3 overflow-auto p-3">
          <p className="text-xs text-subtle">{w.mobileEditor}</p>
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted">{w.file}</span>
            <select
              value={active ?? ""}
              onChange={(e) => open(e.target.value)}
              className="h-9 flex-1 rounded-md border border-border bg-bg px-2 font-mono text-sm"
            >
              {paths.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <div className="min-h-[18rem]">{editor}</div>
          {mode === "browser" ? (
            <>
              <div className="h-72 overflow-hidden rounded-md border border-border">{previewPanel}</div>
              <div className="h-48 overflow-hidden rounded-md border border-border">{consolePanel}</div>
            </>
          ) : (
            nodeUnsupported
          )}
        </div>
      )}

      <Dialog
        open={nameDialogOpen}
        onClose={() => setDialog(null)}
        title={
          dialog?.kind === "rename"
            ? w.rename
            : dialog?.kind === "create" && dialog.type === "folder"
              ? w.newFolder
              : w.newFile
        }
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button onClick={submitName}>{dialog?.kind === "rename" ? w.rename : t.common.create}</Button>
          </>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitName();
          }}
        >
          <Field label={w.namePrompt} error={nameError}>
            {(p) => (
              <Input
                {...p}
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                autoFocus
                spellCheck={false}
                className="font-mono"
              />
            )}
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={dialog?.kind === "delete"}
        onClose={() => setDialog(null)}
        title={w.delete}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              {w.delete}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          {dialog?.kind === "delete" ? format(w.deleteConfirm, { name: dialog.path }) : null}
        </p>
      </Dialog>

      <Dialog
        open={dialog?.kind === "discard"}
        onClose={() => setDialog(null)}
        title={w.discard}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={discard}>
              {w.discard}
            </Button>
          </>
        }
      >
        <p className="text-sm">{w.discardConfirm}</p>
      </Dialog>
    </div>
  );
}
