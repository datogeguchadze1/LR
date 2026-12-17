import { describe, expect, it } from "vitest";
import { buildTree, normalizePath, resolveRelative } from "@/features/workspace/files";

describe("normalizePath", () => {
  it("accepts ordinary relative paths", () => {
    expect(normalizePath("src/index.js")).toBe("src/index.js");
    expect(normalizePath("src\\util.js")).toBe("src/util.js");
  });

  it.each(["../etc/passwd", "a/../../b", "/abs.js", "C:/win.js", "a//b", "./a", "a/./b", "", "a\u0000b"])(
    "rejects %j",
    (input) => {
      expect(normalizePath(input)).toBeNull();
    },
  );

  it("rejects overly long paths", () => {
    expect(normalizePath("a/".repeat(250) + "b")).toBeNull();
  });
});

describe("resolveRelative", () => {
  it("resolves sibling and parent imports", () => {
    expect(resolveRelative("src/app.js", "./util.js")).toBe("src/util.js");
    expect(resolveRelative("src/deep/app.js", "../util.js")).toBe("src/util.js");
  });
  it("refuses to climb above the root", () => {
    expect(resolveRelative("app.js", "../x.js")).toBeNull();
  });
});

describe("buildTree", () => {
  it("sorts folders first and includes empty folders", () => {
    const tree = buildTree(["index.js", "lib/b.js", "lib/a.js"], ["empty"]);
    expect(tree.map((n) => n.name)).toEqual(["empty", "lib", "index.js"]);
    expect(tree[1].children.map((n) => n.name)).toEqual(["a.js", "b.js"]);
  });
});
