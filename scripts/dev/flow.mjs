// Signs in as the local student and screenshots learning pages.
// Usage: node scripts/dev/flow.mjs <outdir> [width] [theme] [locale]
import { chromium } from "@playwright/test";
const [out, width = "1440", theme = "light", locale = "en"] = process.argv.slice(2);
const base = "http://localhost:3000";
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: Number(width), height: 1000 },
  colorScheme: theme,
});
await context.addCookies([{ name: "cc-locale", value: locale, url: base }]);
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));

await page.goto(`${base}/login?next=/learn`);
await page.getByLabel(/Email|ელფოსტა/).fill("student@codecraft.local");
await page.getByLabel(/^Password$|^პაროლი$/).fill("local-student-pass");
await page
  .getByRole("button", { name: /Sign in|შესვლა/ })
  .last()
  .click();
await page.waitForURL((u) => u.pathname === "/learn", { timeout: 120000 });
await page.screenshot({ path: `${out}/learn.png`, fullPage: true });

await page.goto(`${base}/learn/functions-scope-closures/closures`, { waitUntil: "networkidle" });
await page.screenshot({ path: `${out}/lesson-top.png` });
await page.screenshot({ path: `${out}/lesson-full.png`, fullPage: true });
console.log("final", page.url(), "errors", JSON.stringify(errors));
await browser.close();
