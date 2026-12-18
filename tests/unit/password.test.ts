import { expect, test } from "vitest";
import { generatePassword } from "@/features/admin/password";
import { PASSWORD_MIN } from "@/features/auth/schemas";

test("generated passwords are long enough, readable and unique", () => {
  const passwords = Array.from({ length: 200 }, generatePassword);
  for (const p of passwords) {
    expect(p).toMatch(/^[a-hjkmnp-z2-9]{4}(-[a-hjkmnp-z2-9]{4}){3}$/);
    expect(p.length).toBeGreaterThanOrEqual(PASSWORD_MIN);
  }
  expect(new Set(passwords).size).toBe(passwords.length);
});
