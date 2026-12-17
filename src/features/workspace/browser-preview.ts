import { resolveRelative, type WorkspaceFiles } from "./files";

/**
 * Builds a single self-contained HTML document for the sandboxed preview iframe.
 *
 * - <link rel="stylesheet" href="local.css"> becomes an inline <style>.
 * - <script src="local.js"> becomes an inline script; relative ES module imports
 *   between workspace files are rewritten to data: URLs, because a sandboxed
 *   srcdoc document cannot resolve relative paths.
 * - A console bridge is injected first so console output and errors reach the
 *   parent page through postMessage.
 *
 * The iframe uses sandbox="allow-scripts allow-modals allow-forms" without
 * allow-same-origin, so preview code cannot read the application's cookies or DOM.
 */

const CONSOLE_BRIDGE = `<script>
(() => {
  const send = (level, args) => {
    const text = args.map((a) => {
      if (typeof a === "string") return a;
      if (a instanceof Error) return a.name + ": " + a.message;
      try { return JSON.stringify(a, (k, v) => typeof v === "bigint" ? v + "n" : v) ?? String(a); } catch { return String(a); }
    }).join(" ");
    parent.postMessage({ source: "codecraft-preview", level, text: text.slice(0, 4000) }, "*");
  };
  for (const level of ["log", "info", "warn", "error", "debug"]) {
    const original = console[level].bind(console);
    console[level] = (...args) => { send(level === "debug" ? "log" : level, args); original(...args); };
  }
  addEventListener("error", (e) => send("error", [(e.error && e.error.name ? e.error.name + ": " : "") + e.message + (e.lineno ? " (line " + e.lineno + ")" : "")]));
  addEventListener("unhandledrejection", (e) => send("error", ["Unhandled rejection: " + (e.reason && e.reason.message ? e.reason.message : String(e.reason))]));
})();
</script>`;

function escapeForInlineScript(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

const IMPORT_PATTERN =
  /(\bimport\s*(?:[\w*{}\s,]+\s*from\s*)?|\bexport\s*[\w*{}\s,]*\s*from\s*|\bimport\s*\(\s*)(["'])(\.{1,2}\/[^"']+)\2/g;

/** Rewrites relative imports to data: URLs, depth-first, guarding against cycles. */
function bundleModule(path: string, files: WorkspaceFiles, seen: Set<string>): string {
  const source = files[path] ?? "";
  if (seen.has(path)) return source;
  const nextSeen = new Set(seen).add(path);
  return source.replace(IMPORT_PATTERN, (match, prefix: string, quote: string, specifier: string) => {
    const target = resolveRelative(path, specifier);
    if (!target || files[target] === undefined || nextSeen.has(target)) return match;
    const code = bundleModule(target, files, nextSeen);
    const url = `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
    return `${prefix}${quote}${url}${quote}`;
  });
}

export function buildPreviewDocument(files: WorkspaceFiles, entry = "index.html"): string {
  const html = files[entry];
  if (html === undefined) {
    return `<!doctype html><meta charset="utf-8"><body style="font-family:system-ui;padding:1rem;color:#555">Create an index.html file to see a preview.</body>`;
  }

  let output = html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, (tag) => {
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
    const target = href ? resolveRelative(entry, href.replace(/^\.\//, "./")) : null;
    return target && files[target] !== undefined
      ? `<style data-file="${target}">\n${files[target]}\n</style>`
      : tag;
  });

  output = output.replace(
    /<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)><\/script>/gi,
    (tag, before: string, src: string, after: string) => {
      if (/^(https?:)?\/\//.test(src)) return tag;
      const target = resolveRelative(entry, src.startsWith(".") ? src : `./${src}`);
      if (!target || files[target] === undefined) return tag;
      const isModule = /type=["']module["']/i.test(before + after);
      const code = isModule ? bundleModule(target, files, new Set()) : files[target];
      return `<script${isModule ? ' type="module"' : ""} data-file="${target}">\n${escapeForInlineScript(code)}\n</script>`;
    },
  );

  // Inline module scripts may import local files too.
  output = output.replace(
    /<script\b([^>]*type=["']module["'][^>]*)>([\s\S]*?)<\/script>/gi,
    (tag, attrs: string, body: string) =>
      /data-file=/.test(attrs)
        ? tag
        : `<script${attrs}>${bundleModule("__inline__.js", { ...files, "__inline__.js": body }, new Set())}</script>`,
  );

  return /<head[^>]*>/i.test(output)
    ? output.replace(/<head[^>]*>/i, (head) => `${head}\n${CONSOLE_BRIDGE}`)
    : `${CONSOLE_BRIDGE}\n${output}`;
}
