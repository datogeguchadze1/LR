"use client";

import { clsx } from "clsx";
import { ChevronRight, FilePlus2, FileText, Folder, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/client";
import { buildTree, type TreeNode } from "./files";

export type ExplorerActions = {
  onOpen: (path: string) => void;
  onCreate: (type: "file" | "folder", parent: string) => void;
  onRename: (path: string, type: "file" | "folder") => void;
  onDelete: (path: string, type: "file" | "folder") => void;
};

function Node({
  node,
  depth,
  active,
  dirty,
  actions,
}: {
  node: TreeNode;
  depth: number;
  active: string | null;
  dirty: Set<string>;
  actions: ExplorerActions;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(true);
  const isFile = node.type === "file";
  const rowClass = clsx(
    "group flex h-7 w-full items-center gap-1.5 rounded-sm pr-1 text-left text-[0.8125rem]",
    isFile && active === node.path
      ? "bg-accent-soft text-accent-soft-fg"
      : "text-muted hover:bg-surface-2 hover:text-fg",
  );
  const iconButton =
    "hidden size-5 items-center justify-center rounded-sm text-subtle hover:bg-surface-3 hover:text-fg group-hover:inline-flex group-focus-within:inline-flex";

  return (
    <li
      role="treeitem"
      aria-expanded={isFile ? undefined : open}
      aria-selected={isFile ? active === node.path : undefined}
    >
      <div className={rowClass} style={{ paddingLeft: depth * 12 + 6 }}>
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          onClick={() => (isFile ? actions.onOpen(node.path) : setOpen((o) => !o))}
        >
          {isFile ? (
            <FileText className="size-3.5 shrink-0" aria-hidden />
          ) : (
            <>
              <ChevronRight
                className={clsx("size-3 shrink-0 transition-transform", open && "rotate-90")}
                aria-hidden
              />
              <Folder className="size-3.5 shrink-0" aria-hidden />
            </>
          )}
          <span className="truncate">{node.name}</span>
          {isFile && dirty.has(node.path) ? (
            <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-label={t.workspace.unsaved} />
          ) : null}
        </button>
        {!isFile ? (
          <>
            <button
              type="button"
              className={iconButton}
              onClick={() => actions.onCreate("file", node.path)}
              aria-label={`${t.workspace.newFile}: ${node.name}`}
              title={t.workspace.newFile}
            >
              <FilePlus2 className="size-3" aria-hidden />
            </button>
            <button
              type="button"
              className={iconButton}
              onClick={() => actions.onCreate("folder", node.path)}
              aria-label={`${t.workspace.newFolder}: ${node.name}`}
              title={t.workspace.newFolder}
            >
              <FolderPlus className="size-3" aria-hidden />
            </button>
          </>
        ) : null}
        <button
          type="button"
          className={iconButton}
          onClick={() => actions.onRename(node.path, node.type)}
          aria-label={`${t.workspace.rename}: ${node.name}`}
          title={t.workspace.rename}
        >
          <Pencil className="size-3" aria-hidden />
        </button>
        <button
          type="button"
          className={iconButton}
          onClick={() => actions.onDelete(node.path, node.type)}
          aria-label={`${t.workspace.delete}: ${node.name}`}
          title={t.workspace.delete}
        >
          <Trash2 className="size-3" aria-hidden />
        </button>
      </div>
      {!isFile && open && node.children.length ? (
        <ul role="group">
          {node.children.map((child) => (
            <Node
              key={child.path}
              node={child}
              depth={depth + 1}
              active={active}
              dirty={dirty}
              actions={actions}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function FileExplorer({
  paths,
  folders,
  active,
  dirty,
  actions,
}: {
  paths: string[];
  folders: string[];
  active: string | null;
  dirty: Set<string>;
  actions: ExplorerActions;
}) {
  const { t } = useI18n();
  const tree = buildTree(paths, folders);
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 items-center justify-between border-b border-border px-2">
        <span className="text-[0.6875rem] font-semibold tracking-wide text-subtle uppercase">
          {t.workspace.explorer}
        </span>
        <span className="flex gap-0.5">
          <button
            type="button"
            onClick={() => actions.onCreate("file", "")}
            className="inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
            aria-label={t.workspace.newFile}
            title={t.workspace.newFile}
          >
            <FilePlus2 className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => actions.onCreate("folder", "")}
            className="inline-flex size-7 items-center justify-center rounded-md text-subtle hover:bg-surface-2 hover:text-fg"
            aria-label={t.workspace.newFolder}
            title={t.workspace.newFolder}
          >
            <FolderPlus className="size-3.5" aria-hidden />
          </button>
        </span>
      </div>
      <ul
        role="tree"
        aria-label={t.workspace.explorer}
        className="flex-1 scrollbar-thin overflow-y-auto py-1"
      >
        {tree.map((node) => (
          <Node key={node.path} node={node} depth={0} active={active} dirty={dirty} actions={actions} />
        ))}
      </ul>
    </div>
  );
}
