import { parse, type Node } from "acorn";

/**
 * Turns compiled JavaScript (after JSX) into the body of a function:
 *
 * - `import` becomes a lookup in `__modules`, because the sandbox loads no files;
 * - `export` disappears;
 * - every loop and function calls `__guard()`. React runs on the page's own thread,
 *   where a timeout could never fire, so the guard ends an endless loop.
 */

const AVAILABLE = [
  "react",
  "react-dom",
  "react-dom/client",
  "react/jsx-runtime",
  "@testing-library/react",
  "@testing-library/user-event",
];

export type AnyNode = Node & Record<string, unknown>;
export type Edit = { start: number; end: number; text: string };

const LOOPS = new Set([
  "WhileStatement",
  "DoWhileStatement",
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
]);
const FUNCTIONS = new Set(["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"]);

export const GUARD = "__guard();";

export function isNode(value: unknown): value is AnyNode {
  return typeof value === "object" && value !== null && typeof (value as AnyNode).type === "string";
}

function name(node: unknown): string {
  const n = node as AnyNode;
  return n.type === "Literal" ? JSON.stringify(n.value) : String(n.name);
}

function importEdit(node: AnyNode): Edit {
  const source = String((node.source as AnyNode).value);
  if (!AVAILABLE.includes(source)) {
    throw new Error(`"${source}" is not available here. Exercises can import: ${AVAILABLE[0]}.`);
  }
  const from = `__modules[${JSON.stringify(source)}]`;
  const named: string[] = [];
  const lines: string[] = [];
  for (const specifier of node.specifiers as AnyNode[]) {
    const local = name(specifier.local);
    if (specifier.type === "ImportSpecifier") named.push(`${name(specifier.imported)}: ${local}`);
    else if (specifier.type === "ImportDefaultSpecifier")
      lines.push(`const ${local} = ${from}.default ?? ${from};`);
    else lines.push(`const ${local} = ${from};`);
  }
  if (named.length) lines.push(`const { ${named.join(", ")} } = ${from};`);
  return { start: node.start, end: node.end, text: lines.join(" ") };
}

function exportEdits(node: AnyNode): Edit[] {
  const declaration = node.declaration as AnyNode | null;
  if (!declaration) return [{ start: node.start, end: node.end, text: "" }];
  const named = node.type === "ExportNamedDeclaration" || Boolean(declaration.id);
  return [{ start: node.start, end: declaration.start, text: named ? "" : "const __default = " }];
}

export function guardEdits(node: AnyNode, insert: (at: number, text: string) => void) {
  if (!LOOPS.has(node.type) && !FUNCTIONS.has(node.type)) return;
  const body = node.body as AnyNode;
  if (body.type === "BlockStatement") insert(body.start + 1, GUARD);
  else if (LOOPS.has(node.type)) {
    insert(body.start, `{${GUARD}`);
    insert(body.end, "}");
  }
}

export function applyEdits(code: string, edits: Edit[]): string {
  // A stable sort keeps insertions at the same place in the order they were made.
  const sorted = edits.toSorted((a, b) => a.start - b.start);
  let result = "";
  let position = 0;
  for (const edit of sorted) {
    result += code.slice(position, edit.start) + edit.text;
    position = Math.max(position, edit.end);
  }
  return result + code.slice(position);
}

export function transformModule(code: string): string {
  const program = parse(code, { ecmaVersion: "latest", sourceType: "module" }) as unknown as AnyNode;
  const edits: Edit[] = [];
  const insert = (at: number, text: string) => edits.push({ start: at, end: at, text });

  const visit = (node: AnyNode) => {
    if (node.type === "ImportDeclaration") {
      edits.push(importEdit(node));
      return;
    }
    if (node.type.startsWith("Export")) edits.push(...exportEdits(node));
    guardEdits(node, insert);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.filter(isNode).forEach(visit);
      else if (isNode(value)) visit(value);
    }
  };
  visit(program);

  return applyEdits(code, edits);
}

/** The student's code, the tests in a scope of their own, and the component to preview. */
export function reactBody(code: string, tests: string): string {
  return `${transformModule(code)}
;return {
  App: typeof App === "undefined" ? undefined : App,
  tests: ((__testing, expect, logs) => {
    const { render, screen, within, fireEvent, waitFor, act, renderHook, userEvent } = __testing;
    const app = new Proxy({}, { get() { throw new Error("Every file needs a line with its path, such as: // app/page.jsx"); } });
${transformModule(tests)}
    return __tests;
  }),
};`;
}

export function testsSource(tests: { code: string }[]): string {
  return `const __tests = [${tests.map((t) => `async () => {\n${t.code}\n}`).join(",\n")}];\nexport {};`;
}
