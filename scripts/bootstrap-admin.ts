/**
 * One-time creation of the single CodeCraft admin.
 *
 *   npm run admin:bootstrap
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
 * (and optional ADMIN_DISPLAY_NAME) from the environment / .env.local.
 * Safe to run repeatedly: the database function bootstrap_admin() refuses once an
 * admin exists or the bootstrap flag is set. Not exposed over HTTP.
 */
import { createClient } from "@supabase/supabase-js";
import { loadEnvFile } from "node:process";

try {
  loadEnvFile(".env.local");
} catch {
  // Variables may come from the shell or CI instead.
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing ${name}`);
    process.exit(1);
  }
  return value;
}

async function main() {
  const url = required("NEXT_PUBLIC_SUPABASE_URL");
  const secret = required("SUPABASE_SECRET_KEY");
  const email = required("ADMIN_EMAIL").trim().toLowerCase();
  const password = required("ADMIN_PASSWORD");
  const displayName = process.env.ADMIN_DISPLAY_NAME?.trim() || "Administrator";

  if (password.length < 12) {
    console.error("ADMIN_PASSWORD must be at least 12 characters.");
    process.exit(1);
  }

  const supabase = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: flag, error: flagError } = await supabase
    .from("app_config")
    .select("key")
    .eq("key", "admin_bootstrapped")
    .maybeSingle();
  if (flagError) throw flagError;
  if (flag) {
    console.log("Admin already bootstrapped. Nothing to do.");
    return;
  }

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });
  if (createError) {
    console.error(`Could not create the admin user: ${createError.message}`);
    process.exit(1);
  }

  const { data: result, error: rpcError } = await supabase.rpc("bootstrap_admin", {
    target: created.user.id,
  });
  if (rpcError) {
    // Roll back the auth user so a retry starts clean.
    await supabase.auth.admin.deleteUser(created.user.id);
    throw rpcError;
  }
  if (result !== "created") {
    await supabase.auth.admin.deleteUser(created.user.id);
    console.log(`Admin not created (${result}).`);
    return;
  }

  console.log(`Admin created for ${email}. Remove ADMIN_PASSWORD from your environment now.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
