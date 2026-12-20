import { parse, type Node } from "acorn";
import { guardEdits, isNode, applyEdits, type AnyNode, type Edit } from "./react-transform";

/**
 * Next.js exercises hold several files in one editor. Each begins with a comment
 * line that names its path:
 *
 *   // app/page.jsx
 *   // app/ui/like-button.jsx
 *
 * This file splits them and turns every file into a function that next-sim.ts can
 * run twice: once in the server's module graph and once in the client's.
 */

const MARKER =
  /^\/\/ ((?:app|lib|ui|components|hooks)\/[\w@./()[\]-]+\.jsx?|(?:proxy|next\.config)\.js|\.env(?:\.local)?)[ \t]*$/;

export type AppFile = { path: string; code: string; line: number };

export function isNextApp(code: string): boolean {
  return code.split("\n").some((line) => /^\/\/ (app\/|proxy\.js)/.test(line) && MARKER.test(line.trimEnd()));
}

export function splitFiles(code: string): AppFile[] {
  const files: AppFile[] = [];
  code
    .replace(/\r\n/g, "\n")
    .split("\n")
    .forEach((line, index) => {
      const path = MARKER.exec(line)?.[1];
      if (path) {
        if (files.some((file) => file.path === path)) throw new Error(`The file ${path} occurs twice.`);
        files.push({ path, code: "", line: index + 1 });
      } else if (files.length) files[files.length - 1].code += `${line}\n`;
      else if (line.trim() && !line.startsWith("//")) {
        throw new Error("The first line must name a file, for example: // app/page.jsx");
      }
    });
  return files;
}

type FunctionNode = AnyNode & { body: AnyNode; params: AnyNode[]; async: boolean; id: AnyNode | null };

const isFunction = (node: AnyNode): node is FunctionNode =>
  ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"].includes(node.type);

const nameOf = (node: unknown) => {
  const n = node as AnyNode;
  return String(n.type === "Literal" ? n.value : n.name);
};

function directiveOf(body: unknown): string | undefined {
  const first = Array.isArray(body) ? (body[0] as AnyNode | undefined) : undefined;
  return first?.type === "ExpressionStatement" ? (first.directive as string | undefined) : undefined;
}

/** The names that a parameter or a declaration introduces. */
function boundNames(pattern: AnyNode | null): string[] {
  if (!pattern) return [];
  switch (pattern.type) {
    case "Identifier":
      return [String(pattern.name)];
    case "ObjectPattern":
      return (pattern.properties as AnyNode[]).flatMap((p) =>
        boundNames((p.type === "RestElement" ? p.argument : p.value) as AnyNode),
      );
    case "ArrayPattern":
      return (pattern.elements as (AnyNode | null)[]).flatMap(boundNames);
    case "AssignmentPattern":
      return boundNames(pattern.left as AnyNode);
    case "RestElement":
      return boundNames(pattern.argument as AnyNode);
    default:
      return [];
  }
}

export type AppModule = { directive?: string; js: string };

export function transformAppModule(path: string, code: string): AppModule {
  const program = parse(code, { ecmaVersion: "latest", sourceType: "module" }) as Node as AnyNode;
  const statements = program.body as AnyNode[];
  const directive = directiveOf(statements);
  const edits: Edit[] = [];
  const exported: string[] = [];
  let helpers = 0;
  const insert = (at: number, text: string) => edits.push({ start: at, end: at, text });

  for (const statement of statements.slice(1)) {
    const value = (statement.expression as AnyNode | undefined)?.value;
    if (statement.type === "ExpressionStatement" && ["use client", "use server"].includes(String(value))) {
      throw new Error(`${path}: "${String(value)}" must be the first line of the file, above the imports.`);
    }
  }

  const importFrom = (source: unknown, names: string[]) =>
    `__import(${JSON.stringify((source as AnyNode).value)}, ${JSON.stringify(names)})`;

  const importEdit = (node: AnyNode) => {
    const named: string[] = [];
    const wanted: string[] = [];
    let text = "";
    for (const specifier of node.specifiers as AnyNode[]) {
      const local = nameOf(specifier.local);
      if (specifier.type === "ImportSpecifier") {
        const imported = nameOf(specifier.imported);
        wanted.push(imported);
        named.push(`${JSON.stringify(imported)}: ${local}`);
      } else if (specifier.type === "ImportDefaultSpecifier") {
        wanted.push("default");
        named.push(`default: ${local}`);
      } else text += `const ${local} = ${importFrom(node.source, [])};`;
    }
    if (named.length) text += `const { ${named.join(", ")} } = ${importFrom(node.source, wanted)};`;
    edits.push({ start: node.start, end: node.end, text: text || `${importFrom(node.source, [])};` });
  };

  const add = (name: string, value: string) => exported.push(`${JSON.stringify(name)}: ${value}`);

  const exportEdit = (node: AnyNode) => {
    if (node.type === "ExportAllDeclaration")
      throw new Error(`${path}: "export *" is not supported here. Name the exports.`);
    const declaration = node.declaration as AnyNode | null;
    if (node.type === "ExportDefaultDeclaration" && declaration) {
      const named = /^(Function|Class)Declaration$/.test(declaration.type) && declaration.id;
      add("default", named ? nameOf(declaration.id) : "__default");
      edits.push({ start: node.start, end: declaration.start, text: named ? "" : "const __default = " });
    } else if (declaration) {
      const names = declaration.id
        ? [nameOf(declaration.id)]
        : (declaration.declarations as AnyNode[]).flatMap((d) => boundNames(d.id as AnyNode));
      for (const name of names) add(name, name);
      edits.push({ start: node.start, end: declaration.start, text: "" });
    } else {
      const specifiers = node.specifiers as AnyNode[];
      let from = "";
      let text = "";
      if (node.source) {
        const helper = `__reexport${helpers++}`;
        from = `${helper}.`;
        text = `const ${helper} = ${importFrom(
          node.source,
          specifiers.map((s) => nameOf(s.local)),
        )};`;
      }
      for (const s of specifiers) add(nameOf(s.exported), `${from}${nameOf(s.local)}`);
      edits.push({ start: node.start, end: node.end, text });
    }
  };

  /** `scopeStart` is where a hoisted function can be registered before it is used. */
  const visit = (node: AnyNode, scopeStart: number, topLevel: boolean, cached: boolean) => {
    if (node.type === "ImportDeclaration") return importEdit(node);
    if (node.type.startsWith("Export")) exportEdit(node);

    if (cached && node.type === "CallExpression") {
      const callee = node.callee as AnyNode;
      const name = callee.type === "Identifier" ? String(callee.name) : "";
      if (name === "cacheTag" || name === "cacheLife")
        edits.push({ start: callee.start, end: callee.end, text: `${name}.bind(__entry)` });
      if (["cookies", "headers", "connection"].includes(name))
        edits.push({ start: callee.start, end: callee.end, text: `__requestInCache.bind(null, "${name}")` });
    }

    guardEdits(node, insert);

    let nextCached = cached;
    if (isFunction(node)) {
      const own = node.body.type === "BlockStatement" ? directiveOf(node.body.body) : undefined;
      const kind = own ?? (topLevel && directive === "use cache" ? directive : undefined);
      if ((kind === "use server" || kind === "use cache") && !node.async)
        throw new Error(
          `${path}: ${kind === "use server" ? "Server Actions" : 'Functions with "use cache"'} must be async functions.`,
        );
      if (kind === "use server") {
        if (directive === "use client")
          throw new Error(
            `${path}: It is not allowed to define inline "use server" functions in Client Components. Put them into a file of their own with "use server" at the top, and import them.`,
          );
        if (node.type === "FunctionDeclaration" && node.id)
          insert(scopeStart, `__action(${nameOf(node.id)});`);
        else {
          insert(node.start, "__action(");
          insert(node.end, ")");
        }
      }
      if (kind === "use cache") {
        const keys = node.params.flatMap(boundNames).join(", ");
        const id = JSON.stringify(`${path}:${node.start}`);
        const open = `return __cached(${id}, [${keys}], async (__entry) => {`;
        if (node.body.type === "BlockStatement") {
          insert(node.body.start + 1, open);
          insert(node.body.end - 1, "});");
        }
        nextCached = true;
      }
    }

    const inner = node.type === "BlockStatement" ? node.start + 1 : scopeStart;
    const nested = topLevel && (node.type === "Program" || node.type.startsWith("Export"));
    const variable = topLevel && /^Variable/.test(node.type);
    for (const value of Object.values(node)) {
      for (const child of Array.isArray(value) ? value : [value]) {
        if (isNode(child)) visit(child, inner, nested || variable, nextCached);
      }
    }
  };
  visit(program, 0, true, false);

  return {
    ...(directive ? { directive } : {}),
    js: `${applyEdits(code, edits)}\n;return { ${exported.join(", ")} };`,
  };
}

type Compiled = { diagnostics: { start?: number }[]; js: string };

/** Compiles every file. Positions in the messages refer to the whole editor. */
export async function buildNextApp<D extends { start?: number }>(
  code: string,
  compile: (source: string) => Promise<{ diagnostics: D[]; js: string } & Compiled>,
  describe: (source: string, diagnostic: D) => string,
): Promise<{ app?: string; errors?: string[] }> {
  const errors: string[] = [];
  const modules: string[] = [];
  const env: Record<string, string> = {};
  for (const file of splitFiles(code)) {
    if (file.path.startsWith(".env")) {
      for (const line of file.code.split("\n")) {
        const match = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/i.exec(line);
        if (match) env[match[1]] = match[2].replace(/^(["'])(.*)\1$/, "$2");
      }
      continue;
    }
    // Empty lines in front keep the line numbers of the editor.
    const source = `${"\n".repeat(file.line)}${file.code}\nexport {};\n`;
    const { diagnostics, js } = await compile(source);
    if (diagnostics.length) {
      errors.push(...diagnostics.map((d) => describe(source, d)));
      continue;
    }
    try {
      const { directive, js: body } = transformAppModule(file.path, js);
      modules.push(`${JSON.stringify(file.path)}: { directive: ${JSON.stringify(directive ?? "")}, run: (__scope) => {
const { __import, __action, __cached, __requestInCache, console, process, fetch, window, document, localStorage, navigator } = __scope;
{
${body}
}
} }`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }
  if (errors.length) return { errors };
  return { app: `{ env: ${JSON.stringify(env)}, modules: {\n${modules.join(",\n")}\n} }` };
}

/** Like reactBody(): the app and the tests, which use it through `app`. */
export function nextBody(app: string, tests: string): string {
  return `const __app = ${app};
const __next = __modules["codecraft/next"];
return {
  App: __next.createBrowser(__app, console),
  tests: ((__testing, expect, logs) => {
    const { render, screen, within, fireEvent, waitFor, act, renderHook, userEvent } = __testing;
    let app;
${tests}
    return __tests.map((test) => async () => {
      app = __next.createApp(__app, console, __testing);
      await test();
    });
  }),
};`;
}
