import "server-only";
import { randomInt } from "node:crypto";

// No 0/o, 1/l/i: passwords are read aloud or copied by hand.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Four groups of four random characters (about 79 bits), e.g. "k7mp-x2dr-9hwe-t4cz". */
export function generatePassword(): string {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return Array.from({ length: 4 }, group).join("-");
}
