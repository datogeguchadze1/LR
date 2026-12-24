// Checks several pages at 360px in English and Georgian, four at a time. --run also starts the first
// snippet of every lesson and checks that its output appears and fits:
//   node scripts/dev/pages-360.mjs [--run] [--shots=dir] sql sql/sql-joins ...
import { chromium } from "@playwright/test";
const args = process.argv.slice(2);
const run = args.includes("--run");
const shots = args.find((a) => a.startsWith("--shots="))?.slice(8);
const pages = args.filter((a) => !a.startsWith("--"));
const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();

const login = await browser.newContext();
const first = await login.newPage();
await first.goto(`${base}/login`, { timeout: 60000 });
await first.locator("input[name=email]").fill("student@codecraft.local");
await first.locator("input[name=password]").fill("local-student-pass");
await first.locator("button[type=submit]").click();
await first.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60000 });
const storageState = await login.storageState();

async function check(path, locale) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 }, storageState });
  await context.addCookies([{ name: "cc-locale", value: locale, url: base }]);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  try {
    const response = await page.goto(`${base}/learn/${path}`, { waitUntil: "load", timeout: 60000 });
    if (response?.status() !== 200) problems.push(`status ${response?.status()}`);
    const button = page.getByRole("button", { name: /^(Run|გაშვება)$/ }).first();
    if (run && (await button.count())) {
      await page.waitForTimeout(1500);
      // The lesson text shows results too, so the new output is found by counting.
      const output = page.getByText(/\(\d+ rows?\)|^(INSERT|UPDATE|DELETE) \d+/);
      const before = await output.count();
      await button.click();
      const deadline = Date.now() + 40000;
      while ((await output.count()) <= before && Date.now() < deadline) await page.waitForTimeout(200);
      if ((await output.count()) <= before) problems.push("the first snippet shows no output");
    } else await page.waitForTimeout(1500);
    const { lang, scroll, client } = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    if (lang !== locale) problems.push(`language ${lang}`);
    if (scroll > client) problems.push(`${scroll}px wide`);
    if (shots)
      await page.screenshot({ path: `${shots}/${path.replaceAll("/", "_")}-${locale}.png`, fullPage: true });
  } catch (error) {
    problems.push(error.message.split("\n")[0]);
  }
  await context.close();
  console.log(problems.length ? "FAIL" : "ok  ", locale, path, problems.join("; "));
  if (problems.length) process.exitCode = 1;
}

const queue = pages.flatMap((path) => ["en", "ka"].map((locale) => [path, locale]));
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await check(...next);
  }),
);
await browser.close();
