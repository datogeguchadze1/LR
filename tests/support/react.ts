import ts from "typescript";
import { modules } from "../../scripts/react-kit.mjs";
import { createExpect } from "@/features/runner/expect";
import { reactMain, type ReactKit, type ReactResponse } from "@/features/runner/react-main";
import { reactBody, testsSource, transformModule } from "@/features/runner/react-transform";
import { buildNextApp, isNextApp, nextBody } from "@/features/runner/next-app";
import { describeDiagnostic, moduleSource } from "@/features/runner/type-check";
import type { TestSpec } from "@/features/runner/worker-main";

/** Translates JSX like Monaco does in the browser (src/features/runner/typescript.ts). */
export function compileJsx(source: string): string {
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: "exercise.tsx",
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.ReactJSX,
      verbatimModuleSyntax: false,
    },
  });
  if (diagnostics?.length) throw new Error(ts.flattenDiagnosticMessageText(diagnostics[0].messageText, "\n"));
  return outputText;
}

/** Runs the tests of a React exercise in jsdom with the code of the sandbox. */
export async function runReact(
  code: string,
  tests: TestSpec[],
  mode: "tests" | "preview" = "tests",
): Promise<ReactResponse> {
  const unit = tests.filter((t) => t.kind === "unit");
  const testCode = compileJsx(testsSource(unit));
  let body: string;
  if (isNextApp(code)) {
    const compile = async (source: string) => ({ diagnostics: [], js: compileJsx(source) });
    const { app, errors } = await buildNextApp(code, compile, describeDiagnostic);
    if (!app) throw new Error(errors?.join("\n"));
    body = nextBody(app, transformModule(testCode));
  } else body = reactBody(compileJsx(moduleSource(code)), testCode);
  if (mode === "preview") document.body.innerHTML = '<div id="root"></div>';
  return reactMain({ modules } as ReactKit, createExpect, { mode, body, source: code, tests });
}
