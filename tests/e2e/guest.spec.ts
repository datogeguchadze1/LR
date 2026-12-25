import { test } from "@playwright/test";
import { expect } from "./fixtures";

const lesson = "/learn/functions-scope-closures/closures";

test.describe("guests", () => {
  test("can go from the welcome page to a lesson without an account", async ({ page }) => {
    const failed: string[] = [];
    page.on("response", (r) => {
      if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
    });
    page.on("pageerror", (e) => failed.push(e.message));
    await page.goto("/");
    await page.getByRole("link", { name: "Browse the lessons" }).click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.getByText("You are reading as a guest")).toBeVisible();
    await expect(page.locator('a[href="/learn/projects"]')).toHaveCount(0);
    await page.locator('a[href="/learn/functions-scope-closures"]').first().click();
    await page.locator(`main a[href="${lesson}"]`).first().click();
    await expect(page).toHaveURL(new RegExp(`${lesson}$`));
    await expect(page.locator(".lesson-body")).toContainText("closure");
    // Controls that need an account are not offered.
    for (const name of ["Mark as read", "Check answers", "Submit answer", "Show solution"]) {
      await expect(page.getByRole("button", { name })).toHaveCount(0);
    }
    await expect(page.getByText("Checking this answer needs an account.").first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(failed).toEqual([]);
  });

  test("can run the tests of a code exercise", async ({ page }) => {
    await page.goto(lesson);
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "Run tests" }).first().click();
    await expect(page.getByText(/\d+ of [1-9]\d* tests passed/).first()).toBeVisible();
    await expect(page.getByText("Something went wrong")).toHaveCount(0);
  });

  test("are sent to sign in everywhere else", async ({ page }) => {
    for (const path of [
      "/dashboard",
      "/docs",
      "/exams",
      "/notes",
      "/bookmarks",
      "/projects",
      "/playground",
      "/settings",
      "/admin",
      "/learn/projects",
      "/learn/projects/todo-api",
    ]) {
      await page.goto(path);
      await expect(page, path).toHaveURL(new RegExp(`/login\\?next=${encodeURIComponent(path)}$`));
    }
  });
});
