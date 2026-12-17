import { chromium } from "@playwright/test";
const base = "http://localhost:3000";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
page.on(
  "request",
  (r) =>
    r.method() === "POST" &&
    console.log("POST", r.url().replace(base, ""), r.headers()["next-action"]?.slice(0, 8)),
);
page.on("response", async (r) => r.request().method() === "POST" && console.log("  ->", r.status()));
page.on("pageerror", (e) => console.log("pageerror", String(e)));
page.on("console", (m) => console.log("console", m.type(), m.text().slice(0, 200)));
await page.goto(`${base}/login?next=/learn/functions-scope-closures/closures`);
await page.getByLabel("Email address").fill("student@codecraft.local");
await page.getByLabel(/^Password$/).fill("local-student-pass");
await page.getByRole("button", { name: "Sign in" }).last().click();
await page.waitForURL((u) => u.pathname.endsWith("/closures"), { timeout: 120000 });
const mc = page.locator("#exercise-closures-what-is-captured");
await mc.getByText("2, because the closure keeps").click();
console.log("checked:", await mc.locator("input[type=checkbox]").nth(1).isChecked());
await mc.getByRole("button", { name: "Submit answer" }).click();
await page.waitForTimeout(5000);
console.log("text:", (await mc.innerText()).slice(-300).replace(/\s+/g, " "));
await browser.close();
