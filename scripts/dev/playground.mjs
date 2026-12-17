import { chromium } from "@playwright/test";
const base = process.env.BASE ?? "http://localhost:3000";
const out = process.argv[2];
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
await page.goto(`${base}/login`);
await page.locator("input[name=email]").fill("student@codecraft.local");
await page.locator("input[name=password]").fill("local-student-pass");
await page.locator("button[type=submit]").click();
await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });

await page.goto(`${base}/playground`, { waitUntil: "networkidle" });
console.log("isolated:", await page.evaluate(() => crossOriginIsolated));
await page.locator(".monaco-editor").first().waitFor({ timeout: 60000 });
console.log("monaco loaded");
// Click the button inside the preview and read the console panel.
const frame = page.frameLocator("iframe[title=Preview]");
await frame.locator("#counter").click();
await frame.locator("#counter").click();
await page.getByRole("log", { name: "Console" }).getByText("clicks: 2").waitFor({ timeout: 10000 });
console.log("browser preview + console: ok");
await page.screenshot({ path: `${out}/playground-browser.png` });

await page.goto(`${base}/playground?mode=node`, { waitUntil: "domcontentloaded" });
await page.getByText("Node.js is ready").waitFor({ timeout: 180000 });
console.log("node ready");
await page.getByRole("button", { name: "Run" }).click();
await page.locator("iframe[title=Preview]").waitFor({ timeout: 120000 });
const preview = page.frameLocator("iframe[title=Preview]");
await preview.getByText(/Hello from Node.js/).waitFor({ timeout: 60000 });
console.log("node preview:", await preview.locator("body").innerText());
await page.screenshot({ path: `${out}/playground-node.png` });
console.log("errors", JSON.stringify(errors));
await browser.close();
