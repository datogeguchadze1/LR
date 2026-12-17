// Usage: node scripts/dev/shot.mjs <url> <out.png> [width] [theme] [locale]
import { chromium } from "@playwright/test";
const [url, out, width = "1280", theme = "light", locale = "en"] = process.argv.slice(2);
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: Number(width), height: 900 },
  colorScheme: theme,
});
await context.addCookies([{ name: "cc-locale", value: locale, url: "http://localhost:3000" }]);
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push(String(e)));
const res = await page.goto(url, { waitUntil: "networkidle" });
await page.screenshot({ path: out, fullPage: true });
console.log("status", res.status(), "final", page.url(), "errors", JSON.stringify(errors));
await browser.close();
