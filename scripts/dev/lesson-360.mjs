// Checks one lesson at 360px in English and Georgian at the same time:
//   node scripts/dev/lesson-360.mjs algorithms-data-structures/graphs [screenshot-dir]
import { chromium } from "@playwright/test";
const [lesson, shots] = process.argv.slice(2);
const base = "http://localhost:3000";
const browser = await chromium.launch();

async function check(locale, storageState) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, storageState });
  await context.addCookies([{ name: "cc-locale", value: locale, url: base }]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const response = await page.goto(`${base}/learn/${lesson}`, { waitUntil: "load", timeout: 45000 });
  await page.waitForTimeout(2500);
  const result = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.querySelector("h1")?.textContent,
    headings: document.querySelectorAll("h2").length,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  if (shots) await page.screenshot({ path: `${shots}/${locale}.png`, fullPage: true });
  await context.close();
  return { locale, status: response?.status(), ...result, errors };
}

const login = await browser.newContext();
const page = await login.newPage();
await page.goto(`${base}/login`, { timeout: 45000 });
await page.locator("input[name=email]").fill("student@codecraft.local");
await page.locator("input[name=password]").fill("local-student-pass");
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 45000 });
const state = await login.storageState();

const results = await Promise.all(["en", "ka"].map((locale) => check(locale, state)));
console.log(JSON.stringify(results, null, 1));
await browser.close();
if (
  results.some(
    (r) => r.status !== 200 || r.lang !== r.locale || r.scrollWidth > r.clientWidth || r.errors.length,
  )
)
  process.exitCode = 1;
