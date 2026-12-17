/** Prettier in the browser. Plugins load on first use. */

export type FormatLanguage = "javascript" | "typescript" | "html" | "css" | "json" | "markdown";

export async function formatCode(code: string, language: FormatLanguage): Promise<string> {
  const [prettier, babel, estree, html, postcss, typescript, markdown] = await Promise.all([
    import("prettier/standalone"),
    import("prettier/plugins/babel"),
    import("prettier/plugins/estree"),
    import("prettier/plugins/html"),
    import("prettier/plugins/postcss"),
    import("prettier/plugins/typescript"),
    import("prettier/plugins/markdown"),
  ]);
  const parser = {
    javascript: "babel",
    typescript: "typescript",
    html: "html",
    css: "css",
    json: "json",
    markdown: "markdown",
  }[language];
  return prettier.format(code, {
    parser,
    plugins: [babel, estree, html, postcss, typescript, markdown],
    printWidth: 90,
    singleQuote: false,
    trailingComma: "all",
  });
}

export function languageForPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return (
    {
      js: "javascript",
      mjs: "javascript",
      cjs: "javascript",
      jsx: "javascript",
      ts: "typescript",
      tsx: "typescript",
      html: "html",
      htm: "html",
      css: "css",
      json: "json",
      md: "markdown",
    }[ext] ?? "plaintext"
  );
}
