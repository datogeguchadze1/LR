import { test, type Page } from "@playwright/test";
import { admin, adminCredentials, expect, newStudent, signIn } from "./fixtures";

const studentPages = [
  "/dashboard",
  "/learn",
  "/learn/javascript-fundamentals",
  "/learn/javascript-fundamentals/control-flow",
  "/learn/functions-scope-closures/closures",
  "/learn/algorithms-data-structures/elementary-sorting",
  "/learn/objects-prototypes-oop/iterators-and-generators",
  "/docs",
  "/playground",
  "/projects",
  "/learn/projects",
  "/learn/projects/todo-api",
  "/learn/projects/react-expense-tracker",
  "/learn/projects/sql-shop-dashboard",
  "/exams",
  "/exams/closures-quick-quiz",
  "/notes",
  "/bookmarks",
  "/settings",
];

/** The Python, C# and SQL pages have tests of their own, so that no single test runs into the time limit. */
const languagePages = {
  sql: [
    "/learn/sql",
    "/learn/sql/sql-first-queries",
    "/learn/sql/sql-filtering",
    "/learn/sql/sql-aggregation",
    "/learn/sql/sql-joins",
    "/learn/sql/sql-subqueries",
    "/learn/sql/sql-window-functions",
    "/learn/sql/sql-tables-and-constraints",
    "/learn/sql/sql-changing-data",
    "/learn/sql/sql-indexes",
    "/learn/sql/sql-transactions",
  ],
  "python-fundamentals": [
    "/learn/python-fundamentals",
    "/learn/python-fundamentals/python-variables",
    "/learn/python-fundamentals/python-strings",
    "/learn/python-fundamentals/python-control-flow",
    "/learn/python-fundamentals/python-lists-and-tuples",
    "/learn/python-fundamentals/python-dicts-and-sets",
    "/learn/python-fundamentals/python-functions",
    "/learn/python-fundamentals/python-comprehensions",
    "/learn/python-fundamentals/python-errors",
    "/learn/python-fundamentals/python-modules",
    "/learn/python-fundamentals/python-classes",
  ],
  "python-advanced": [
    "/learn/python-advanced",
    "/learn/python-advanced/python-iterators-and-generators",
    "/learn/python-advanced/python-decorators",
    "/learn/python-advanced/python-context-managers",
    "/learn/python-advanced/python-type-hints",
    "/learn/python-advanced/python-dataclasses",
    "/learn/python-advanced/python-async",
    "/learn/python-advanced/python-testing",
    "/learn/python-advanced/python-files-and-data-formats",
  ],
  "python-data": [
    "/learn/python-data",
    "/learn/python-data/python-numpy-arrays",
    "/learn/python-data/python-numpy-calculations",
    "/learn/python-data/python-pandas-basics",
    "/learn/python-data/python-pandas-cleaning",
    "/learn/python-data/python-pandas-grouping",
    "/learn/python-data/python-data-project",
  ],
  "csharp-fundamentals": [
    "/learn/csharp-fundamentals",
    "/learn/csharp-fundamentals/csharp-variables",
    "/learn/csharp-fundamentals/csharp-strings",
    "/learn/csharp-fundamentals/csharp-control-flow",
    "/learn/csharp-fundamentals/csharp-arrays-and-lists",
    "/learn/csharp-fundamentals/csharp-dictionaries-and-sets",
    "/learn/csharp-fundamentals/csharp-methods",
    "/learn/csharp-fundamentals/csharp-classes",
    "/learn/csharp-fundamentals/csharp-exceptions",
    "/learn/csharp-fundamentals/csharp-null-safety",
    "/learn/csharp-fundamentals/csharp-projects-and-packages",
  ],
  "csharp-advanced": [
    "/learn/csharp-advanced",
    "/learn/csharp-advanced/csharp-inheritance-and-interfaces",
    "/learn/csharp-advanced/csharp-structs-and-records",
    "/learn/csharp-advanced/csharp-generics",
    "/learn/csharp-advanced/csharp-delegates-and-events",
    "/learn/csharp-advanced/csharp-linq",
    "/learn/csharp-advanced/csharp-linq-grouping",
    "/learn/csharp-advanced/csharp-pattern-matching",
    "/learn/csharp-advanced/csharp-async",
  ],
  "csharp-applications": [
    "/learn/csharp-applications",
    "/learn/csharp-applications/csharp-files-and-json",
    "/learn/csharp-applications/csharp-testing",
    "/learn/csharp-applications/csharp-dependency-injection",
    "/learn/csharp-applications/csharp-web-apis",
    "/learn/csharp-applications/csharp-databases",
    "/learn/csharp-applications/csharp-project",
  ],
};

/** Every page must fit a 360px wide screen without sideways scrolling. */
async function expectPagesToFit(page: Page, paths: string[]) {
  const width = page.viewportSize()!.width;
  expect(width).toBe(360);
  for (const path of paths) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await page.waitForTimeout(300);
    const content = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(content, `${path} is ${content}px wide`).toBeLessThanOrEqual(width);
  }
}

async function useLocale(page: Page, locale: string) {
  const url = test.info().project.use.baseURL!;
  await page.context().addCookies([{ name: "cc-locale", value: locale, url }]);
}

test.describe("mobile layout", () => {
  for (const locale of ["en", "ka"]) {
    test(`public and student pages fit the screen (${locale})`, async ({ page }) => {
      await useLocale(page, locale);
      await expectPagesToFit(page, [
        "/",
        "/login",
        "/learn",
        "/learn/javascript-fundamentals",
        "/learn/functions-scope-closures/closures",
        "/learn/sql/sql-joins",
      ]);
      await signIn(page, await newStudent("mobile"));
      await useLocale(page, locale);
      await expectPagesToFit(page, studentPages);
    });

    for (const [direction, pages] of Object.entries(languagePages)) {
      test(`${direction} pages fit the screen (${locale})`, async ({ page }) => {
        await signIn(page, await newStudent("mobile"));
        await useLocale(page, locale);
        await expectPagesToFit(page, pages);
      });
    }

    test(`admin pages fit the screen (${locale})`, async ({ page }) => {
      const student = await newStudent("mobile-admin");
      const { data: lesson } = await admin.from("lessons").select("id").eq("slug", "closures").single();
      await signIn(page, adminCredentials);
      await useLocale(page, locale);
      await expectPagesToFit(page, [
        "/admin",
        "/admin/users",
        `/admin/users/${student.id}`,
        "/admin/curriculum",
        `/admin/lessons/${lesson!.id}`,
        "/admin/banks",
        "/admin/banks/new",
        "/admin/exams",
        "/admin/xp",
      ]);
    });
  }

  test("the theme can be changed from the mobile menu", async ({ page }) => {
    await signIn(page, await newStudent("mobile-theme"));
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.locator("#mobile-nav").getByTitle("Dark").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator("#mobile-nav").getByTitle("Light").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("the Node.js workspace explains its fallback on phones", async ({ page }) => {
    await signIn(page, await newStudent("mobile-node"));
    await page.goto("/playground?mode=node");
    await expect(page.getByText("The Node.js workspace is not available in this browser")).toBeVisible();
  });
});
