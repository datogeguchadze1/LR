// Prepares browser assets that must be served from our own origin
// (cross-origin isolated workspace pages cannot load them from a CDN).
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const vendor = join(root, "public", "vendor");
const versionOf = (name) =>
  JSON.parse(readFileSync(join(root, "node_modules", name, "package.json"), "utf8")).version;

/** Runs `create` in an empty folder unless it already holds this version. */
async function vendorFolder(name, version, create) {
  const target = join(vendor, name);
  const stamp = join(target, ".version");
  if (existsSync(stamp) && readFileSync(stamp, "utf8") === version) return;
  rmSync(target, { recursive: true, force: true });
  mkdirSync(target, { recursive: true });
  await create(target);
  writeFileSync(stamp, version);
  console.log(`Prepared public/vendor/${name} (${version})`);
}

await vendorFolder("monaco", versionOf("monaco-editor"), (target) =>
  cpSync(join(root, "node_modules", "monaco-editor", "min", "vs"), join(target, "vs"), { recursive: true }),
);

// The development build of React: it explains mistakes such as missing keys,
// and Testing Library needs its `act`.
const kit = join(root, "scripts", "react-kit.mjs");
const kitVersion = [
  ...[
    "react",
    "react-dom",
    "@testing-library/react",
    "@testing-library/dom",
    "@testing-library/user-event",
  ].map((name) => `${name}@${versionOf(name)}`),
  createHash("sha256")
    .update(readFileSync(kit))
    .update(readFileSync(join(root, "src", "features", "runner", "next-sim.ts")))
    .digest("hex")
    .slice(0, 12),
].join(" ");
await vendorFolder("react", kitVersion, (target) =>
  build({
    entryPoints: [kit],
    outfile: join(target, "kit.js"),
    bundle: true,
    minify: true,
    format: "iife",
    target: "es2022",
    define: { "process.env.NODE_ENV": '"development"' },
    legalComments: "none",
    logLevel: "warning",
  }),
);
