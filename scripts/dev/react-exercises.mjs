// Runs the reference solution of every React exercise of a lesson in a real browser,
// because the unit tests only use jsdom:
//   node scripts/dev/react-exercises.mjs react/components-and-jsx
import { chromium } from "@playwright/test";
import { readdirSync, readFileSync } from "node:fs";
import { parse } from "yaml";
const [lesson] = process.argv.slice(2);
const [direction, slug] = lesson.split("/");
const base = "http://localhost:3000";
const root = "src/content/directions";
const dir = readdirSync(root).find((d) => d.replace(/^\d+-/, "") === direction);
const exercises = parse(readFileSync(`${root}/${dir}/lessons/${slug}/exercises.yaml`, "utf8")).filter(
  (e) => e.runtime === "react",
);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
await context.addCookies([{ name: "cc-locale", value: "en", url: base }]);
const login = await context.newPage();
await login.goto(`${base}/login`, { timeout: 45000 });
await login.locator("input[name=email]").fill("student@codecraft.local");
await login.locator("input[name=password]").fill("local-student-pass");
await login.locator("button[type=submit]").click();
await login.waitForURL((u) => u.pathname === "/dashboard", { timeout: 45000 });

async function check(exercise) {
  const page = await context.newPage();
  try {
    await page.goto(`${base}/learn/${lesson}`, { timeout: 45000 });
    const box = page.locator(`#exercise-${exercise.slug}`);
    await box.getByLabel("Code editor").fill(exercise.en.solution, { timeout: 45000 });
    await box.getByRole("button", { name: "Run tests" }).click();
    const result = box.getByText(/\d+ of \d+ tests passed/).first();
    await result.waitFor({ timeout: 45000 });
    const text = await result.textContent();
    const [passed, total] = text.match(/\d+/g).map(Number);
    if (passed === total && total === exercise.tests.length) return `${exercise.slug}: ${text}`;
    process.exitCode = 1;
    return `${exercise.slug}: FAILED, ${text}\n${await box.innerText()}`;
  } catch (error) {
    process.exitCode = 1;
    return `${exercise.slug}: FAILED, ${error.message}`;
  } finally {
    await page.close();
  }
}

console.log((await Promise.all(exercises.map(check))).join("\n"));
await browser.close();
