// Lists elements wider than the viewport on a signed-in page.
import { chromium } from "@playwright/test";
const [rawPath = "dashboard", width = "390"] = process.argv.slice(2);
const path = "/" + rawPath.replace(/^\/+/, "");
const base = "http://localhost:3000";
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: Number(width), height: 900 } })).newPage();
await page.goto(`${base}/login`);
await page.locator("input[name=email]").fill("student@codecraft.local");
await page.locator("input[name=password]").fill("local-student-pass");
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });
if (path !== "/dashboard") await page.goto(base + path, { waitUntil: "networkidle" });
const result = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth <= vw)
    return ["page fits: scrollWidth " + document.documentElement.scrollWidth];
  return [...document.querySelectorAll("body *")]
    .filter((el) => el.getBoundingClientRect().right > vw + 0.5)
    .slice(0, 8)
    .map(
      (el) =>
        `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 80)} right=${Math.round(el.getBoundingClientRect().right)}`,
    );
});
console.log(JSON.stringify(result, null, 1));
await browser.close();
