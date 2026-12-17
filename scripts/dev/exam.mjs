import { chromium } from "@playwright/test";
const base = "http://localhost:3000";
const out = process.argv[2];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 1000 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on(
  "console",
  (m) =>
    (m.type() === "error" || m.type() === "warning") &&
    errors.push(m.type() + ": " + page.url() + " " + m.text().slice(-1500)),
);
await page.goto(`${base}/login`);
await page.locator("input[name=email]").fill("student@codecraft.local");
await page.locator("input[name=password]").fill("local-student-pass");
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });

await page.goto(`${base}/exams`);
await page.screenshot({ path: `${out}/exams.png` });
await page.getByText("Quick quiz: closures").click();
await page.getByRole("button", { name: /Start/ }).click();
await page.waitForURL(/\/attempt\//, { timeout: 60000 });
// Answer every question with the first option (some will be wrong).
for (const fs of await page.locator("fieldset").all()) {
  const ta = fs.locator("textarea");
  if (await ta.count()) await ta.fill("2\n2");
  else await fs.locator("input").first().check();
}
await page.getByRole("button", { name: "Submit exam" }).first().click();
await page.getByRole("dialog").getByRole("button", { name: "Submit exam" }).click();
await page.getByText(/of 4 correct/).waitFor({ timeout: 30000 });
console.log("result:", await page.getByText(/of 4 correct/).innerText());
await page.screenshot({ path: `${out}/exam-result.png`, fullPage: true });

await page.goto(`${base}/exams/closures-practical`);
const tasks = page.locator("section", { has: page.getByRole("button", { name: "Run tests" }) });
await tasks
  .nth(1)
  .getByLabel("Code editor")
  .fill("function createHandlers(n){const h=[];for(let i=0;i<n;i++)h.push(()=>i);return h;}");
await tasks.nth(1).getByRole("button", { name: "Run tests" }).click();
await tasks
  .nth(1)
  .getByText(/tests passed/)
  .waitFor();
await page.getByRole("button", { name: "Submit exam" }).click();
await page.getByText(/mandatory tests/).waitFor({ timeout: 30000 });
console.log("practical:", await page.getByText(/mandatory tests/).innerText());
console.log("errors", JSON.stringify(errors));
await browser.close();
