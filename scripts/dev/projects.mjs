import { chromium } from "@playwright/test";
const base = "http://localhost:3000";
const out = process.argv[2];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.text().startsWith("DEBUG")) console.log(m.text());
  if (m.type() === "error") errors.push(m.text().slice(0, 300));
});
async function login(p, email, pw) {
  await p.goto(`${base}/login`);
  await p.locator("input[name=email]").fill(email);
  await p.locator("input[name=password]").fill(pw);
  await p.locator("button[type=submit]").click();
  await p.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });
}
await login(page, "student@codecraft.local", "local-student-pass");
await page.goto(`${base}/projects`);
await page.getByRole("button", { name: "New project" }).click();
const name = `Test ${Date.now()}`;
await page.getByRole("dialog").getByLabel("Project name").fill(name);
await page.getByRole("dialog").getByRole("button", { name: "Create project" }).click();
await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/, { timeout: 60000 });
const projectUrl = page.url();
await page.locator(".monaco-editor").first().waitFor({ timeout: 60000 });
console.log(
  "created + opened:",
  await page.evaluate(() => crossOriginIsolated),
  await page.getByText("All changes saved").count(),
);

// Edit script.js and save with Ctrl+S
await page.getByRole("tree").getByRole("button", { name: "script.js" }).click();
await page.locator(".monaco-editor .view-lines").first().click();
await page.keyboard.press("Control+End");
await page.keyboard.type("\n// persisted edit 42\n");
await page.screenshot({ path: `${out}/proj-edit.png` });
await page.getByText("Unsaved changes").waitFor();
await page.waitForTimeout(800);
await page.getByRole("button", { name: "Save", exact: true }).click();
await page.getByText("All changes saved").waitFor({ timeout: 30000 });
console.log("saved");
await page.reload();
await page.locator(".monaco-editor").first().waitFor({ timeout: 60000 });
await page.getByRole("tree").getByRole("button", { name: "script.js" }).click();
await page.waitForFunction(
  () =>
    document
      .querySelector(".monaco-editor .view-lines")
      ?.textContent.replace(/\u00a0/g, " ")
      .includes("persisted edit 42"),
  null,
  { timeout: 20000 },
);
console.log("persisted after reload");

// Export ZIP
const [download] = await Promise.all([
  page.waitForEvent("download"),
  page.getByRole("button", { name: "Export ZIP" }).click(),
]);
const zipPath = `${out}/export.zip`;
await download.saveAs(zipPath);
console.log("exported:", download.suggestedFilename());

// Import that ZIP as a new project
await page.goto(`${base}/projects`);
await page.locator("input[type=file]").setInputFiles(zipPath);
await page.waitForURL((u) => /\/projects\/[0-9a-f-]{36}$/.test(u.pathname) && u.href !== projectUrl, {
  timeout: 60000,
});
await page.locator(".monaco-editor").first().waitFor({ timeout: 60000 });
await page.getByRole("tree").getByRole("button", { name: "script.js" }).click();
await page.waitForFunction(
  () =>
    document
      .querySelector(".monaco-editor .view-lines")
      ?.textContent.replace(/\u00a0/g, " ")
      .includes("persisted edit 42"),
  null,
  { timeout: 20000 },
);
console.log("imported zip contains the edit");

// Another student cannot open the project
const other = await (await browser.newContext()).newPage();
await login(other, "other@codecraft.local", "other-student-pass");
const res = await other.goto(projectUrl);
console.log("other student status:", res.status());
console.log("errors", JSON.stringify(errors));
await browser.close();
