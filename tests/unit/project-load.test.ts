import { beforeEach, expect, test, vi } from "vitest";

const download = vi.fn();
vi.mock("@/lib/supabase/client", () => ({
  createClient: () => ({ storage: { from: () => ({ download }) } }),
}));
vi.mock("@/features/projects/actions", () => ({ prepareSave: vi.fn(), commitSave: vi.fn() }));

import { loadProjectFiles } from "@/features/projects/client";

beforeEach(() => {
  download.mockReset();
  download.mockImplementation(async () => ({ data: new Blob(["content"]), error: null }));
});

test("every project load bypasses Storage and browser caches", async () => {
  expect(await loadProjectFiles("u", "p", ["a.js"])).toEqual({ "a.js": "content" });
  await loadProjectFiles("u", "p", ["a.js"]);

  const [first, second] = download.mock.calls;
  expect(first[0]).toBe("u/p/a.js");
  expect(first[1].cacheNonce).toBeTruthy();
  expect(first[1].cacheNonce).not.toBe(second[1].cacheNonce);
  expect(first[2]).toEqual({ cache: "no-store" });
});
