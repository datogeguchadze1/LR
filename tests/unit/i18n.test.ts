import { describe, expect, it } from "vitest";
import en from "@/lib/i18n/dictionaries/en";
import ka from "@/lib/i18n/dictionaries/ka";
import { format } from "@/lib/i18n/format";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") acc[path] = value;
    else Object.assign(acc, flatten(value, path));
    return acc;
  }, {});
}

describe("dictionaries", () => {
  const flatEn = flatten(en as unknown as Tree);
  const flatKa = flatten(ka as unknown as Tree);

  it("have identical keys in English and Georgian", () => {
    expect(Object.keys(flatKa).sort()).toEqual(Object.keys(flatEn).sort());
  });

  it("have no empty strings", () => {
    for (const [key, value] of [...Object.entries(flatEn), ...Object.entries(flatKa)]) {
      expect(value.trim(), key).not.toBe("");
    }
  });

  it("use the same placeholders in both languages", () => {
    const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(flatEn)) {
      expect(placeholders(flatKa[key]), key).toEqual(placeholders(flatEn[key]));
    }
  });
});

describe("format", () => {
  it("replaces known placeholders and keeps unknown ones", () => {
    expect(format("{count} modules, {missing}", { count: 3 })).toBe("3 modules, {missing}");
  });
});
