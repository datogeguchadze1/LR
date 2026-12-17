import { chromium } from "@playwright/test";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
const base = "http://localhost:3000";
const tag = Date.now().toString(36);
const browser = await chromium.launch();
const errors = [];
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
page.on("pageerror", (e) => errors.push(String(e)));
page.on("dialog", (d) => d.accept());
const log = (...a) => console.log(...a);
const dialog = () => page.getByRole("dialog");

await page.goto(`${base}/login`);
await page.locator("input[name=email]").fill(process.env.ADMIN_EMAIL);
await page.locator("input[name=password]").fill(process.env.ADMIN_PASSWORD);
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });

await page.goto(`${base}/admin/curriculum`);
await page.getByRole("button", { name: "New direction" }).click();
await dialog().getByLabel("Slug").fill(`cms-${tag}`);
await dialog().getByLabel("Title (English)").fill(`CMS Direction ${tag}`);
await dialog().getByLabel("Title (Georgian)").fill(`CMS მიმართულება ${tag}`);
await dialog().getByRole("button", { name: "Save" }).click();
await page.getByText(`CMS Direction ${tag}`).waitFor();
const dirRow = page.locator("li", { hasText: `CMS Direction ${tag}` }).first();
await dirRow.getByRole("button", { name: "New module" }).click();
await dialog().getByLabel("Slug").fill("basics");
await dialog().getByLabel("Title (English)").fill("Basics");
await dialog().getByRole("button", { name: "Save" }).click();
await dirRow.getByText("Basics", { exact: true }).waitFor();
await dirRow.getByRole("button", { name: "New topic" }).click();
await dialog().getByLabel("Slug").fill("values");
await dialog().getByLabel("Title (English)").fill("Values");
await dialog().getByRole("button", { name: "Save" }).click();
await dirRow.getByText("Values", { exact: true }).waitFor();
await dirRow.getByRole("button", { name: "New lesson" }).click();
await dialog().getByLabel("Slug").fill(`cms-lesson-${tag}`);
await dialog().getByLabel("Title (English)").fill(`CMS Lesson ${tag}`);
await dialog().getByLabel("Title (Georgian)").fill(`CMS გაკვეთილი ${tag}`);
await dialog().getByRole("button", { name: "Save" }).click();
await page.waitForURL(/\/admin\/lessons\/[0-9a-f-]{36}$/, { timeout: 30000 });
log("tree created; lesson editor opened");

// Content: summary, objective, a paragraph and a code block
await page.getByLabel("Summary").fill("A lesson written in the CMS.");
await page.getByLabel("Learning objectives").fill("Write content in the CMS");
await page.getByLabel("Add block").selectOption("paragraph");
await page.getByRole("button", { name: "Add block" }).click();
await page.getByLabel("Text").last().fill(`Unique CMS text ${tag} with \`code\`.`);
await page.getByLabel("Add block").selectOption("code");
await page.getByRole("button", { name: "Add block" }).click();
await page.getByRole("textbox", { name: "Code block" }).fill("console.log(40 + 2);");
await page.getByLabel("Runnable in the browser").check();
await page.getByRole("button", { name: "Save draft" }).click();
await page.getByText("Draft saved.").waitFor({ timeout: 30000 });
await page.getByRole("button", { name: "Publish", exact: true }).click();
await dialog().getByRole("button", { name: "Publish" }).click();
await page.getByText("Published.").waitFor({ timeout: 30000 });
log("draft saved and published (EN)");

// Exercise
await page.getByRole("tab", { name: /Exercises/ }).click();
await page.getByRole("link", { name: "New exercise" }).click();
await page.waitForURL(/\/admin\/exercises\/new/);
await page.getByLabel("Slug").fill(`cms-double-${tag}`);
await page.getByLabel("Status").selectOption("published");
for (const lang of ["English", "Georgian"]) {
  await page.getByRole("tab", { name: lang }).click();
  await page.getByLabel("Title", { exact: true }).fill(lang === "English" ? "Double it" : "გააორმაგე");
  await page.getByLabel("Task description (Markdown)").fill("Write `double(n)`.");
  await page.getByLabel("Final solution code").fill("function double(n) { return n * 2; }");
  await page.getByLabel("Solution explanation (Markdown)").fill("Multiply by two.");
}
await page.getByRole("button", { name: "Add test" }).click();
await page.getByLabel("Name").fill("doubles 21");
await page.getByRole("textbox", { name: "Test code" }).fill("expect(double(21)).toBe(42);");
await page.getByRole("button", { name: "Run tests against the solution" }).click();
await page.getByText("All mandatory tests pass against the solution.").waitFor({ timeout: 20000 });
await page.getByRole("button", { name: "Save exercise" }).click();
await page.waitForURL(/\/admin\/exercises\/[0-9a-f-]{36}$/, { timeout: 30000 });
log("exercise verified and saved");

// Question bank + quiz
await page.goto(`${base}/admin/banks/new`);
await page.getByLabel("Title").fill(`Bank ${tag}`);
await page.getByLabel("Slug").fill(`bank-${tag}`);
await page.getByRole("button", { name: "New question bank" }).click();
await page.waitForURL(/\/admin\/banks\/[0-9a-f-]{36}$/);
await page.getByRole("button", { name: "New question" }).click();
await page.getByLabel("Question (English)").fill("What is 40 + 2?");
await page.getByLabel("Question (Georgian)").fill("რამდენია 40 + 2?");
await page.getByLabel("Options (English, one per line)").fill("41\n42\n43");
await page.getByLabel("Options (Georgian, one per line)").fill("41\n42\n43");
await page.getByLabel("Correct option numbers (1-based, comma separated)").fill("2");
await page.getByLabel("Explanation (English)").fill("Arithmetic.");
await page.getByRole("button", { name: "Save question" }).click();
await page.getByRole("button", { name: /What is 40 \+ 2\?/ }).waitFor({ timeout: 20000 });
await page.goto(`${base}/admin/exams/new`);
await page.getByLabel("Slug").fill(`quiz-${tag}`);
await page.getByLabel("Kind").selectOption("quick_quiz");
await page.getByLabel("Status").selectOption("published");
await page.getByLabel("Questions per attempt").fill("1");
await page.getByLabel("Title (English)").fill(`Quiz ${tag}`);
await page.getByLabel(`Bank ${tag}`).check();
await page.getByRole("button", { name: "Save exam" }).click();
await page.waitForURL(/\/admin\/exams\/[0-9a-f-]{36}$/, { timeout: 30000 });
log("bank, question and exam saved");

await page.goto(`${base}/admin/xp`);
await page.getByRole("button", { name: "Save settings" }).click();
await page.getByText("Settings saved.").waitFor({ timeout: 20000 });
log("xp settings saved");

// Publish the tree so students can see it
await page.goto(`${base}/admin/curriculum`);
const row = page.locator("li", { hasText: `CMS Direction ${tag}` }).first();
for (let i = 0; i < 4; i++) {
  const btn = row.getByRole("button", { name: "Publish", exact: true }).first();
  if (!(await btn.count())) break;
  await btn.click();
  await page.waitForTimeout(1200);
}
log("tree published");

const student = await (await browser.newContext()).newPage();
await student.goto(`${base}/login`);
await student.locator("input[name=email]").fill("student@codecraft.local");
await student.locator("input[name=password]").fill("local-student-pass");
await student.locator("button[type=submit]").click();
await student.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60000 });
await student.goto(`${base}/learn/cms-${tag}/cms-lesson-${tag}`);
await student.getByText(`Unique CMS text ${tag}`).waitFor({ timeout: 30000 });
log("student sees the published lesson");
await student.goto(`${base}/exams`);
log("student sees quiz:", await student.getByText(`Quiz ${tag}`).count());
log("errors", JSON.stringify(errors));
await browser.close();
