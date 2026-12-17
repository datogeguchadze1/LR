import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { createProjectZip, readProjectZip, safeArchiveName } from "@/features/projects/zip";

/** Builds a stored (uncompressed) ZIP byte by byte, so entry names are not normalised. */
function rawZip(entries: { name: string; data: string }[]): Uint8Array {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc32 = (bytes: Uint8Array) => {
    let c = 0xffffffff;
    for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const enc = new TextEncoder();
  const chunks: number[] = [];
  const central: number[] = [];
  const u16 = (arr: number[], v: number) => arr.push(v & 0xff, (v >>> 8) & 0xff);
  const u32 = (arr: number[], v: number) =>
    arr.push(v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff);
  for (const entry of entries) {
    const name = enc.encode(entry.name);
    const data = enc.encode(entry.data);
    const crc = crc32(data);
    const offset = chunks.length;
    u32(chunks, 0x04034b50);
    u16(chunks, 20);
    u16(chunks, 0);
    u16(chunks, 0);
    u16(chunks, 0);
    u16(chunks, 0);
    u32(chunks, crc);
    u32(chunks, data.length);
    u32(chunks, data.length);
    u16(chunks, name.length);
    u16(chunks, 0);
    chunks.push(...name, ...data);
    u32(central, 0x02014b50);
    u16(central, 20);
    u16(central, 20);
    u16(central, 0);
    u16(central, 0);
    u16(central, 0);
    u16(central, 0);
    u32(central, crc);
    u32(central, data.length);
    u32(central, data.length);
    u16(central, name.length);
    u16(central, 0);
    u16(central, 0);
    u16(central, 0);
    u16(central, 0);
    u32(central, 0);
    u32(central, offset);
    central.push(...name);
  }
  const end: number[] = [];
  u32(end, 0x06054b50);
  u16(end, 0);
  u16(end, 0);
  u16(end, entries.length);
  u16(end, entries.length);
  u32(end, central.length);
  u32(end, chunks.length);
  u16(end, 0);
  return new Uint8Array([...chunks, ...central, ...end]);
}

async function zipOf(build: (zip: JSZip) => void, options: JSZip.JSZipGeneratorOptions<"uint8array"> = {}) {
  const zip = new JSZip();
  build(zip);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE", ...options });
}

describe("readProjectZip", () => {
  it("reads text files and strips a single wrapping folder", async () => {
    const data = await zipOf((z) => {
      z.file("my-app/index.js", "console.log(1)");
      z.file("my-app/lib/util.js", "export {}");
      z.folder("my-app/empty");
    });
    const result = await readProjectZip(data);
    expect(result).toEqual({
      ok: true,
      files: { "index.js": "console.log(1)", "lib/util.js": "export {}" },
      folders: ["empty"],
      skipped: [],
    });
  });

  it.each(["../evil.js", "safe/../../evil.js", "/etc/passwd", "C:/Windows/evil.js", "a\\..\\..\\evil.js"])(
    "rejects the unsafe entry name %j (zip slip)",
    async (name) => {
      const result = await readProjectZip(
        rawZip([
          { name: "ok.js", data: "1" },
          { name, data: "x" },
        ]),
      );
      expect(result).toMatchObject({ ok: false, error: "unsafe-path" });
    },
  );

  it("accepts the hand-built archive format for safe names", async () => {
    expect(
      await readProjectZip(
        rawZip([
          { name: "src/ok.js", data: "1" },
          { name: "README.md", data: "2" },
        ]),
      ),
    ).toMatchObject({
      ok: true,
      files: { "src/ok.js": "1", "README.md": "2" },
    });
  });

  it("rejects symlinks", async () => {
    const data = await zipOf((z) => z.file("link", "target", { unixPermissions: 0o120777 }), {
      platform: "UNIX",
    });
    expect(await readProjectZip(data)).toMatchObject({ ok: false, error: "symlink" });
  });

  it("rejects archives with too many files", async () => {
    const data = await zipOf((z) => {
      for (let i = 0; i < 1001; i++) z.file(`f${i}.txt`, "x");
    });
    expect(await readProjectZip(data)).toMatchObject({ ok: false, error: "too-many-files" });
  });

  it("rejects highly compressed archives (zip bomb heuristic)", async () => {
    const data = await zipOf((z) => z.file("bomb.txt", "0".repeat(8 * 1024 * 1024)));
    expect(await readProjectZip(data)).toMatchObject({ ok: false, error: "compression-ratio" });
  });

  it("rejects single files over the per-file limit", async () => {
    const data = await zipOf((z) => z.file("big.txt", "x".repeat(11 * 1024 * 1024)), {
      compression: "STORE",
    });
    expect(await readProjectZip(data)).toMatchObject({ ok: false, error: "file-too-large" });
  });

  it("skips binary files and reports them", async () => {
    const data = await zipOf((z) => {
      z.file("index.js", "1");
      z.file("logo.png", new Uint8Array([137, 80, 78, 71, 0, 1, 2]));
    });
    expect(await readProjectZip(data)).toMatchObject({ ok: true, skipped: ["logo.png"] });
  });

  it("ignores node_modules and .git", async () => {
    const data = await zipOf((z) => {
      z.file("index.js", "1");
      z.file("node_modules/x/index.js", "2");
      z.file(".git/HEAD", "ref");
    });
    const result = await readProjectZip(data);
    expect(result.ok && Object.keys(result.files)).toEqual(["index.js"]);
  });

  it("rejects non-zip data", async () => {
    expect(await readProjectZip(new TextEncoder().encode("not a zip"))).toMatchObject({
      ok: false,
      error: "not-a-zip",
    });
  });

  it("round-trips through createProjectZip", async () => {
    const blob = await createProjectZip({ "a.js": "1", "src/b.js": "2" }, ["assets"], "demo");
    const result = await readProjectZip(new Uint8Array(await blob.arrayBuffer()));
    expect(result).toEqual({
      ok: true,
      files: { "a.js": "1", "src/b.js": "2" },
      folders: ["assets"],
      skipped: [],
    });
  });
});

describe("safeArchiveName", () => {
  it("keeps letters, digits and Georgian text", () => {
    expect(safeArchiveName("My App / v2")).toBe("My-App-v2");
    expect(safeArchiveName("ჩემი პროექტი")).toBe("ჩემი-პროექტი");
    expect(safeArchiveName("///")).toBe("project");
  });
});
