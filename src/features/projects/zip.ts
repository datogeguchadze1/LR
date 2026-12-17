import JSZip from "jszip";
import { normalizePath, type WorkspaceFiles } from "@/features/workspace/files";
import { MAX_COMPRESSION_RATIO, MAX_FILE_BYTES, MAX_FILES, MAX_PROJECT_BYTES, MAX_ZIP_BYTES } from "./limits";

export type ZipImportResult =
  | { ok: true; files: WorkspaceFiles; folders: string[]; skipped: string[] }
  | { ok: false; error: ZipError; detail?: string };

export type ZipError =
  | "too-large"
  | "not-a-zip"
  | "too-many-files"
  | "unsafe-path"
  | "symlink"
  | "file-too-large"
  | "total-too-large"
  | "compression-ratio"
  | "empty";

type ZipEntryInternals = {
  _data?: { uncompressedSize?: number; compressedSize?: number };
  unixPermissions?: number | null;
  /** The raw name from the archive. JSZip normalises `name` (it resolves "..")
   *  which would hide traversal attempts, so validation uses this. */
  unsafeOriginalName?: string;
};

/** Folders that are never part of a learning project. */
const IGNORED = /(^|\/)(node_modules|\.git|\.DS_Store|__MACOSX)(\/|$)/;

const decoder = new TextDecoder("utf-8", { fatal: true });

function decodeText(bytes: Uint8Array): string | null {
  if (bytes.includes(0)) return null;
  try {
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

/**
 * Reads and validates a ZIP archive. Rejects path traversal (zip slip), absolute
 * paths, symlinks, archives with too many entries, oversized files or totals, and
 * suspicious compression ratios (zip bombs) using the sizes declared in the
 * archive before anything is decompressed, then checks real sizes while reading.
 * Binary files are skipped (projects store text) and reported.
 * A single top-level folder wrapping everything is removed.
 */
export async function readProjectZip(data: ArrayBuffer | Uint8Array): Promise<ZipImportResult> {
  const size = data.byteLength;
  if (size > MAX_ZIP_BYTES) return { ok: false, error: "too-large" };

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(data);
  } catch {
    return { ok: false, error: "not-a-zip" };
  }

  const entries = Object.values(zip.files).filter((e) => !IGNORED.test(e.name));
  const fileEntries = entries.filter((e) => !e.dir);
  if (fileEntries.length === 0) return { ok: false, error: "empty" };
  if (fileEntries.length > MAX_FILES) return { ok: false, error: "too-many-files" };

  let declaredTotal = 0;
  let compressedTotal = 0;
  for (const entry of entries) {
    const internals = entry as unknown as ZipEntryInternals;
    // Unix mode 0o120000 marks a symbolic link.
    if (internals.unixPermissions && (internals.unixPermissions & 0o170000) === 0o120000) {
      return { ok: false, error: "symlink", detail: entry.name };
    }
    const rawName = internals.unsafeOriginalName ?? entry.name;
    if (!normalizePath(rawName.replace(/\/$/, "")) || !normalizePath(entry.name.replace(/\/$/, ""))) {
      return { ok: false, error: "unsafe-path", detail: rawName };
    }
    const declared = internals._data?.uncompressedSize ?? 0;
    if (declared > MAX_FILE_BYTES) return { ok: false, error: "file-too-large", detail: entry.name };
    declaredTotal += declared;
    compressedTotal += internals._data?.compressedSize ?? 0;
  }
  if (declaredTotal > MAX_PROJECT_BYTES) return { ok: false, error: "total-too-large" };
  if (
    compressedTotal > 0 &&
    declaredTotal / compressedTotal > MAX_COMPRESSION_RATIO &&
    declaredTotal > 1024 * 1024
  ) {
    return { ok: false, error: "compression-ratio" };
  }

  // Strip a single wrapping folder (common when zipping a directory).
  const names = fileEntries.map((e) => e.name);
  const firstSegment = names[0].split("/")[0];
  const wrapped = names.every((n) => n.startsWith(`${firstSegment}/`));
  const strip = (name: string) => (wrapped ? name.slice(firstSegment.length + 1) : name);

  const files: WorkspaceFiles = {};
  const folders = new Set<string>();
  const skipped: string[] = [];
  let actualTotal = 0;

  for (const entry of entries) {
    const path = normalizePath(strip(entry.name).replace(/\/$/, ""));
    if (!path) continue;
    if (entry.dir) {
      folders.add(path);
      continue;
    }
    const bytes = await entry.async("uint8array");
    // Declared sizes can lie; enforce the real ones too.
    if (bytes.byteLength > MAX_FILE_BYTES) return { ok: false, error: "file-too-large", detail: entry.name };
    actualTotal += bytes.byteLength;
    if (actualTotal > MAX_PROJECT_BYTES) return { ok: false, error: "total-too-large" };
    const text = decodeText(bytes);
    if (text === null) {
      skipped.push(path);
      continue;
    }
    files[path] = text;
  }

  // Folders that contain files are implied; keep only empty ones.
  const emptyFolders = [...folders].filter((f) => !Object.keys(files).some((p) => p.startsWith(`${f}/`)));
  return { ok: true, files, folders: emptyFolders.sort(), skipped };
}

export async function createProjectZip(
  files: WorkspaceFiles,
  folders: string[],
  root: string,
): Promise<Blob> {
  const zip = new JSZip();
  const base = zip.folder(root) ?? zip;
  for (const folder of folders) base.folder(folder);
  for (const [path, content] of Object.entries(files)) base.file(path, content);
  return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
}

export function safeArchiveName(name: string): string {
  return (
    name
      .replace(/[^\p{L}\p{N}._-]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "project"
  );
}
