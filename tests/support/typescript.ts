import ts from "typescript";
import type { CompileResult } from "@/features/runner/type-check";

/**
 * Compiles one TypeScript file in memory with the options the browser uses
 * (src/features/editor/monaco-loader.ts), so content tests grade exercises the
 * way students see them. Monaco ships the same compiler version.
 */
const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ESNext,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Node10,
  lib: ["lib.esnext.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
  strict: true,
  types: [],
};

const FILE = "exercise.ts";
const host = ts.createCompilerHost(options);
const libraries = new Map<string, ts.SourceFile | undefined>();
const readLibrary = host.getSourceFile.bind(host);
let previous: ts.Program | undefined;

export async function compileInNode(source: string): Promise<CompileResult> {
  let js = "";
  host.getSourceFile = (name, target) => {
    if (name === FILE) return ts.createSourceFile(name, source, target, true);
    if (!libraries.has(name)) libraries.set(name, readLibrary(name, target));
    return libraries.get(name);
  };
  host.writeFile = (_name, text) => {
    js = text;
  };
  const program = ts.createProgram([FILE], options, host, previous);
  previous = program;
  const file = program.getSourceFile(FILE)!;
  program.emit(file);
  return {
    diagnostics: [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)],
    js,
  };
}

// The first run loads the compiler's libraries, which takes several seconds on a busy
// computer. Done while the test file is imported, it does not count as a slow test.
await compileInNode("export const title: Promise<string[]> = Promise.resolve([document.title]);");
