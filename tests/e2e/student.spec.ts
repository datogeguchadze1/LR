import { test } from "@playwright/test";
import { expect, newStudent, signIn, xpTotal } from "./fixtures";

test.describe("student journeys", () => {
  test("1. public visitor sees the welcome page and cannot open private pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("JavaScript");
    await expect(page.getByRole("heading", { name: "The roadmap" })).toBeVisible();
    await page.goto("/learn");
    await expect(page).toHaveURL(/\/login\?next=%2Flearn/);
  });

  test("2-6. sign in, read a lesson, pass the knowledge check and an exercise, earn XP once", async ({
    page,
  }) => {
    const student = await newStudent("learner");
    await signIn(page, student);
    await page.goto("/learn/functions-scope-closures/closures");
    await expect(page.getByRole("heading", { level: 1, name: "Closures" })).toBeVisible();

    const kc = page.locator("section", { has: page.getByRole("heading", { name: "Knowledge check" }) });
    await kc.getByLabel("In the environment where the function was defined, then outward").check();
    await kc.getByLabel("True").check();
    await kc.getByLabel("Program output").fill("2\n2");
    for (const label of [
      "Removing event listeners when their element is removed",
      "Clearing intervals that are no longer needed",
      "Copying only the needed field into a small variable before creating a callback",
    ]) {
      await kc.getByLabel(label).check();
    }
    await kc.getByRole("button", { name: "Check answers" }).click();
    await expect(kc.getByText("100% correct")).toBeVisible();

    const ex = page.locator("#exercise-closures-make-counter");
    await ex.getByLabel("Code editor").fill(`function makeCounter(start = 0, step = 1) {
  let current = start;
  return {
    increment() { current += step; return current; },
    decrement() { current -= step; return current; },
    reset() { current = start; return current; },
    value() { return current; },
  };
}`);
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText("5 of 5 tests passed")).toBeVisible();
    await expect(ex.getByText("+24 XP")).toBeVisible();

    await page.getByRole("button", { name: "Mark as read" }).click();
    await expect(page.getByText("Lesson completed").first()).toBeVisible();
    const afterFirst = await xpTotal(student.id);
    expect(afterFirst).toBe(29); // 20 + 4 bonus + 5 lesson

    // Re-running the passed exercise awards nothing more.
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText("5 of 5 tests passed")).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await xpTotal(student.id)).toBe(afterFirst);
  });

  test("7. take an exam with server-side grading and see the result", async ({ page }) => {
    const student = await newStudent("examinee");
    await signIn(page, student);
    await page.goto("/exams/closures-quick-quiz");
    await page.getByRole("button", { name: "Start exam" }).click();
    await page.waitForURL(/\/attempt\//);
    for (const fieldset of await page.locator("fieldset").all()) {
      const output = fieldset.locator("textarea");
      if (await output.count()) await output.fill("2\n2");
      else await fieldset.locator("input").first().check();
    }
    await page.getByRole("button", { name: "Submit exam" }).first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Submit exam" }).click();
    await expect(page.getByText(/of 4 correct/)).toBeVisible();
    await page.goto("/exams/closures-quick-quiz");
    await expect(page.getByRole("heading", { name: "Attempt history" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Result" })).toBeVisible();
  });

  test("8-9. create a note with autosave and bookmark a lesson", async ({ page }) => {
    const student = await newStudent("notes");
    await signIn(page, student);
    await page.goto("/learn/functions-scope-closures/closures");
    await page.getByRole("button", { name: "New note for this lesson" }).first().click();
    await page.waitForURL(/\/notes\/[0-9a-f-]{36}$/);
    const word = `e2eword${Date.now()}`;
    await page.getByLabel("Note title").fill("E2E note");
    await page.getByRole("textbox", { name: "Notes" }).click();
    await page.keyboard.type(`Remember ${word}.`);
    await expect(page.getByText(/^Saved \d/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(word)).toBeVisible();

    await page.goto("/learn/functions-scope-closures/closures");
    await page.getByRole("button", { name: "Bookmark", exact: true }).click();
    await expect(page.getByRole("button", { name: "Bookmarked" })).toBeVisible();
    await page.goto("/bookmarks");
    await expect(page.getByRole("link", { name: "Closures" })).toBeVisible();
  });

  test("10-11. create a project, save it manually and export a ZIP", async ({ page }) => {
    const student = await newStudent("projects");
    await signIn(page, student);
    await page.goto("/projects");
    await page.getByRole("button", { name: "New project" }).click();
    await page.getByRole("dialog").getByLabel("Project name").fill("E2E project");
    await page.getByRole("dialog").getByRole("button", { name: "Create project" }).click();
    await page.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
    expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
    await page.getByRole("tree").getByRole("button", { name: "script.js" }).click();
    await page.locator(".monaco-editor .view-lines").first().click();
    await page.keyboard.press("Control+End");
    await page.keyboard.type("\n// saved by e2e\n");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await page.keyboard.press("Control+s");
    await expect(page.getByText("All changes saved")).toBeVisible();
    await page.reload();
    await page.getByRole("tree").getByRole("button", { name: "script.js" }).click();
    await expect
      .poll(() => page.locator(".monaco-editor .view-lines").first().textContent())
      .toContain("saved by e2e".replace(/ /g, "\u00a0"));
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export ZIP" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("E2E-project.zip");
  });
});
