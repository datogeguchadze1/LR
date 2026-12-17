import { Linter } from "eslint-linter-browserify";

/**
 * ESLint in the browser with a curated rule set: the recommended correctness
 * rules plus a few modern-style warnings. Runs on the main thread, debounced by
 * the caller; files in the playground are small.
 */

const browserGlobals = [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "localStorage",
  "sessionStorage",
  "fetch",
  "Request",
  "Response",
  "Headers",
  "URL",
  "URLSearchParams",
  "FormData",
  "Blob",
  "File",
  "FileReader",
  "AbortController",
  "Event",
  "CustomEvent",
  "EventTarget",
  "HTMLElement",
  "Element",
  "Node",
  "NodeList",
  "MutationObserver",
  "IntersectionObserver",
  "ResizeObserver",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "getComputedStyle",
  "alert",
  "confirm",
  "prompt",
  "performance",
  "crypto",
  "Worker",
  "WebSocket",
  "structuredClone",
  "queueMicrotask",
  "customElements",
  "matchMedia",
  "Image",
  "Audio",
  "CanvasRenderingContext2D",
  "TextEncoder",
  "TextDecoder",
  "self",
  "globalThis",
];
const nodeGlobals = [
  "process",
  "Buffer",
  "require",
  "module",
  "exports",
  "__dirname",
  "__filename",
  "global",
  "setImmediate",
  "clearImmediate",
];
const shared = [
  "console",
  "setTimeout",
  "clearTimeout",
  "setInterval",
  "clearInterval",
  "Promise",
  "Map",
  "Set",
  "WeakMap",
  "WeakSet",
  "WeakRef",
  "Symbol",
  "Proxy",
  "Reflect",
  "BigInt",
  "Intl",
  "JSON",
  "Math",
  "Date",
  "RegExp",
  "Error",
  "TypeError",
  "RangeError",
  "SyntaxError",
  "ReferenceError",
  "AggregateError",
  "Array",
  "Object",
  "String",
  "Number",
  "Boolean",
  "Function",
  "ArrayBuffer",
  "SharedArrayBuffer",
  "DataView",
  "Uint8Array",
  "Int32Array",
  "Float64Array",
  "Atomics",
  "parseInt",
  "parseFloat",
  "isNaN",
  "isFinite",
  "encodeURIComponent",
  "decodeURIComponent",
  "atob",
  "btoa",
  // Test helpers available in exercises.
  "expect",
];

const rules: Linter.RulesRecord = {
  "constructor-super": "error",
  "for-direction": "error",
  "getter-return": "error",
  "no-async-promise-executor": "error",
  "no-class-assign": "error",
  "no-compare-neg-zero": "error",
  "no-cond-assign": "error",
  "no-const-assign": "error",
  "no-constant-condition": ["error", { checkLoops: false }],
  "no-dupe-args": "error",
  "no-dupe-class-members": "error",
  "no-dupe-else-if": "error",
  "no-dupe-keys": "error",
  "no-duplicate-case": "error",
  "no-empty": "warn",
  "no-empty-pattern": "error",
  "no-ex-assign": "error",
  "no-fallthrough": "error",
  "no-func-assign": "error",
  "no-import-assign": "error",
  "no-loss-of-precision": "error",
  "no-redeclare": "error",
  "no-self-assign": "error",
  "no-self-compare": "warn",
  "no-setter-return": "error",
  "no-sparse-arrays": "warn",
  "no-this-before-super": "error",
  "no-undef": "error",
  "no-unreachable": "error",
  "no-unsafe-finally": "error",
  "no-unsafe-negation": "error",
  "no-unsafe-optional-chaining": "error",
  "no-unused-vars": ["warn", { args: "after-used", ignoreRestSiblings: true }],
  "no-use-before-define": ["error", { functions: false, classes: true, variables: true }],
  "no-var": "warn",
  "prefer-const": "warn",
  eqeqeq: ["warn", "smart"],
  "use-isnan": "error",
  "valid-typeof": "error",
};

export type LintMessage = {
  line: number;
  column: number;
  endLine?: number;
  endColumn?: number;
  severity: 1 | 2;
  message: string;
  ruleId: string | null;
};

let linter: Linter | null = null;

export function lint(
  code: string,
  environment: "browser" | "node",
  sourceType: "module" | "script" = "module",
): LintMessage[] {
  linter ??= new Linter({ configType: "flat" });
  const globals = Object.fromEntries(
    [...shared, ...(environment === "node" ? nodeGlobals : browserGlobals)].map((name) => [
      name,
      "readonly" as const,
    ]),
  );
  return linter
    .verify(code, [{ languageOptions: { ecmaVersion: "latest", sourceType, globals }, rules }])
    .map((m) => ({
      line: m.line,
      column: m.column,
      endLine: m.endLine,
      endColumn: m.endColumn,
      severity: m.severity === 2 ? 2 : 1,
      message: m.message,
      ruleId: m.ruleId,
    }));
}
