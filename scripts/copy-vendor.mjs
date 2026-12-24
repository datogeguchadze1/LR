// Prepares browser assets that must be served from our own origin
// (cross-origin isolated workspace pages cannot load them from a CDN).
import { build } from "esbuild";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";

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

// Python for the lesson sandbox. NumPy and pandas come from the Pyodide CDN when a lesson needs them.
const harness = join(root, "src", "features", "runner", "python-harness.py");
const harnessHash = createHash("sha256").update(readFileSync(harness)).digest("hex").slice(0, 12);
await vendorFolder("pyodide", `${versionOf("pyodide")} ${harnessHash}`, (target) => {
  for (const file of [
    "pyodide.mjs",
    "pyodide.asm.mjs",
    "pyodide.asm.wasm",
    "python_stdlib.zip",
    "pyodide-lock.json",
  ]) {
    copyFileSync(join(root, "node_modules", "pyodide", file), join(target, file));
  }
  copyFileSync(harness, join(target, "harness.py"));
});

// C# for the lesson sandbox. It is built by scripts/build-csharp.mjs and committed.
const csharp = join(root, "runner", "csharp", "dist");
const csharpFiles = [
  ...["dotnet.js", "dotnet.native.js", "dotnet.runtime.js", "runtime.pack"].map((file) => join(csharp, file)),
  join(root, "src", "features", "runner", "csharp-loader.js"),
];
const csharpHash = createHash("sha256");
for (const file of csharpFiles) csharpHash.update(readFileSync(file));
const csharpVersion = csharpHash.digest("hex").slice(0, 12);
await vendorFolder("csharp", csharpVersion, (target) => {
  mkdirSync(join(target, csharpVersion));
  for (const file of csharpFiles) copyFileSync(file, join(target, csharpVersion, basename(file)));
  writeFileSync(join(target, "current.json"), JSON.stringify({ version: csharpVersion }));
});

// PostgreSQL for the SQL lessons, with the program that runs the statements and tests.
const runnerFolder = join(root, "src", "features", "runner");
const pgliteHash = createHash("sha256").update(versionOf("@electric-sql/pglite"));
for (const file of ["sql-harness.ts", "sql-database.ts", "expect.ts"]) {
  pgliteHash.update(readFileSync(join(runnerFolder, file)));
}
const pgliteVersion = pgliteHash.digest("hex").slice(0, 12);
await vendorFolder("pglite", pgliteVersion, async (target) => {
  const dist = join(root, "node_modules", "@electric-sql", "pglite", "dist");
  const folder = join(target, pgliteVersion);
  mkdirSync(folder);
  for (const file of readdirSync(dist).filter((f) =>
    /^(index|chunk-\w+)\.js$|^(pglite|initdb)\.wasm$/.test(f),
  )) {
    copyFileSync(join(dist, file), join(folder, file));
  }
  copyFileSync(join(dist, "..", "LICENSE"), join(folder, "LICENSE"));
  // Hosts compress .wasm files by themselves, but not this one.
  writeFileSync(join(folder, "files.pack"), gzipSync(readFileSync(join(dist, "pglite.data")), { level: 9 }));
  await build({
    entryPoints: [join(runnerFolder, "sql-harness.ts")],
    outfile: join(folder, "harness.js"),
    bundle: true,
    minify: true,
    format: "esm",
    target: "es2022",
    logLevel: "warning",
  });
  writeFileSync(join(target, "current.json"), JSON.stringify({ version: pgliteVersion }));
});
