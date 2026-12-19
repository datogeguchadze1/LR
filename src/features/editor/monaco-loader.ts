import { loader, type Monaco } from "@monaco-editor/react";

// Monaco is served from our own origin so it also works on cross-origin isolated pages.
loader.config({ paths: { vs: "/vendor/monaco/vs" } });

/** Loads Monaco on first use. Later calls share the same instance with the editor. */
export function loadMonaco(): Promise<Monaco> {
  return loader.init();
}

/** Compiler options are global to Monaco, so the editor and the exercise checks share them. */
export function compilerOptions(monaco: Monaco) {
  const ts = monaco.languages.typescript;
  return {
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    allowJs: true,
    allowNonTsExtensions: true,
    checkJs: false,
    jsx: ts.JsxEmit.ReactJSX,
    lib: ["esnext", "dom", "dom.iterable"],
  };
}
