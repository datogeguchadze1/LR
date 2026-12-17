import { chromium } from "@playwright/test";
const base = "http://localhost:3000";
const out = process.argv[2];
const browser = await chromium.launch();
const errors = [];
async function session(email, pw) {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
  await page.goto(`${base}/login`);
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(pw);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });
  return page;
}
const page = await session("student@codecraft.local", "local-student-pass");
await page.goto(`${base}/learn/functions-scope-closures/closures`);
await page.getByRole("button", { name: "New note for this lesson" }).first().click();
await page.waitForURL(/\/notes\/[0-9a-f-]{36}$/, { timeout: 60000 });
const noteUrl = page.url();
const unique = `zebraword${Date.now()}`;
await page.getByLabel("Note title").fill("Closure memory notes");
await page.getByRole("textbox", { name: "Notes" }).click();
await page.keyboard.type(`Closures keep the ${unique} binding alive.`);
await page.getByText(/^Saved \d/).waitFor({ timeout: 20000 });
console.log("autosaved");
await page.getByLabel("Tags").fill("memory, closures");
await page.getByLabel("Tags").blur();
await page.waitForTimeout(1500);
await page.reload();
await page.getByText(unique).waitFor({ timeout: 20000 });
console.log("note persisted, tags:", await page.getByLabel("Tags").inputValue());
await page.screenshot({ path: `${out}/note.png` });

await page.goto(`${base}/learn/functions-scope-closures/closures`);
if (await page.getByRole("button", { name: "Bookmarked" }).count()) {
  await page.getByRole("button", { name: "Bookmarked" }).click();
  await page.getByRole("button", { name: "Bookmark", exact: true }).waitFor();
}
await page.getByRole("button", { name: "Bookmark", exact: true }).click();
await page.getByRole("button", { name: "Bookmarked" }).waitFor();
await page.goto(`${base}/bookmarks`);
console.log("bookmark listed:", await page.getByRole("link", { name: "Closures" }).count());

await page.goto(`${base}/dashboard`, { waitUntil: "networkidle" });
await page.keyboard.press("Control+k");
await page.getByPlaceholder("Search lessons, exercises, notes and projects").fill(unique);
await page
  .getByRole("listbox", { name: "Search CodeCraft" })
  .getByRole("option")
  .first()
  .waitFor({ timeout: 20000 });
console.log(
  "search finds own note:",
  await page.getByRole("listbox", { name: "Search CodeCraft" }).getByRole("option").first().innerText(),
);
await page.getByPlaceholder("Search lessons, exercises, notes and projects").fill("lexical environment");
await page.getByRole("group", { name: "Lessons" }).waitFor({ timeout: 20000 });
console.log(
  "search finds lesson:",
  (await page.getByRole("group", { name: "Lessons" }).getByRole("option").first().innerText()).split("\n")[0],
);
await page.screenshot({ path: `${out}/search.png` });

const other = await session("other@codecraft.local", "other-student-pass");
await other.waitForLoadState("networkidle");
await other.keyboard.press("Control+k");
await other.getByPlaceholder("Search lessons, exercises, notes and projects").fill(unique);
await other.getByText(/No results/).waitFor({ timeout: 20000 });
console.log("other student search: no results");
console.log("other student note url status:", (await other.goto(noteUrl)).status());
console.log("errors", JSON.stringify(errors));
await browser.close();
