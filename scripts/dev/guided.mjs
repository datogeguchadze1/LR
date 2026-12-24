// Finishes guided projects in a real browser with the solutions from the local database, several at the same time:
//   node scripts/dev/guided.mjs [--shots=dir] [slug ...]
// Then checks the pages at 360px in English and Georgian.
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { loadEnvFile } from "node:process";

loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Only for the local database");
const args = process.argv.slice(2);
const shots = args.find((a) => a.startsWith("--shots="))?.slice(8);
const wanted = args.filter((a) => !a.startsWith("--"));
const base = "http://localhost:3000";
const db = createClient(url, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const { data: all } = await db
  .from("learning_projects")
  .select("id, slug, runtime, learning_project_solutions(step, code)")
  .eq("status", "published");
const projects = all.filter((p) => !wanted.length || wanted.includes(p.slug));

const email = `guided-${randomUUID().slice(0, 8)}@e2e.codecraft.local`;
const password = randomUUID();
const { data: created } = await db.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: "Guided" },
});
const browser = await chromium.launch();
let failed = false;
try {
  const login = await browser.newContext();
  const page = await login.newPage();
  await page.goto(`${base}/login`, { timeout: 60_000 });
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.locator("button[type=submit]").click();
  await page.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60_000 });
  const storageState = await login.storageState();

  const finish = async (project) => {
    const context = await browser.newContext({ storageState, viewport: { width: 1280, height: 900 } });
    const tab = await context.newPage();
    const errors = [];
    tab.on("pageerror", (e) => errors.push(e.message));
    try {
      await tab.goto(`${base}/learn/projects/${project.slug}`, { timeout: 60_000 });
      const steps = project.learning_project_solutions.sort((x, y) => x.step - y.step);
      for (const { step, code } of steps) {
        await tab.locator("textarea:not([readonly])").fill(code);
        await tab.getByRole("button", { name: "Run the tests" }).click();
        if (step < steps.length) {
          await tab.getByRole("button", { name: `Go to step ${step + 1}` }).click({ timeout: 90_000 });
        } else await tab.getByText("The project is finished.").waitFor({ timeout: 90_000 });
      }
      if (project.runtime === "react") {
        // The preview runs in a frame of its own and must show the finished app.
        const shown = async () =>
          (
            await Promise.all(
              tab
                .frames()
                .slice(1)
                .map((f) =>
                  f
                    .locator("h1")
                    .count()
                    .catch(() => 0),
                ),
            )
          ).some(Boolean);
        const end = Date.now() + 15_000;
        while (!(await shown()) && Date.now() < end) await tab.waitForTimeout(100);
        if (!(await shown())) errors.push("The preview is empty");
      }
      if (shots) await tab.screenshot({ path: `${shots}/${project.slug}-done.png`, fullPage: true });
      await tab.reload();
      const saved = await tab.locator("textarea").inputValue();
      if (saved !== steps.at(-1).code) errors.push("The code was not saved");
      return `${project.slug}: ${errors.length ? errors.join("; ") : "finished"}`;
    } catch (error) {
      if (shots) await tab.screenshot({ path: `${shots}/${project.slug}-failed.png`, fullPage: true });
      errors.push(error.message.split("\n")[0]);
      return `${project.slug}: ${errors.join("; ")}`;
    } finally {
      if (errors.length) failed = true;
      await context.close();
    }
  };
  const lines = [];
  for (let i = 0; i < projects.length; i += 4) {
    lines.push(...(await Promise.all(projects.slice(i, i + 4).map(finish))));
  }

  const fit = async (locale) => {
    const context = await browser.newContext({ storageState, viewport: { width: 360, height: 780 } });
    await context.addCookies([{ name: "cc-locale", value: locale, url: base }]);
    const tab = await context.newPage();
    for (const path of ["/learn", "/learn/projects", ...projects.map((p) => `/learn/projects/${p.slug}`)]) {
      await tab.goto(base + path, { timeout: 60_000 });
      await tab.waitForTimeout(300);
      // Every step is open now, so each one can be measured.
      const buttons = tab.locator("button[id^=step-]");
      const widths = [await tab.evaluate(() => document.documentElement.scrollWidth)];
      for (let i = 0; i < (await buttons.count()); i++) {
        await buttons.nth(i).click();
        widths.push(await tab.evaluate(() => document.documentElement.scrollWidth));
      }
      if (Math.max(...widths) > 360) {
        failed = true;
        lines.push(`${locale} ${path} is ${Math.max(...widths)}px wide`);
      }
      if (shots)
        await tab.screenshot({ path: `${shots}/${locale}${path.replaceAll("/", "-")}.png`, fullPage: true });
    }
    await context.close();
  };
  await Promise.all([fit("en"), fit("ka")]);
  console.log(lines.join("\n"));
} finally {
  await browser.close();
  await db.auth.admin.deleteUser(created.user.id);
}
if (failed) process.exitCode = 1;
else console.log("All pages fit 360px in English and Georgian.");
