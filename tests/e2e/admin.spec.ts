import { test } from "@playwright/test";
import { adminCredentials, expect, latestEmailLink, newStudent, signIn } from "./fixtures";

test.describe("admin journeys", () => {
  test("12-13, 15. create and invite students, suspend and reactivate an account", async ({
    page,
    browser,
  }) => {
    const stamp = Date.now();
    await signIn(page, adminCredentials);
    await page.goto("/admin/users");

    await page.getByRole("button", { name: "Create student" }).click();
    await page.getByRole("dialog").getByLabel("Email address").fill(`manual${stamp}@example.test`);
    await page.getByRole("dialog").getByLabel("Display name").fill("Manual E2E");
    await page.getByRole("dialog").getByRole("button", { name: "Create student" }).click();
    await expect(page.getByText(/Student created/)).toBeVisible();
    expect((await latestEmailLink(`manual${stamp}@example.test`)).subject).toContain("password");

    const invitee = `invitee${stamp}@example.test`;
    await page.getByRole("button", { name: "Invite student" }).click();
    await page.getByRole("dialog").getByLabel("Email address").fill(invitee);
    await page.getByRole("dialog").getByLabel("Display name").fill("Invited E2E");
    await page.getByRole("dialog").getByRole("button", { name: "Invite student" }).click();
    await expect(page.getByText("Invitation sent.")).toBeVisible();

    const studentPage = await (await browser.newContext()).newPage();
    await studentPage.goto((await latestEmailLink(invitee)).href);
    await studentPage.waitForURL(/\/auth\/set-password/);
    await studentPage.getByLabel("New password").fill("e2e-invited-pass");
    await studentPage.getByLabel("Confirm password").fill("e2e-invited-pass");
    await studentPage.getByRole("button", { name: "Save password" }).click();
    await studentPage.waitForURL(/\/dashboard/);

    await page.goto(`/admin/users?q=${encodeURIComponent(invitee)}`);
    await page.getByRole("link", { name: "Invited E2E" }).click();
    await page.getByRole("button", { name: "Suspend account" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Suspend account" }).click();
    await expect(page.getByText("Suspended", { exact: true }).first()).toBeVisible();

    const blocked = await (await browser.newContext()).newPage();
    await blocked.goto("/login");
    await blocked.locator("input[name=email]").fill(invitee);
    await blocked.locator("input[name=password]").fill("e2e-invited-pass");
    await blocked.locator("button[type=submit]").click();
    await expect(blocked.getByText(/suspended/i).first()).toBeVisible();

    await page.getByRole("button", { name: "Reactivate account" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Reactivate account" }).click();
    await expect(page.getByText("Active", { exact: true }).first()).toBeVisible();
    const again = await (await browser.newContext()).newPage();
    await signIn(again, { email: invitee, password: "e2e-invited-pass" });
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
