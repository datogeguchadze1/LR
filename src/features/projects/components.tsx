"use client";

import { Download, FileArchive, FolderGit2, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Alert, Badge, EmptyState, ProgressBar } from "@/components/ui/feedback";
import { Field, Input, Select } from "@/components/ui/field";
import { templates, type WorkspaceFiles } from "@/features/workspace/files";
import { Workspace } from "@/features/workspace/workspace";
import { format } from "@/lib/i18n/format";
import { useI18n } from "@/lib/i18n/client";
import { createProject, deleteProject, renameProject } from "./actions";
import { downloadBlob, loadProjectFiles, saveProject } from "./client";
import { MAX_PROJECT_BYTES, MAX_PROJECTS, MAX_ZIP_BYTES } from "./limits";
import { createProjectZip, readProjectZip, safeArchiveName } from "./zip";

export type ProjectRow = {
  id: string;
  name: string;
  kind: "browser" | "node";
  fileCount: number;
  totalBytes: number;
  updatedAt: string;
};

function useErrorText() {
  const { t } = useI18n();
  return (code?: string) =>
    code && code in t.projects.errors
      ? t.projects.errors[code as keyof typeof t.projects.errors]
      : t.projects.errors.generic;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Projects open with a full page load so the workspace is cross-origin isolated. */
function openProject(id: string) {
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- COOP/COEP need a document load
  window.location.assign(`/projects/${id}`);
}

export function ProjectList({ projects, locale }: { projects: ProjectRow[]; locale: string }) {
  const { t } = useI18n();
  const p = t.projects;
  const errorText = useErrorText();
  const [dialog, setDialog] = useState<
    | null
    | { kind: "create" }
    | { kind: "rename"; project: ProjectRow }
    | { kind: "delete"; project: ProjectRow }
  >(null);
  const [nameValue, setNameValue] = useState("");
  const [kind, setKind] = useState<"browser" | "node">("browser");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const dateFormat = new Intl.DateTimeFormat(locale === "ka" ? "ka-GE" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const atLimit = projects.length >= MAX_PROJECTS;

  const create = () =>
    start(async () => {
      setError(null);
      const result = await createProject({ name: nameValue, kind });
      if (!result.ok) return setError(errorText(result.error));
      const saved = await saveProject(result.data.id, templates[kind], []);
      if (!saved.ok) return setError(errorText(saved.error));
      openProject(result.data.id);
    });

  const importZip = (file: File) =>
    start(async () => {
      setError(null);
      setNotice(null);
      if (file.size > MAX_ZIP_BYTES) return setError(errorText("too-large"));
      const result = await readProjectZip(await file.arrayBuffer());
      if (!result.ok)
        return setError(`${errorText(result.error)}${result.detail ? ` (${result.detail})` : ""}`);
      const isNode =
        "package.json" in result.files || !Object.keys(result.files).some((f) => f.endsWith(".html"));
      const baseName = file.name.replace(/\.zip$/i, "").slice(0, 70) || "Imported project";
      let created = await createProject({ name: baseName, kind: isNode ? "node" : "browser" });
      if (!created.ok && created.error === "name-taken") {
        created = await createProject({
          name: `${baseName} (${new Date().toISOString().slice(0, 16).replace("T", " ")})`,
          kind: isNode ? "node" : "browser",
        });
      }
      if (!created.ok) return setError(errorText(created.error));
      const saved = await saveProject(created.data.id, result.files, result.folders);
      if (!saved.ok) return setError(errorText(saved.error));
      if (result.skipped.length) setNotice(format(p.importSkipped, { files: result.skipped.join(", ") }));
      openProject(created.data.id);
    });

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button
          icon={<Plus className="size-4" aria-hidden />}
          disabled={atLimit}
          onClick={() => {
            setNameValue("");
            setError(null);
            setDialog({ kind: "create" });
          }}
        >
          {p.newProject}
        </Button>
        <Button
          variant="secondary"
          icon={<Upload className="size-4" aria-hidden />}
          disabled={atLimit}
          loading={pending && !dialog}
          onClick={() => fileInput.current?.click()}
        >
          {p.importZip}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,application/zip"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) importZip(file);
          }}
        />
        <span className="text-sm text-subtle">
          {format(p.usage, { count: projects.length, max: MAX_PROJECTS })}
        </span>
      </div>
      {atLimit ? (
        <Alert tone="warning" className="mt-4">
          {p.errors.limit}
        </Alert>
      ) : null}
      {error && !dialog ? (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      ) : null}
      {notice ? (
        <Alert tone="info" className="mt-4">
          {notice}
        </Alert>
      ) : null}

      {projects.length === 0 ? (
        <EmptyState className="mt-8" icon={<FolderGit2 />} title={p.empty} description={p.emptyLead} />
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-lg border border-border">
          {projects.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <a href={`/projects/${project.id}`} className="group min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate font-medium group-hover:text-accent">{project.name}</span>
                  <Badge>{project.kind === "node" ? p.kindNode : t.workspace.browserMode}</Badge>
                </span>
                <span className="mt-0.5 block text-xs text-subtle">
                  {format(p.files, { count: project.fileCount })} · {formatBytes(project.totalBytes)} ·{" "}
                  {format(p.updated, { date: dateFormat.format(new Date(project.updatedAt)) })}
                </span>
              </a>
              <span className="flex gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Pencil className="size-3.5" aria-hidden />}
                  onClick={() => {
                    setNameValue(project.name);
                    setError(null);
                    setDialog({ kind: "rename", project });
                  }}
                >
                  {p.rename}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={<Trash2 className="size-3.5" aria-hidden />}
                  onClick={() => {
                    setError(null);
                    setDialog({ kind: "delete", project });
                  }}
                >
                  <span className="sr-only sm:not-sr-only">{t.common.delete}</span>
                </Button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={dialog?.kind === "create" || dialog?.kind === "rename"}
        onClose={() => setDialog(null)}
        title={dialog?.kind === "rename" ? p.rename : p.newProject}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              loading={pending}
              onClick={() => {
                if (dialog?.kind === "create") create();
                else if (dialog?.kind === "rename") {
                  const id = dialog.project.id;
                  start(async () => {
                    const result = await renameProject(id, nameValue);
                    if (!result.ok) setError(errorText(result.error));
                    else setDialog(null);
                  });
                }
              }}
            >
              {dialog?.kind === "rename" ? p.rename : p.create}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label={p.name}>
            {(f) => (
              <Input
                {...f}
                value={nameValue}
                maxLength={80}
                onChange={(e) => setNameValue(e.target.value)}
                autoFocus
              />
            )}
          </Field>
          {dialog?.kind === "create" ? (
            <Field label={p.kind}>
              {(f) => (
                <Select {...f} value={kind} onChange={(e) => setKind(e.target.value as "browser" | "node")}>
                  <option value="browser">{p.kindBrowser}</option>
                  <option value="node">{p.kindNode}</option>
                </Select>
              )}
            </Field>
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={dialog?.kind === "delete"}
        onClose={() => setDialog(null)}
        title={p.delete}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialog(null)}>
              {t.common.cancel}
            </Button>
            <Button
              variant="danger"
              loading={pending}
              onClick={() => {
                if (dialog?.kind !== "delete") return;
                const id = dialog.project.id;
                start(async () => {
                  const result = await deleteProject(id);
                  if (!result.ok) setError(errorText(result.error));
                  else setDialog(null);
                });
              }}
            >
              {p.delete}
            </Button>
          </>
        }
      >
        {error ? (
          <Alert tone="danger" className="mb-3">
            {error}
          </Alert>
        ) : null}
        <p className="text-sm">
          {dialog?.kind === "delete" ? format(p.deleteConfirm, { name: dialog.project.name }) : null}
        </p>
      </Dialog>
    </div>
  );
}

export function ExportActions({
  name,
  files,
  folders,
  active,
}: {
  name: string;
  files: WorkspaceFiles;
  folders: string[];
  active: string | null;
}) {
  const { t } = useI18n();
  return (
    <>
      {active && files[active] !== undefined ? (
        <Button
          size="sm"
          variant="ghost"
          icon={<Download className="size-3.5" aria-hidden />}
          onClick={() =>
            downloadBlob(
              new Blob([files[active]], { type: "text/plain;charset=utf-8" }),
              active.split("/").pop() ?? "file.txt",
            )
          }
        >
          {t.projects.downloadFile}
        </Button>
      ) : null}
      <Button
        size="sm"
        variant="ghost"
        icon={<FileArchive className="size-3.5" aria-hidden />}
        onClick={async () => {
          const archive = safeArchiveName(name);
          downloadBlob(await createProjectZip(files, folders, archive), `${archive}.zip`);
        }}
      >
        {t.projects.exportZip}
      </Button>
    </>
  );
}

export function ProjectEditor({
  userId,
  project,
  paths,
  folders,
}: {
  userId: string;
  project: { id: string; name: string; kind: "browser" | "node"; totalBytes: number };
  paths: string[];
  folders: string[];
}) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [state, setState] = useState<
    { status: "loading" } | { status: "ready"; files: WorkspaceFiles } | { status: "error" }
  >({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    loadProjectFiles(userId, project.id, paths)
      .then((files) => !cancelled && setState({ status: "ready", files }))
      .catch(() => !cancelled && setState({ status: "error" }));
    return () => {
      cancelled = true;
    };
  }, [userId, project.id, paths]);

  if (state.status === "loading") {
    return (
      <p className="p-6 text-sm text-muted" role="status">
        {t.projects.loading}
      </p>
    );
  }
  if (state.status === "error") {
    return (
      <Alert tone="danger" className="m-6">
        {t.projects.loadFailed}
      </Alert>
    );
  }

  return (
    <Workspace
      mode={project.kind}
      initialFiles={state.files}
      initialFolders={folders}
      onSave={async (files, nextFolders) => {
        const result = await saveProject(project.id, files, nextFolders);
        return result.ok ? result : { ok: false, error: errorText(result.error) };
      }}
      toolbarStart={
        <span className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full load leaves the isolated workspace cleanly */}
          <a href="/projects" className="text-xs text-subtle hover:text-fg">
            {t.projects.backToProjects}
          </a>
          <span className="truncate text-sm font-semibold">{project.name}</span>
          <span className="hidden w-28 lg:block">
            <ProgressBar
              value={project.totalBytes}
              max={MAX_PROJECT_BYTES}
              label={format(t.projects.sizeLimit, { used: formatBytes(project.totalBytes) })}
            />
          </span>
        </span>
      }
      renderActions={({ files, folders: f, active }) => (
        <ExportActions name={project.name} files={files} folders={f} active={active} />
      )}
    />
  );
}

export function PlaygroundSaveAs({
  files,
  folders,
  mode,
}: {
  files: WorkspaceFiles;
  folders: string[];
  mode: "browser" | "node";
}) {
  const { t } = useI18n();
  const errorText = useErrorText();
  const [open, setOpen] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
        {t.projects.saveAsProject}
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t.projects.saveAsProject}
        closeLabel={t.common.close}
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button
              loading={pending}
              onClick={() =>
                start(async () => {
                  setError(null);
                  const created = await createProject({ name: nameValue, kind: mode });
                  if (!created.ok) return setError(errorText(created.error));
                  const saved = await saveProject(created.data.id, files, folders);
                  if (!saved.ok) return setError(errorText(saved.error));
                  openProject(created.data.id);
                })
              }
            >
              {t.projects.create}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <Field label={t.projects.name}>
            {(f) => (
              <Input
                {...f}
                value={nameValue}
                maxLength={80}
                onChange={(e) => setNameValue(e.target.value)}
                autoFocus
              />
            )}
          </Field>
        </div>
      </Dialog>
    </>
  );
}
