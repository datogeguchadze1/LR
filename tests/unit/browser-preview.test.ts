import { describe, expect, it } from "vitest";
import { buildPreviewDocument } from "@/features/workspace/browser-preview";

describe("buildPreviewDocument", () => {
  it("inlines local stylesheets and scripts and injects the console bridge", () => {
    const doc = buildPreviewDocument({
      "index.html":
        '<html><head><link rel="stylesheet" href="style.css"></head><body><script src="app.js"></script></body></html>',
      "style.css": "body{color:red}",
      "app.js": "console.log('hi')",
    });
    expect(doc).toContain("codecraft-preview");
    expect(doc).toContain('<style data-file="style.css">');
    expect(doc).toContain("body{color:red}");
    expect(doc).toContain("console.log('hi')");
    expect(doc).not.toContain('src="app.js"');
  });

  it("rewrites relative module imports to data URLs", () => {
    const doc = buildPreviewDocument({
      "index.html": '<head></head><script type="module" src="main.js"></script>',
      "main.js": 'import { add } from "./lib/math.js";\nconsole.log(add(1, 2));',
      "lib/math.js": "export const add = (a, b) => a + b;",
    });
    expect(doc).toContain("data:text/javascript");
    expect(doc).toContain(encodeURIComponent("export const add"));
  });

  it("does not loop on circular imports", () => {
    const doc = buildPreviewDocument({
      "index.html": '<script type="module" src="a.js"></script>',
      "a.js": 'import "./b.js";',
      "b.js": 'import "./a.js";',
    });
    expect(doc).toContain("data:text/javascript");
  });

  it("escapes closing script tags inside inlined code", () => {
    const doc = buildPreviewDocument({
      "index.html": '<script src="x.js"></script>',
      "x.js": 'const s = "</script><img src=x onerror=alert(1)>";',
    });
    expect(doc).toContain("<\\/script><img");
  });

  it("explains when there is no index.html", () => {
    expect(buildPreviewDocument({ "app.js": "" })).toContain("Create an index.html");
  });
});
