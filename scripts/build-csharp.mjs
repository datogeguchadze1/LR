// Builds the C# runner (needs the .NET 10 SDK) and packs it into runner/csharp/dist:
//   node scripts/build-csharp.mjs
// The result is committed. tests/unit/csharp-runner.test.ts fails when it is older than the source.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { sourceHash } from "./csharp-source-hash.mjs";

const project = join(process.cwd(), "runner", "csharp");
const dist = join(project, "dist");
const out = mkdtempSync(join(tmpdir(), "csharp-runner-"));
const dotnet = (...args) =>
  execFileSync("dotnet", [...args, "-c", "Release", "-v", "quiet", "-nologo"], { stdio: "inherit" });
const kit = join(out, "kit");
dotnet("build", join(process.cwd(), "runner", "csharp-testkit"), "-o", kit);
dotnet("publish", project, "-o", out, `-p:TestKitPath=${join(kit, "TestKit.dll")}`);

// Parts of .NET that lessons do not use and the compiler does not need.
const LEFT_OUT = [
  /^Microsoft\.(VisualBasic|Win32)/,
  /^System\.(Data|Transactions)\b/,
  /^System\.Private\.DataContractSerialization/,
  /^System\.Threading\.Tasks\.Dataflow/,
  /^System\.Net\.(Mail|WebSockets|HttpListener|WebClient)/,
];

const framework = join(out, "wwwroot", "_framework");
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
let index = {};
const parts = [];
let offset = 0;
for (const name of readdirSync(framework).sort()) {
  if (name.endsWith(".js")) {
    let text = readFileSync(join(framework, name), "utf8");
    if (name === "dotnet.js") {
      // The list of files is part of this script.
      text = text.replace(/(\/\*json-start\*\/)([\s\S]*?)(\/\*json-end\*\/)/, (_, start, json, end) => {
        const config = JSON.parse(json);
        for (const list of [config.resources.assembly, config.resources.coreAssembly]) {
          if (!list) continue;
          const kept = list.filter((a) => !LEFT_OUT.some((pattern) => pattern.test(a.virtualPath ?? a.name)));
          list.splice(0, list.length, ...kept);
        }
        const names = ["assembly", "coreAssembly", "wasmNative", "icu"].flatMap((k) =>
          (config.resources[k] ?? []).map((a) => a.name),
        );
        index = Object.fromEntries(names.map((n) => [n, null]));
        return start + JSON.stringify(config) + end;
      });
      if (!Object.keys(index).length) throw new Error("The file list in dotnet.js was not found");
    }
    writeFileSync(join(dist, name), text.replace(/^\/\/# sourceMappingURL=.*$/m, ""));
  }
}
for (const name of Object.keys(index)) {
  const bytes = readFileSync(join(framework, name));
  index[name] = [offset, bytes.length];
  offset += bytes.length;
  parts.push(bytes);
}
// One file: the length of the index, the index, then the files one after another.
const head = Buffer.from(JSON.stringify(index));
const length = Buffer.alloc(4);
length.writeUInt32LE(head.length);
const pack = gzipSync(Buffer.concat([length, head, ...parts]), { level: 9 });
writeFileSync(join(dist, "runtime.pack"), pack);
writeFileSync(join(dist, "source.txt"), sourceHash() + "\n");
rmSync(out, { recursive: true, force: true });
console.log(
  `runtime.pack: ${(pack.length / 1e6).toFixed(1)} MB (${(offset / 1e6).toFixed(1)} MB unpacked), ${parts.length} files`,
);
