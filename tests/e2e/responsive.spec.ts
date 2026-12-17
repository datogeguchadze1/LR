import { test } from "@playwright/test";
import { expect, newStudent, signIn } from "./fixtures";

test.describe("mobile layout", () => {
  for (const path of [
    "/dashboard",
    "/learn",
    "/learn/functions-scope-closures/closures",
    "/settings",
    "/notes",
  ]) {
    test(`${path} fits the screen`, async ({ page }) => {
      await signIn(page, await newStudent("mobile"));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const fits = await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      );
      expect(fits).toBe(true);
    });
  }

  test("the Node.js workspace explains its fallback on phones", async ({ page }) => {
    await signIn(page, await newStudent("mobile-node"));
    await page.goto("/playground?mode=node");
    await expect(page.getByText("The Node.js workspace is not available in this browser")).toBeVisible();
  });
});
