import { chromium } from "@playwright/test";
import { loadEnvFile } from "node:process";
loadEnvFile(".env.local");
const base = "http://localhost:3000";
const mailpit = "http://127.0.0.1:54324/api/v1";
const browser = await chromium.launch();
const errors = [];
const stamp = Date.now();
const invitee = `invitee${stamp}@example.test`;
const manual = `manual${stamp}@example.test`;

async function newPage() {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  page.on("pageerror", (e) => errors.push(String(e)));
  return page;
}
async function signIn(page, email, password) {
  await page.goto(`${base}/login`);
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.locator("button[type=submit]").click();
}
async function latestLink(to) {
  for (let i = 0; i < 30; i++) {
    const list = await (await fetch(`${mailpit}/search?query=${encodeURIComponent(`to:${to}`)}`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${mailpit}/message/${list.messages[0].ID}`)).json();
      const href = /href="([^"]*\/auth\/confirm[^"]*)"/.exec(msg.HTML)?.[1];
      if (href) return { subject: msg.Subject, href: href.replace(/&amp;/g, "&") };
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`No email for ${to}`);
}

const admin = await newPage();
await signIn(admin, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
await admin.waitForURL((u) => u.pathname === "/dashboard", { timeout: 120000 });
await admin.goto(`${base}/admin/users`);
await admin.getByRole("button", { name: "Invite student" }).click();
await admin.getByRole("dialog").getByLabel("Email address").fill(invitee);
await admin.getByRole("dialog").getByLabel("Display name").fill("Invited Student");
await admin.getByRole("dialog").getByRole("button", { name: "Invite student" }).click();
await admin.getByText("Invitation sent.").waitFor({ timeout: 30000 });
const invite = await latestLink(invitee);
console.log("invite email:", invite.subject);

const student = await newPage();
await student.goto(invite.href);
await student.waitForURL((u) => u.pathname === "/auth/set-password", { timeout: 60000 });
await student.getByLabel("New password").fill("invited-pass-123");
await student.getByLabel("Confirm password").fill("invited-pass-123");
await student.getByRole("button", { name: "Save password" }).click();
await student.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60000 });
console.log("invitee set password and reached the dashboard");

await admin.reload();
await admin.getByRole("link", { name: "Invited Student" }).click();
await admin.getByRole("button", { name: "Suspend account" }).click();
await admin.getByRole("dialog").getByRole("button", { name: "Suspend account" }).click();
await admin.getByText("Suspended", { exact: true }).first().waitFor({ timeout: 30000 });
const blocked = await newPage();
await signIn(blocked, invitee, "invited-pass-123");
await blocked
  .getByText(/suspended/i)
  .first()
  .waitFor({ timeout: 30000 });
console.log("suspended student cannot sign in:", blocked.url().includes("/login"));

await admin.getByRole("button", { name: "Reactivate account" }).click();
await admin.getByRole("dialog").getByRole("button", { name: "Reactivate account" }).click();
await admin.getByText("Active", { exact: true }).first().waitFor({ timeout: 30000 });
const again = await newPage();
await signIn(again, invitee, "invited-pass-123");
await again.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60000 });
console.log("reactivated student can sign in");

await admin.goto(`${base}/admin/users`);
await admin.getByRole("button", { name: "Create student" }).click();
await admin.getByRole("dialog").getByLabel("Email address").fill(manual);
await admin.getByRole("dialog").getByLabel("Display name").fill("Manual Student");
await admin.getByRole("dialog").getByRole("button", { name: "Create student" }).click();
await admin.getByText(/Student created/).waitFor({ timeout: 30000 });
console.log("manual creation email:", (await latestLink(manual)).subject);

await admin.goto(`${base}/admin/users?q=${encodeURIComponent(invitee)}`);
await admin.getByRole("link", { name: "Invited Student" }).click();
await admin.getByRole("button", { name: "Delete account" }).click();
await admin.getByRole("dialog").getByLabel("Email address").fill(invitee);
await admin.getByRole("dialog").getByRole("button", { name: "Delete account" }).click();
await admin.waitForURL((u) => u.pathname === "/admin/users", { timeout: 30000 });
console.log("deleted; still listed:", await admin.getByText(invitee).count());

const studentAdmin = await newPage();
await signIn(studentAdmin, "student@codecraft.local", "local-student-pass");
await studentAdmin.waitForURL((u) => u.pathname === "/dashboard", { timeout: 60000 });
await studentAdmin.goto(`${base}/admin/users`);
console.log("student opening /admin ends at:", new URL(studentAdmin.url()).pathname);
console.log("errors", JSON.stringify(errors));
await browser.close();
