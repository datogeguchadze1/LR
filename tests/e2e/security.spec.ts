import AxeBuilder from "@axe-core/playwright";
import { test } from "@playwright/test";
import { expect, newStudent, signIn } from "./fixtures";

test.describe("access control", () => {
  test("students cannot open admin pages", async ({ page }) => {
    await signIn(page, await newStudent("intruder"));
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("a student cannot open another student's project or note", async ({ browser }) => {
    const ownerPage = await (await browser.newContext()).newPage();
    await signIn(ownerPage, await newStudent("owner"));
    await ownerPage.goto("/learn/functions-scope-closures/closures");
    await ownerPage.getByRole("button", { name: "New note for this lesson" }).first().click();
    await ownerPage.waitForURL(/\/notes\//);
    const noteUrl = ownerPage.url();

    const otherPage = await (await browser.newContext()).newPage();
    await signIn(otherPage, await newStudent("other"));
    const response = await otherPage.goto(noteUrl);
    expect(response?.status()).toBe(404);
  });

  test("the secret key never reaches the browser", async ({ page }) => {
    const scripts: string[] = [];
    page.on("response", async (res) => {
      if (res.url().endsWith(".js")) scripts.push(await res.text().catch(() => ""));
    });
    await signIn(page, await newStudent("bundle"));
    await page.goto("/playground");
    await page.waitForLoadState("networkidle");
    const secret = process.env.SUPABASE_SECRET_KEY!;
    expect(secret.length).toBeGreaterThan(10);
    // supabase-js contains the literal prefix "sb_secret_" to warn about misuse, so check the value itself.
    expect(scripts.some((s) => s.includes(secret))).toBe(false);
  });
});

test.describe("accessibility", () => {
  for (const path of ["/", "/login"]) {
    test(`no serious axe violations on ${path}`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag22aa"]).analyze();
      expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    });
  }

  for (const [path, theme] of [
    ["/dashboard", "light"],
    ["/learn/functions-scope-closures/closures", "light"],
    ["/learn/functions-scope-closures/closures", "dark"],
    ["/notes", "light"],
    ["/settings", "dark"],
  ] as const) {
    test(`no serious axe violations on ${path} (${theme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await signIn(page, await newStudent("a11y"));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .exclude("nextjs-portal")
        .analyze();
      expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
    });
  }

  test("keyboard users can reach the main content and the navigation", async ({ page }) => {
    await signIn(page, await newStudent("keyboard"));
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });
});
