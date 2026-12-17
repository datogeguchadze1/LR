"use client";

import Editor, { loader, type Monaco, type OnMount } from "@monaco-editor/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { formatCode, languageForPath, type FormatLanguage } from "@/features/editor/format";
import { lint } from "@/features/editor/lint";

// Monaco is served from our own origin so it also works on cross-origin isolated pages.
loader.config({ paths: { vs: "/vendor/monaco/vs" } });

type MonacoEditor = Parameters<OnMount>[0];

let configured = false;

function configureMonaco(monaco: Monaco) {
  if (configured) return;
  configured = true;

  monaco.editor.defineTheme("codecraft-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0a0c10",
      "editor.lineHighlightBackground": "#13161b",
      "editorLineNumber.foreground": "#4b5361",
      "editorLineNumber.activeForeground": "#a3abb7",
      "editor.selectionBackground": "#1f3a66",
      "editorCursor.foreground": "#6aa7ff",
      "editorWidget.background": "#13161b",
      "editorWidget.border": "#262b33",
    },
  });
  monaco.editor.defineTheme("codecraft-light", {
    base: "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#f6f7f9",
      "editor.lineHighlightBackground": "#eef1f5",
      "editorLineNumber.foreground": "#9aa2ae",
      "editorLineNumber.activeForeground": "#444c58",
      "editor.selectionBackground": "#cfe0fb",
      "editorCursor.foreground": "#1d6ae5",
    },
  });

  // JavaScript language service: modern syntax, modules, real IntelliSense across open files.
  const ts = monaco.languages.typescript;
  const compilerOptions = {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    allowJs: true,
    allowNonTsExtensions: true,
    checkJs: false,
    lib: ["esnext", "dom", "dom.iterable"],
  };
  ts.javascriptDefaults.setCompilerOptions(compilerOptions);
  ts.typescriptDefaults.setCompilerOptions({ ...compilerOptions, strict: true });
  ts.javascriptDefaults.setEagerModelSync(true);
  ts.typescriptDefaults.setEagerModelSync(true);

  // Prettier formatting (Shift+Alt+F and the Format button).
  const formattable: [string, FormatLanguage][] = [
    ["javascript", "javascript"],
    ["typescript", "typescript"],
    ["html", "html"],
    ["css", "css"],
    ["json", "json"],
    ["markdown", "markdown"],
  ];
  for (const [languageId, prettierLanguage] of formattable) {
    monaco.languages.registerDocumentFormattingEditProvider(languageId, {
      async provideDocumentFormattingEdits(model: import("monaco-editor").editor.ITextModel) {
        try {
          const text = await formatCode(model.getValue(), prettierLanguage);
          return [{ range: model.getFullModelRange(), text }];
        } catch {
          return [];
        }
      },
    });
  }
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

export type EditorFile = { path: string; content: string };

export function CodeEditor({
  path,
  value,
  onChange,
  onSave,
  onRun,
  environment = "browser",
  files = [],
  label,
  readOnly,
  onReady,
}: {
  path: string;
  value: string;
  onChange: (value: string) => void;
  onSave?: () => void;
  onRun?: () => void;
  /** Globals for ESLint. */
  environment?: "browser" | "node";
  /** Other workspace files, registered as models so IntelliSense and Go to Definition can see them. */
  files?: EditorFile[];
  label: string;
  readOnly?: boolean;
  onReady?: (api: { format: () => void }) => void;
}) {
  const theme = useSyncExternalStore(
    subscribeTheme,
    () => (document.documentElement.dataset.theme === "dark" ? "codecraft-dark" : "codecraft-light"),
    () => "codecraft-light",
  );
  const monacoRef = useRef<Monaco | null>(null);
  const editorRef = useRef<MonacoEditor | null>(null);
  const handlers = useRef({ onSave, onRun });
  useEffect(() => {
    handlers.current = { onSave, onRun };
  }, [onSave, onRun]);
  const lintTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Keep background models in sync with the workspace files.
  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    for (const file of files) {
      const uri = monaco.Uri.parse(`file:///${file.path}`);
      const model = monaco.editor.getModel(uri);
      if (!model) monaco.editor.createModel(file.content, languageForPath(file.path), uri);
      else if (file.path !== path && model.getValue() !== file.content) model.setValue(file.content);
    }
  }, [files, path]);

  // ESLint markers for JavaScript files.
  useEffect(() => {
    const monaco = monacoRef.current;
    if (!monaco) return;
    clearTimeout(lintTimer.current);
    const model = monaco.editor.getModel(monaco.Uri.parse(`file:///${path}`));
    if (!model) return;
    if (languageForPath(path) !== "javascript") {
      monaco.editor.setModelMarkers(model, "eslint", []);
      return;
    }
    lintTimer.current = setTimeout(() => {
      try {
        const markers = lint(value, environment, path.endsWith(".cjs") ? "script" : "module").map((m) => ({
          startLineNumber: m.line,
          startColumn: m.column,
          endLineNumber: m.endLine ?? m.line,
          endColumn: m.endColumn ?? m.column + 1,
          message: m.ruleId ? `${m.message} (${m.ruleId})` : m.message,
          severity: m.severity === 2 ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
          source: "eslint",
        }));
        monaco.editor.setModelMarkers(model, "eslint", markers);
      } catch {
        monaco.editor.setModelMarkers(model, "eslint", []);
      }
    }, 400);
    return () => clearTimeout(lintTimer.current);
  }, [value, path, environment]);

  return (
    <Editor
      path={`file:///${path}`}
      value={value}
      language={languageForPath(path)}
      theme={theme}
      onChange={(v) => onChange(v ?? "")}
      beforeMount={configureMonaco}
      onMount={(editor, monaco) => {
        monacoRef.current = monaco;
        editorRef.current = editor;
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => handlers.current.onSave?.());
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => handlers.current.onRun?.());
        onReady?.({ format: () => editor.getAction("editor.action.formatDocument")?.run() });
      }}
      keepCurrentModel
      loading={<div className="h-full animate-pulse bg-code" />}
      options={{
        ariaLabel: label,
        readOnly,
        fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
        fontSize: 13,
        lineHeight: 21,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        renderWhitespace: "selection",
        folding: true,
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: "active", indentation: true },
        quickSuggestions: { other: true, comments: false, strings: false },
        padding: { top: 10 },
        fixedOverflowWidgets: true,
        accessibilitySupport: "auto",
        tabFocusMode: false,
      }}
    />
  );
}
