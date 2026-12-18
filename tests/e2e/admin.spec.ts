import { test } from "@playwright/test";
import { adminCredentials, expect, newStudent, signIn } from "./fixtures";

test.describe("admin journeys", () => {
  test("12-13, 15. create a student, reset the password, suspend and reactivate the account", async ({
    page,
    browser,
  }) => {
    const email = `manual${Date.now()}@example.test`;
    const freshPage = async () => (await browser.newContext()).newPage();
    const attempt = async (password: string, message: RegExp) => {
      const p = await freshPage();
      await p.goto("/login");
      await p.locator("input[name=email]").fill(email);
      await p.locator("input[name=password]").fill(password);
      await p.locator("button[type=submit]").click();
      await expect(p.getByText(message).first()).toBeVisible();
    };

    await signIn(page, adminCredentials);
    await page.goto("/admin/users");
    await expect(page.getByRole("button", { name: /invite/i })).toHaveCount(0);
    await page.getByRole("button", { name: "Create student" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Email address").fill(email);
    await dialog.getByLabel("Display name").fill("Manual E2E");
    await dialog.getByRole("button", { name: "Create student" }).click();
    await expect(page.getByText("Student created.")).toBeVisible();
    const first = await page.getByTestId("issued-password").innerText();
    await signIn(await freshPage(), { email, password: first });

    await page.goto(`/admin/users?q=${encodeURIComponent(email)}`);
    await page.getByRole("link", { name: "Manual E2E" }).click();
    await page.getByRole("button", { name: "Reset password" }).click();
    await dialog.getByRole("button", { name: "Reset password" }).click();
    await expect(page.getByText("New password created.")).toBeVisible();
    const second = await page.getByTestId("issued-password").innerText();
    expect(second).not.toBe(first);
    await attempt(first, /incorrect/i);
    await signIn(await freshPage(), { email, password: second });

    await page.getByRole("button", { name: "Suspend account" }).click();
    await dialog.getByRole("button", { name: "Suspend account" }).click();
    await expect(page.getByText("Suspended", { exact: true }).first()).toBeVisible();
    await attempt(second, /suspended/i);

    await page.getByRole("button", { name: "Reactivate account" }).click();
    await dialog.getByRole("button", { name: "Reactivate account" }).click();
    await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();
    await signIn(await freshPage(), { email, password: second });
  });

  test("14. create and publish a lesson that students can read", async ({ page, browser }) => {
    const tag = Date.now().toString(36);
    await signIn(page, adminCredentials);
    await page.goto("/admin/curriculum");
    const dialog = page.getByRole("dialog");
    await page.getByRole("button", { name: "New direction" }).click();
    await dialog.getByLabel("Slug").fill(`e2e-${tag}`);
    await dialog.getByLabel("Title (English)").fill(`E2E Direction ${tag}`);
    await dialog.getByRole("button", { name: "Save" }).click();
    const row = page.locator("li", { hasText: `E2E Direction ${tag}` }).first();
    await row.getByRole("button", { name: "New module" }).click();
    await dialog.getByLabel("Slug").fill("m");
    await dialog.getByLabel("Title (English)").fill(`Module ${tag}`);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText(`Module ${tag}`)).toBeVisible();
    await row.getByRole("button", { name: "New topic" }).click();
    await dialog.getByLabel("Slug").fill("t");
    await dialog.getByLabel("Title (English)").fill(`Topic ${tag}`);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(row.getByText(`Topic ${tag}`)).toBeVisible();
    await row.getByRole("button", { name: "New lesson" }).click();
    await dialog.getByLabel("Slug").fill(`e2e-lesson-${tag}`);
    await dialog.getByLabel("Title (English)").fill(`E2E Lesson ${tag}`);
    await dialog.getByRole("button", { name: "Save" }).click();
    await page.waitForURL(/\/admin\/lessons\//);
    await page.getByLabel("Add block").selectOption("paragraph");
    await page.getByRole("button", { name: "Add block" }).click();
    await page.getByLabel("Text").last().fill(`Published by e2e ${tag}.`);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await dialog.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByText("Published.")).toBeVisible();

    await page.goto("/admin/curriculum");
    const tree = page.locator("li", { hasText: `E2E Direction ${tag}` }).first();
    while (await tree.getByRole("button", { name: "Publish", exact: true }).count()) {
      await tree.getByRole("button", { name: "Publish", exact: true }).first().click();
      await page.waitForTimeout(1000);
    }

    const studentPage = await (await browser.newContext()).newPage();
    await signIn(studentPage, await newStudent("reader"));
    await studentPage.goto(`/learn/e2e-${tag}/e2e-lesson-${tag}`);
    await expect(studentPage.getByText(`Published by e2e ${tag}.`)).toBeVisible();
  });
});
