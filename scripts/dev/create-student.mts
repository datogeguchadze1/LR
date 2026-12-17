// Local development helper: creates (or resets) a confirmed student account.
// Usage: npx tsx scripts/dev/create-student.ts <email> <password> [display name]
import { createClient } from "@supabase/supabase-js";
import { loadEnvFile } from "node:process";

loadEnvFile(".env.local");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error("Local development only");
const [email, password, name = "Test Student"] = process.argv.slice(2);
if (!email || !password) throw new Error("Usage: create-student <email> <password> [name]");

const db = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const { data: list } = await db.auth.admin.listUsers();
const existing = list.users.find((u) => u.email === email);
if (existing) {
  await db.auth.admin.updateUserById(existing.id, { password });
  console.log("Updated", email);
} else {
  const { error } = await db.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: name },
  });
  if (error) throw error;
  console.log("Created", email);
}
