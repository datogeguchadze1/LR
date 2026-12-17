// Copies browser assets that must be served from our own origin
// (cross-origin isolated workspace pages cannot load them from a CDN).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const target = join(root, "public", "vendor", "monaco");
const source = join(root, "node_modules", "monaco-editor", "min", "vs");
const version = JSON.parse(
  readFileSync(join(root, "node_modules", "monaco-editor", "package.json"), "utf8"),
).version;
const stamp = join(target, ".version");

if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) {
  process.exit(0);
}
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(source, join(target, "vs"), { recursive: true });
writeFileSync(stamp, version);
console.log(`Copied monaco-editor ${version} to public/vendor/monaco`);
