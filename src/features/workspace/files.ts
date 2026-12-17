/** Workspace file helpers shared by the playground, projects and ZIP import/export. */

export type WorkspaceFiles = Record<string, string>;

export const MAX_PATH_LENGTH = 400;

/**
 * Normalises a user-supplied relative path. Returns null for anything unsafe:
 * absolute paths, drive letters, parent segments, empty segments, control characters.
 * Mirrors the CHECK constraint on project_files.path.
 */
export function normalizePath(input: string): string | null {
  if (typeof input !== "string") return null;
  if (/[\x00-\x1f]/.test(input)) return null;
  const path = input.replace(/\\/g, "/").trim();
  if (!path || path.length > MAX_PATH_LENGTH) return null;
  if (path.startsWith("/") || /^[a-zA-Z]:/.test(path)) return null;
  const segments = path.split("/");
  if (segments.some((s) => s === "" || s === "." || s === "..")) return null;
  if (segments.some((s) => s.length > 255)) return null;
  return segments.join("/");
}

export function dirname(path: string): string {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}

export function basename(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Resolves `./x.js` or `../y.js` relative to the importing file. */
export function resolveRelative(from: string, specifier: string): string | null {
  const parts = dirname(from) ? dirname(from).split("/") : [];
  for (const segment of specifier.split("/")) {
    if (segment === "." || segment === "") continue;
    if (segment === "..") {
      if (!parts.length) return null;
      parts.pop();
    } else parts.push(segment);
  }
  return parts.join("/");
}

export type TreeNode = { name: string; path: string; type: "file" | "folder"; children: TreeNode[] };

/** Builds a sorted tree (folders first) from file paths plus explicit empty folders. */
export function buildTree(paths: string[], folders: string[] = []): TreeNode[] {
  const root: TreeNode = { name: "", path: "", type: "folder", children: [] };
  const ensureFolder = (folderPath: string): TreeNode => {
    let node = root;
    if (!folderPath) return node;
    let current = "";
    for (const part of folderPath.split("/")) {
      current = current ? `${current}/${part}` : part;
      let child = node.children.find((c) => c.type === "folder" && c.name === part);
      if (!child) {
        child = { name: part, path: current, type: "folder", children: [] };
        node.children.push(child);
      }
      node = child;
    }
    return node;
  };
  folders.forEach(ensureFolder);
  for (const path of paths) {
    ensureFolder(dirname(path)).children.push({ name: basename(path), path, type: "file", children: [] });
  }
  const sort = (node: TreeNode) => {
    node.children.sort((a, b) =>
      a.type === b.type ? a.name.localeCompare(b.name) : a.type === "folder" ? -1 : 1,
    );
    node.children.forEach(sort);
  };
  sort(root);
  return root.children;
}

export function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function totalBytes(files: WorkspaceFiles): number {
  return Object.values(files).reduce((sum, content) => sum + byteLength(content), 0);
}

export const templates: Record<"browser" | "node", WorkspaceFiles> = {
  browser: {
    "index.html": `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Playground</title>
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <h1>Hello, CodeCraft</h1>
    <button id="counter">Clicked 0 times</button>
    <script type="module" src="script.js"></script>
  </body>
</html>
`,
    "style.css": `body {
  font-family: system-ui, sans-serif;
  margin: 2rem;
}

button {
  font: inherit;
  padding: 0.5rem 1rem;
}
`,
    "script.js": `const button = document.querySelector("#counter");
let clicks = 0;

button.addEventListener("click", () => {
  clicks += 1;
  button.textContent = \`Clicked \${clicks} times\`;
  console.log("clicks:", clicks);
});
`,
  },
  node: {
    "package.json": `{
  "name": "playground",
  "type": "module",
  "private": true,
  "scripts": {
    "start": "node index.js",
    "dev": "node --watch index.js"
  }
}
`,
    "index.js": `import { createServer } from "node:http";
import { greet } from "./lib/greet.js";

const server = createServer((request, response) => {
  response.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
  response.end(greet(request.url ?? "/"));
});

server.listen(3000, () => {
  console.log("Server listening on port 3000");
});
`,
    "lib/greet.js": `export function greet(path) {
  return \`Hello from Node.js \${process.version}. You requested \${path}\`;
}
`,
  },
};
