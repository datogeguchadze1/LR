"use client";

import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { clsx } from "clsx";
import {
  Bold,
  Code,
  Code2,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Redo2,
  Table2,
  Undo2,
} from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/client";

function ToolbarButton({
  label,
  active,
  onClick,
  disabled,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={clsx(
        "inline-flex size-8 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-40",
        active && "bg-accent-soft text-accent-soft-fg",
      )}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const { t } = useI18n();
  const n = t.notes;
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      code: e.isActive("code"),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      codeBlock: e.isActive("codeBlock"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();
  const icon = "size-4";
  return (
    <div
      role="toolbar"
      aria-label={n.toolbar}
      className="flex flex-wrap items-center gap-0.5 border-b border-border px-2 py-1.5"
    >
      <ToolbarButton
        label={n.heading2}
        active={state.h2}
        onClick={() => chain().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton
        label={n.heading3}
        active={state.h3}
        onClick={() => chain().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 className={icon} aria-hidden />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolbarButton label={n.bold} active={state.bold} onClick={() => chain().toggleBold().run()}>
        <Bold className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton label={n.italic} active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <Italic className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton label={n.inlineCode} active={state.code} onClick={() => chain().toggleCode().run()}>
        <Code className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton
        label={n.link}
        active={state.link}
        onClick={() => {
          if (state.link) return chain().unsetLink().run();
          const href = window.prompt(n.linkPrompt, "https://");
          if (href && /^https:\/\/\S+$/.test(href)) chain().setLink({ href }).run();
        }}
      >
        <Link2 className={icon} aria-hidden />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolbarButton
        label={n.bulletList}
        active={state.bullet}
        onClick={() => chain().toggleBulletList().run()}
      >
        <List className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton
        label={n.orderedList}
        active={state.ordered}
        onClick={() => chain().toggleOrderedList().run()}
      >
        <ListOrdered className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton
        label={n.codeBlock}
        active={state.codeBlock}
        onClick={() => chain().toggleCodeBlock().run()}
      >
        <Code2 className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton
        label={n.table}
        onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <Table2 className={icon} aria-hidden />
      </ToolbarButton>
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <ToolbarButton label={n.undo} disabled={!state.canUndo} onClick={() => chain().undo().run()}>
        <Undo2 className={icon} aria-hidden />
      </ToolbarButton>
      <ToolbarButton label={n.redo} disabled={!state.canRedo} onClick={() => chain().redo().run()}>
        <Redo2 className={icon} aria-hidden />
      </ToolbarButton>
    </div>
  );
}

export function RichTextEditor({
  initial,
  onChange,
  label,
}: {
  initial: Record<string, unknown>;
  onChange: (doc: Record<string, unknown>, text: string) => void;
  label: string;
}) {
  const { t } = useI18n();
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          protocols: ["https"],
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
          isAllowedUri: (url) => /^https:\/\//.test(url),
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder: t.notes.bodyPlaceholder }),
    ],
    content: initial,
    editorProps: {
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        class: "note-content min-h-[50vh] px-5 py-4 outline-none",
      },
    },
    onUpdate: ({ editor: e }) =>
      onChange(e.getJSON() as Record<string, unknown>, e.getText({ blockSeparator: "\n" })),
  });

  if (!editor) return <div className="min-h-[50vh] animate-pulse bg-surface" />;
  return (
    <div className="rounded-lg border border-border bg-bg">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}
