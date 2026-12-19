"use client";

import { markCompilerLoaded } from "./compiler-status";
import type { CompileResult, Diagnostic } from "./type-check";

/**
 * Type-checks and compiles TypeScript with the compiler that ships with Monaco.
 * It is several megabytes, so it is loaded only when the first TypeScript code
 * runs. The code is only analysed here; it is executed in the sandbox.
 */

const LOAD_TIMEOUT_MS = 45_000;

type Worker = {
  getSyntacticDiagnostics(uri: string): Promise<Diagnostic[]>;
  getSemanticDiagnostics(uri: string): Promise<Diagnostic[]>;
  getEmitOutput(uri: string): Promise<{ outputFiles: { text: string }[] }>;
};

let ready: ReturnType<typeof createCompiler> | null = null;
let counter = 0;

async function createCompiler() {
  const { compilerOptions, loadMonaco } = await import("@/features/editor/monaco-loader");
  const monaco = await loadMonaco();
  const ts = monaco.languages.typescript;
  ts.typescriptDefaults.setCompilerOptions({ ...compilerOptions(monaco), strict: true });

  return async (source: string, jsx: boolean): Promise<CompileResult> => {
    counter += 1;
    const uri = monaco.Uri.parse(`file:///codecraft-check/${counter}.${jsx ? "tsx" : "ts"}`);
    const model = monaco.editor.createModel(source, "typescript", uri);
    try {
      const getWorker = await ts.getTypeScriptWorker();
      const worker = (await getWorker(uri)) as unknown as Worker;
      const file = uri.toString();
      const [syntactic, semantic, emit] = await Promise.all([
        worker.getSyntacticDiagnostics(file),
        // React lessons use plain JavaScript, and the types of React are not loaded.
        jsx ? [] : worker.getSemanticDiagnostics(file),
        worker.getEmitOutput(file),
      ]);
      markCompilerLoaded();
      return { diagnostics: [...syntactic, ...semantic], js: emit.outputFiles[0]?.text ?? "" };
    } finally {
      model.dispose();
    }
  };
}

async function compile(source: string, jsx: boolean): Promise<CompileResult> {
  ready ??= createCompiler();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      ready.then((run) => run(source, jsx)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("The compiler could not be loaded. Check your connection.")),
          LOAD_TIMEOUT_MS,
        );
      }),
    ]);
  } catch (error) {
    ready = null; // Try again on the next run.
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

export const compileTypeScript = (source: string) => compile(source, false);

/** Translates JSX and reports only syntax errors. */
export const compileJsx = (source: string) => compile(source, true);
