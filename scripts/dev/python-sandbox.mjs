// Runs Python in the lesson sandbox of a real browser, without signing in:
//   node scripts/dev/python-sandbox.mjs "print(1 + 1)"
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const code = process.argv[2] ?? "print(1 + 1)";
const base = process.env.BASE_URL ?? "http://localhost:3000";
const { outputFiles } = await build({
  entryPoints: ["src/features/runner/python-sandbox.ts"],
  bundle: true,
  write: false,
  format: "iife",
  globalName: "sandbox",
  external: ["react"],
  banner: { js: "var require = () => ({ useSyncExternalStore() {} });" },
});
const browser = await chromium.launch();
const page = await browser.newPage();
page.on("console", (m) => console.log("console:", m.text()));
page.on("requestfailed", (r) => console.log("failed:", r.url(), r.failure()?.errorText));
await page.goto(`${base}/login`);
await page.addScriptTag({ content: outputFiles[0].text });
const run = page.evaluate(async (source) => {
  const results = [];
  for (let i = 0; i < 2; i++) {
    const started = performance.now();
    const result = await sandbox.runPython({ code: source }).catch((e) => String(e));
    results.push({ ms: Math.round(performance.now() - started), result });
  }
  return results;
}, code);
const timeout = new Promise((resolve) => setTimeout(resolve, 40_000, "No answer after 40 seconds"));
console.log(JSON.stringify(await Promise.race([run, timeout]), null, 2));
await browser.close();
