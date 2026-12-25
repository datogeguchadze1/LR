import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { test } from "@playwright/test";
import { admin, expect, newStudent, signIn, xpTotal } from "./fixtures";

test.describe("student journeys", () => {
  test("1. public visitor sees the welcome page and cannot open private pages", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("JavaScript");
    await expect(page.getByRole("heading", { name: "The roadmap" })).toBeVisible();
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("TypeScript exercises are type-checked and compiled in the browser", async ({ page }) => {
    const student = await newStudent("typescript");
    await signIn(page, student);
    await page.goto("/learn/typescript/ts-basics");

    // Until the page is ready, editors cannot be typed in.
    const html = await (await page.request.get("/learn/typescript/ts-basics")).text();
    expect(html).toMatch(/<textarea[^>]*readonly/i);

    // The first run explains that the compiler is being loaded.
    await page.route("**/vendor/monaco/vs/loader.js", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      await route.continue();
    });
    const notice = page.getByText("Loading the compiler.");

    // A snippet with a type error reports it and still runs.
    const snippet = page.locator("figure", { hasText: "error.ts" });
    await snippet.getByRole("button", { name: "Run" }).click();
    await expect(notice).toBeVisible();
    await expect(snippet.getByRole("log")).toContainText("Mail to nino@mail.ge", { timeout: 60_000 });
    await expect(snippet.getByRole("log")).toContainText("Line 4: 'user.email' is possibly 'undefined'");
    await expect(notice).toHaveCount(0);

    const ex = page.locator("#exercise-ts-annotate-total");
    const body = `  let sum = 0;
  for (const price of prices) sum += price;
  return Math.max(0, sum - discount);
}`;

    // The result is right, but any accepts everything: the type tests fail.
    await ex.getByLabel("Code editor").fill(`function total(prices: any, discount: any = 0) {\n${body}`);
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText("4 of 5 tests passed")).toBeVisible();
    await expect(ex.getByText("TypeScript should reject this line")).toBeVisible();

    await ex
      .getByLabel("Code editor")
      .fill(`function total(prices: number[], discount = 0): number {\n${body}`);
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText("5 of 5 tests passed")).toBeVisible();
    await expect(ex.getByText(/\+\d+ XP/)).toBeVisible();
  });

  test("Python snippets and exercises run in the sandbox", async ({ page }) => {
    const student = await newStudent("python");
    await signIn(page, student);
    await page.goto("/learn/python-fundamentals/python-variables");

    const snippet = page.locator("figure", { hasText: "price.py" });
    await snippet.getByRole("button", { name: "Run" }).click();
    await expect(snippet.getByRole("log")).toContainText("60", { timeout: 30_000 });

    const ex = page.locator("#exercise-py-receipt");
    const run = async (code: string) => {
      await ex.getByLabel("Code editor").fill(code);
      await ex.getByRole("button", { name: "Run tests" }).click();
    };

    // An error is shown the way Python shows it.
    await run("total = 1\nprint(totl)");
    await expect(ex.getByRole("log")).toContainText('File "main.py", line 2');

    // An endless loop is stopped, and Python starts again for the next run.
    await run("while True:\n    pass");
    await expect(ex.getByText("Execution stopped after 8 seconds")).toBeVisible();

    // The code cannot reach the application.
    await run(`import js
print("origin", js.location.origin)
try:
    print(js.indexedDB.open("x"))
except Exception as error:
    print("blocked", type(error).__name__)`);
    await expect(ex.getByRole("log")).toContainText("origin null", { timeout: 60_000 });
    await expect(ex.getByRole("log")).toContainText("blocked");

    const file = "src/content/directions/17-python-fundamentals/lessons/python-variables/exercises.yaml";
    const { solution } = parse(readFileSync(file, "utf8"))[0].en as { solution: string };
    await run(solution);
    await expect(ex.getByText("3 of 3 tests passed")).toBeVisible();
    await expect(ex.getByText(/\+\d+ XP/)).toBeVisible();

    // The editor indents Python after a colon by four spaces.
    const editor = ex.getByLabel("Code editor");
    await editor.fill("");
    await editor.pressSequentially("if x:\npass");
    await expect(editor).toHaveValue("if x:\n    pass");
  });

  test("C# snippets and exercises run in the sandbox", async ({ page }) => {
    test.setTimeout(180_000);
    const student = await newStudent("csharp");
    await signIn(page, student);
    await page.goto("/learn/csharp-fundamentals/csharp-variables");

    const snippet = page.locator("figure", { hasText: "money.cs" });
    await snippet.getByRole("button", { name: "Run" }).click();
    await expect(snippet.getByText("Loading C#.")).toBeVisible();
    await expect(snippet.getByRole("log")).toContainText("59.70", { timeout: 60_000 });

    const ex = page.locator("#exercise-cs-receipt");
    const run = async (code: string) => {
      await ex.getByLabel("Code editor").fill(code);
      await ex.getByRole("button", { name: "Run tests" }).click();
    };

    // An error is shown the way the compiler shows it.
    await run('Console.WriteLine("a");\nint x = "b";');
    await expect(ex.getByRole("log")).toContainText("Program.cs(2,9): error CS0029");

    // An endless loop is stopped, and C# starts again for the next run.
    await run("while (true) { }");
    await expect(ex.getByText("Execution stopped after 8 seconds")).toBeVisible({ timeout: 30_000 });

    const file = "src/content/directions/20-csharp-fundamentals/lessons/csharp-variables/exercises.yaml";
    const { solution } = parse(readFileSync(file, "utf8"))[0].en as { solution: string };
    await run(solution);
    await expect(ex.getByText("3 of 3 tests passed")).toBeVisible({ timeout: 60_000 });
    await expect(ex.getByText(/\+\d+ XP/)).toBeVisible();

    // The editor indents C# after a brace by four spaces.
    const editor = ex.getByLabel("Code editor");
    await editor.fill("");
    await editor.pressSequentially("if (x) {\ny();");
    await expect(editor).toHaveValue("if (x) {\n    y();");
  });

  test("React exercises run in the sandbox with a preview", async ({ page }) => {
    const student = await newStudent("react");
    await signIn(page, student);
    await page.goto("/learn/react/components-and-jsx");

    const example = page.locator("figure", { hasText: "list.jsx" });
    await example.getByRole("button", { name: "Run" }).click();
    const preview = example.frameLocator("iframe");
    await expect(preview.getByRole("listitem")).toHaveCount(2, { timeout: 60_000 });
    await expect(example.getByTitle("Preview")).toBeVisible();

    const ex = page.locator("#exercise-react-profile-page");
    const run = async (code: string) => {
      await ex.getByLabel("Code editor").fill(code);
      await ex.getByRole("button", { name: "Run tests" }).click();
    };

    // An endless loop is stopped, and the page stays usable.
    await run("function App() { while (true) {} }");
    await expect(ex.getByText("Stopped: the code ran for 2 seconds").first()).toBeVisible();

    // The code cannot reach the application.
    await run(`function App() {
  let found = "nothing";
  try { found = document.cookie + localStorage.length + parent.document.title; } catch (e) { found = e.name; }
  return <h1>{found} {location.origin}</h1>;
}`);
    await expect(ex.frameLocator("iframe").getByRole("heading")).toHaveText("SecurityError null");

    await run("function App() { return <p>; }");
    await expect(ex.getByText(/^Line 1: /).first()).toBeVisible();

    await run(`const person = { name: "Nino Beridze", job: "Baker", city: "Kutaisi", hobbies: ["hiking", "chess", "singing"] };
export default function App() {
  return (
    <main>
      <h1>{person.name}</h1>
      <p className="job">{person.job} from {person.city}</p>
      <ul>{person.hobbies.map((h) => <li key={h}>{h}</li>)}</ul>
    </main>
  );
}`);
    await expect(ex.getByText("4 of 4 tests passed")).toBeVisible();
    await expect(ex.getByText(/\+\d+ XP/)).toBeVisible();
    await expect(ex.frameLocator("iframe").getByRole("heading")).toHaveText("Nino Beridze");
    // The preview is as high as its content, also while it is below the visible part of the page.
    await expect.poll(async () => (await ex.locator("iframe").boundingBox())?.height).toBeGreaterThan(150);
  });

  test("React exercises can type into fields and send forms", async ({ page }) => {
    const student = await newStudent("forms");
    await signIn(page, student);
    await page.goto("/learn/react/react-events-and-forms");
    const ex = page.locator("#exercise-react-signup-form");
    const file = "src/content/directions/15-react/lessons/react-events-and-forms/exercises.yaml";
    const { solution } = parse(readFileSync(file, "utf8"))[0].en as { solution: string };
    await ex.getByLabel("Code editor").fill(solution);
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText("4 of 4 tests passed")).toBeVisible({ timeout: 60_000 });

    const preview = ex.frameLocator("iframe");
    await preview.getByLabel("Name").fill("Nino");
    await preview.getByLabel("Password").fill("secret12");
    await preview.getByLabel("Password").press("Enter");
    await expect(preview.getByText("Welcome, Nino!")).toBeVisible();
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

test.describe("times", () => {
  test.use({ timezoneId: "Pacific/Auckland" });

  test("the project list shows local time without a hydration error", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    const student = await newStudent("timezone");
    const { error } = await admin
      .from("projects")
      .insert({ user_id: student.id, name: "Clock", kind: "browser" });
    expect(error).toBeNull();
    const { data } = await admin.from("projects").select("updated_at").eq("user_id", student.id).single();
    await signIn(page, student, "/projects");
    const local = new Intl.DateTimeFormat("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Pacific/Auckland",
    }).format(new Date(data!.updated_at));
    await expect(page.getByText(local)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test("the Variables lesson works in English and Georgian", async ({ page }) => {
  await signIn(page, await newStudent("variables"));
  await page.goto("/learn/javascript-fundamentals/variables");
  await expect(page.getByRole("heading", { level: 1, name: "Variables and Values" })).toBeVisible();

  const coding = page.locator("#exercise-variables-order-summary");
  await coding.getByLabel("Code editor").fill(`function orderSummary(item, price, quantity) {
  const total = price * quantity;
  return \`\${quantity} x \${item} = \${total}\`;
}`);
  await coding.getByRole("button", { name: "Run tests" }).click();
  await expect(coding.getByText("3 of 3 tests passed")).toBeVisible();

  const kc = page.locator("section", { has: page.getByRole("heading", { name: "Knowledge check" }) });
  await kc.getByLabel("const", { exact: true }).check();
  await kc.getByLabel("Program output").fill("undefined\nstring");
  await kc.getByLabel("A ReferenceError is thrown").check();
  await kc.getByLabel("False").check();
  for (const type of ["string", "boolean", "undefined"]) await kc.getByLabel(type, { exact: true }).check();
  await kc.getByRole("button", { name: "Check answers" }).click();
  await expect(kc.getByText("100% correct")).toBeVisible();

  const { hostname } = new URL(page.url());
  await page.context().addCookies([{ name: "cc-locale", value: "ka", domain: hostname, path: "/" }]);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "ცვლადები და მნიშვნელობები" })).toBeVisible();
});

test("the Operators and Control Flow lesson can be completed", async ({ page }) => {
  await signIn(page, await newStudent("control-flow"));
  await page.goto("/learn/javascript-fundamentals/control-flow");
  await expect(page.getByRole("heading", { level: 1, name: "Operators and Control Flow" })).toBeVisible();

  const solve = async (slug: string, code: string, result: string) => {
    const ex = page.locator(`#exercise-${slug}`);
    await ex.getByLabel("Code editor").fill(code);
    await ex.getByRole("button", { name: "Run tests" }).click();
    await expect(ex.getByText(result)).toBeVisible();
  };
  await solve(
    "control-flow-ticket-price",
    "function ticketPrice(age, isStudent) { return age < 7 ? 0 : isStudent || age >= 65 ? 5 : 10; }",
    "4 of 4 tests passed",
  );
  await solve(
    "control-flow-sum-even",
    "function sumEven(numbers) { let s = 0; for (const n of numbers) if (n % 2 === 0) s += n; return s; }",
    "3 of 3 tests passed",
  );

  const blanks = page.locator("#exercise-control-flow-complete-loop");
  await blanks.locator("input").nth(0).fill("<=");
  await blanks.locator("input").nth(1).fill("++");
  await blanks.getByRole("button", { name: "Submit answer" }).click();
  await expect(blanks.getByText("Not passed yet")).toHaveCount(0);

  const kc = page.locator("section", { has: page.getByRole("heading", { name: "Knowledge check" }) });
  await kc.getByLabel("It does not convert the types before comparing").check();
  for (const value of ["0", "an empty string", "null"]) await kc.getByLabel(value, { exact: true }).check();
  await kc.getByLabel("True").check();
  await kc.getByLabel("Program output").fill("small\nmedium");
  await kc.getByLabel("2", { exact: true }).check();
  await kc.getByRole("button", { name: "Check answers" }).click();
  await expect(kc.getByText("100% correct")).toBeVisible();

  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(page.getByText("Lesson completed").first()).toBeVisible();
});
