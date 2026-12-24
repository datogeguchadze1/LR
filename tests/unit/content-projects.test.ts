import { beforeAll, describe } from "vitest";
import { runCSharp, startCSharp } from "../support/csharp";
import { runJavaScript } from "../support/javascript";
import { checkProjects } from "../support/projects";
import { runPython, startPython } from "../support/python";
import { runSql, startSql } from "../support/sql";

// React projects need a document: see content-projects-react.test.ts.

describe("JavaScript projects", () => checkProjects("browser", runJavaScript));

describe("TypeScript projects", () =>
  checkProjects("typescript", (code, tests) => runJavaScript(code, tests, "typescript")));

describe("Python projects", () => {
  beforeAll(startPython, 60_000);
  checkProjects("python", runPython);
});

describe("C# projects", () => {
  beforeAll(startCSharp, 90_000);
  checkProjects("csharp", runCSharp);
});

describe("SQL projects", () => {
  beforeAll(startSql, 60_000);
  checkProjects("sql", runSql);
});
