import type { TestOutcome, TestSpec } from "./worker-main";

/**
 * Pure part of the TypeScript exercise checks. It is shared by the browser
 * (Monaco's compiler) and the content tests (the `typescript` package), so both
 * grade an exercise in the same way.
 *
 * A `types` test is TypeScript appended to the student's code in a block of its
 * own. It passes if the whole file compiles without errors:
 *
 *   type _ = Expect<Equal<ReturnType<typeof total>, number>>;
 *   // @ts-expect-error        the next line must be rejected
 *   total("12");
 */

/** The part of a compiler diagnostic that both compilers provide. */
export type Diagnostic = {
  code: number;
  start?: number;
  messageText: string | { messageText: string };
};

export type CompileResult = { diagnostics: Diagnostic[]; js: string };
export type Compile = (source: string) => Promise<CompileResult>;

const HELPERS = `type Expect<T extends true> = T;
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;`;

const UNUSED_EXPECT_ERROR = 2578;

/** `export {}` makes the file a module, so its names cannot collide with globals. */
export function moduleSource(code: string): string {
  return `${code}\nexport {};\n`;
}

export function typeTestSource(code: string, test: string): string {
  return moduleSource(`${code}\n;{\n${HELPERS}\n${test}\n}`);
}

/** The sandbox runs the code as a function body, where `export` is not allowed. */
export function stripExports(js: string): string {
  return js
    .replace(/^export \{[^}]*\};?[ \t]*$/gm, "")
    .replace(/^export (?=(?:async|function|class|const|let|var)\b)/gm, "");
}

function text(diagnostic: Diagnostic): string {
  const message = diagnostic.messageText;
  return typeof message === "string" ? message : message.messageText;
}

function lineAt(source: string, position: number): number {
  return source.slice(0, position).split("\n").length;
}

export function describeDiagnostic(source: string, diagnostic: Diagnostic): string {
  const where = diagnostic.start === undefined ? "" : `Line ${lineAt(source, diagnostic.start)}: `;
  return `${where}${text(diagnostic)} (TS${diagnostic.code})`;
}

/** Why a type test failed, or null if it passed. Errors in the student's own code come first. */
export function typeTestFailure(code: string, source: string, diagnostics: Diagnostic[]): string | null {
  const own = diagnostics.find((d) => d.start !== undefined && d.start <= code.length);
  if (own) return describeDiagnostic(source, own);
  const first = diagnostics[0];
  if (!first) return null;
  if (first.code === UNUSED_EXPECT_ERROR && first.start !== undefined) {
    const rejected = source.slice(first.start).split("\n")[1]?.trim();
    return `TypeScript should reject this line, but your types allow it: ${rejected}`;
  }
  return `${text(first)} (TS${first.code})`;
}

export async function runTypeTest(compile: Compile, code: string, test: TestSpec): Promise<TestOutcome> {
  const source = typeTestSource(code, test.code);
  const { diagnostics } = await compile(source);
  const message = typeTestFailure(code, source, diagnostics);
  return { id: test.id, name: test.name, passed: message === null, ...(message ? { message } : {}) };
}
