// Runs Python, C# or SQL in the lesson sandbox of a real browser, without signing in:
//   node scripts/dev/python-sandbox.mjs "print(1 + 1)"
//   LANGUAGE=csharp node scripts/dev/python-sandbox.mjs "Console.WriteLine(1 + 1);"
//   LANGUAGE=sql node scripts/dev/python-sandbox.mjs "select 1 + 1"
import { chromium } from "@playwright/test";
import { build } from "esbuild";

const code = process.argv[2] ?? "print(1 + 1)";
const runners = { csharp: "runCSharp", sql: "runSql", python: "runPython" };
const file = process.env.LANGUAGE ?? "python";
const name = runners[file];
const base = process.env.BASE_URL ?? "http://localhost:3000";
const { outputFiles } = await build({
  entryPoints: [`src/features/runner/${file}-sandbox.ts`],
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
const run = page.evaluate(
  async ({ source, name }) => {
    const results = [];
    for (let i = 0; i < 2; i++) {
      const started = performance.now();
      const result = await sandbox[name]({ code: source }).catch((e) => String(e));
      results.push({ ms: Math.round(performance.now() - started), result });
    }
    return results;
  },
  { source: code, name },
);
const timeout = new Promise((resolve) => setTimeout(resolve, 40_000, "No answer after 40 seconds"));
console.log(JSON.stringify(await Promise.race([run, timeout]), null, 2));
await browser.close();
