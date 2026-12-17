import "server-only";
import { createHighlighter, type Highlighter } from "shiki";
import type { CodeLanguage } from "./blocks";

const LANGS: Record<CodeLanguage, string> = {
  js: "javascript",
  ts: "typescript",
  jsx: "jsx",
  tsx: "tsx",
  html: "html",
  css: "css",
  json: "json",
  bash: "bash",
  text: "text",
};

let highlighter: Promise<Highlighter> | null = null;

function getHighlighter() {
  highlighter ??= createHighlighter({
    themes: ["github-light", "github-dark-dimmed"],
    langs: Object.values(LANGS).filter((l) => l !== "text"),
  });
  return highlighter;
}

/**
 * Returns highlighted HTML with both themes as CSS variables (--shiki-light /
 * --shiki-dark). globals.css picks one based on data-theme. Shiki escapes the
 * code, so the output is safe to inject.
 */
export async function highlight(code: string, language: CodeLanguage): Promise<string> {
  const hl = await getHighlighter();
  return hl.codeToHtml(code, {
    lang: LANGS[language],
    themes: { light: "github-light", dark: "github-dark-dimmed" },
    defaultColor: false,
  });
}
