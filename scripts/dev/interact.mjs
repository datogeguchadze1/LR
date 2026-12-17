import { chromium } from "@playwright/test";
const base = "http://localhost:3000";
const out = process.argv[2];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
const log = (...a) => console.log(...a);

await page.goto(`${base}/login?next=/learn/functions-scope-closures/closures`);
await page.getByLabel("Email address").fill("student@codecraft.local");
await page.getByLabel(/^Password$/).fill("local-student-pass");
await page.getByRole("button", { name: "Sign in" }).last().click();
await page.waitForURL((u) => u.pathname.endsWith("/closures"), { timeout: 120000 });

// 1. Runnable snippet
const greeter = page.locator("figure", { hasText: "greeter.js" });
await greeter.getByRole("button", { name: "Run" }).click();
await greeter.getByRole("log").waitFor();
log("snippet output:", (await greeter.getByRole("log").innerText()).replace(/\s+/g, " "));

// 2. Coding exercise: starter fails, solution passes
const ex = page.locator("#exercise-closures-make-counter");
await ex.getByRole("button", { name: "Run tests" }).click();
await ex.getByText(/tests passed/).waitFor();
log("starter:", await ex.getByText(/tests passed/).innerText());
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
await ex.getByText(/5 of 5 tests passed/).waitFor({ timeout: 20000 });
log("solution:", (await ex.getByText(/tests passed/).innerText()).replace(/\s+/g, " "));

// 3. Infinite loop is stopped
await ex.getByLabel("Code editor").fill("while (true) {}");
await ex.getByRole("button", { name: "Run tests" }).click();
await ex.getByText(/Execution stopped/).waitFor({ timeout: 20000 });
log("infinite loop: stopped");

// 4. Multiple choice
const mc = page.locator("#exercise-closures-what-is-captured");
await mc.getByText("2, because the closure keeps").click();
await mc.getByRole("button", { name: "Submit answer" }).click();
await mc.getByText("Correct.").waitFor();
log("mc:", (await mc.getByRole("status").first().innerText()).replace(/\s+/g, " "));

// 5. Knowledge check
const kc = page.locator("section", { has: page.getByRole("heading", { name: "Knowledge check" }) });
await kc.getByLabel("In the environment where the function was defined, then outward").check();
await kc.getByLabel("True").check();
await kc.getByLabel("Program output").fill("2\n2");
for (const o of [
  "Removing event listeners when their element is removed",
  "Clearing intervals that are no longer needed",
  "Copying only the needed field into a small variable before creating a callback",
])
  await kc.getByLabel(o).check();
await kc.getByRole("button", { name: "Check answers" }).click();
await kc.getByText(/% correct/).waitFor();
log("kc:", await kc.getByText(/% correct/).innerText());

// 6. Mark as read -> lesson completes
await page.getByRole("button", { name: "Mark as read" }).click();
await page.getByText("Lesson completed").first().waitFor({ timeout: 20000 });
log("lesson: completed");
await page.screenshot({ path: `${out}/after.png` });
log("errors", JSON.stringify(errors));
await browser.close();
