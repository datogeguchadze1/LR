import { chromium } from "@playwright/test";
const [out, width = "1440", theme = "dark", locale = "en"] = process.argv.slice(2);
const base = "http://localhost:3000";
const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: Number(width), height: 1000 },
  colorScheme: theme,
});
await ctx.addCookies([{ name: "cc-locale", value: locale, url: base }]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(`${base}/login`);
await page.locator("input[name=email]").fill("student@codecraft.local");
await page.locator("input[name=password]").fill("local-student-pass");
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });
await page.waitForLoadState("networkidle");
await page.screenshot({ path: `${out}/dashboard-${theme}-${locale}-${width}.png`, fullPage: true });
console.log("errors", JSON.stringify(errors));
await browser.close();
