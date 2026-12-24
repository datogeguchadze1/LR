/**
 * Writes the real output of runnable SQL snippets into the blocks after them that have the title "result":
 *   npx tsx scripts/dev/sql-results.ts
 */
import { readFileSync, writeFileSync, globSync } from "node:fs";
import { runSql } from "../../tests/support/sql";

const block =
  /(^```sql(?: title="[^"]+")? runnable\n((?:(?!```).*\n)*)```\n\n```text title="result"\n)([\s\S]*?)(^```)/gm;

async function main() {
  for (const file of globSync("src/content/directions/*-sql*/lessons/*/{en,ka}.md")) {
    const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    const outputs = new Map<string, string>();
    for (const [, , code] of text.matchAll(block)) {
      const { console: entries, error } = await runSql(code);
      if (error && !/-- error\b/.test(code)) throw new Error(`${file}: ${error.traceback}\n${code}`);
      const lines = entries.map((e) => e.text);
      outputs.set(code, `${lines.join("\n")}\n`);
    }
    const next = text.replace(
      block,
      (_all, head: string, code: string, _old, end) => head + outputs.get(code) + end,
    );
    if (next !== text) writeFileSync(file, next);
  }
  process.exit(0);
}
void main();
