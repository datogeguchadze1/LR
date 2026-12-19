---
title: TypeScript in Real Projects
summary: A project consists of many files, foreign packages and data from outside. This lesson shows how types travel between files, which settings in tsconfig.json matter, how packages get their types, and how to check data at the border so that you can rely on the types inside.
objectives:
  - Export and import types between files
  - Understand the most important options of tsconfig.json
  - Find or write types for JavaScript packages
  - Check unknown data at the border of the program
---

## From the example to the project {#why}

So far everything has stood in one file. A real project has hundreds of them, uses packages that others have written, and receives data from servers that know nothing about your types. Three questions decide whether TypeScript really helps there: **What do the files know about each other? How strictly is it checked? And what happens at the border, where data comes in without types?** Most disappointments with TypeScript have their origin in one of these three places and not in complicated types.

:::beginner
Imagine a company with a guarded entrance. Inside, everybody trusts the others, because everybody wears a badge. Nobody asks for papers in every room. This works only because the badge is **really checked once, at the entrance**.

- The **badges** are the types. Inside the program they save you countless checks.
- The **entrance** is every place where data comes in: a form, a file, an answer from a server.
- The **house rules** are in a file called `tsconfig.json`. It says how strictly the guards check.

If somebody is let in without being checked ("that will be all right"), the badge is worthless, and the error shows up somewhere in the building, far away from the entrance. In TypeScript this careless letting in is called `as` or `any`.

A minimal project looks like this:

```text
project/
  package.json       which packages are needed
  tsconfig.json      how TypeScript checks
  src/
    types.ts         shared types
    cart.ts          uses them
    main.ts          the beginning
```

The command `npx tsc --init` creates a `tsconfig.json`, and `npx tsc --noEmit` checks the whole project.
:::

:::deep

## Erasable syntax {#erasable}

Most of TypeScript can simply be removed, and JavaScript remains. A few older features generate code instead: `enum`, `namespace` and parameter properties such as `constructor(private name: string)`. Tools that only strip types, such as Node.js itself, cannot handle them. The option `erasableSyntaxOnly` reports them. Instead of an `enum`, use an object with `as const` and derive the union from it.

## module and moduleResolution {#resolution}

TypeScript has to find files in the same way as whatever runs the code later. If a bundler such as Vite does it, `"moduleResolution": "bundler"` is right, and the endings of the files may be omitted. If Node.js runs the result directly, `"module": "nodenext"` is right, and then relative imports need the ending. A wrong choice leads to the classic case: the editor is content, and the program does not start.

## Checking speed {#speed}

`skipLibCheck` does not check the declaration files of packages against one another, which saves much time and is usual in applications. `incremental` remembers the last result. Very large projects can be divided with `references` into parts that are checked separately. If the check suddenly becomes slow, `tsc --extendedDiagnostics` shows where the time goes. Often it is a single very clever type.
:::

## Types between files {#modules}

Types are exported and imported like everything else. With `import type` you say that you need only the type:

```ts title="types.ts"
export interface Product {
  id: number;
  name: string;
  price: number;
}
```

```ts title="cart.ts"
import type { Product } from "./types";
import { formatPrice } from "./format";

export function describe(product: Product): string {
  return `${product.name}: ${formatPrice(product.price)}`;
}
```

The first line disappears completely when compiling, the second one stays. This matters because tools that process each file separately cannot see whether `Product` is a type or a value. The option `verbatimModuleSyntax` demands the distinction.

An important detail: a file **without** `import` and `export` is a script for TypeScript, and its names are visible in the whole project. If you get a strange message about names declared twice, an `export {}` helps.

## The most important settings {#tsconfig}

```json title="tsconfig.json"
{
  "compilerOptions": {
    "target": "es2023",
    "module": "preserve",
    "moduleResolution": "bundler",
    "lib": ["es2023", "dom"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

| Option                       | What it does                                                 |
| ---------------------------- | ------------------------------------------------------------ |
| `strict`                     | Switches on all the important checks. Always use it          |
| `noUncheckedIndexedAccess`   | `list[0]` may be `undefined`. Honest, but more work          |
| `target`                     | For which version of JavaScript code is generated            |
| `lib`                        | Which built-in things exist, for example `dom` for browsers  |
| `noEmit`                     | Only check, because another tool does the translation        |
| `include`                    | Which files belong to the project                            |

In a project with Vite or Next.js this file already exists. Change it only if you know why. In new projects switch on `strict` from the beginning, because adding it later means going through every file.

## Types for packages {#packages}

When you install a package, there are three possibilities:

1. **It brings its types along.** That is the case with most of the modern ones. Nothing to do.
2. **Others have written them.** Then they are in a package with the prefix `@types`, for example `npm install -D @types/lodash`.
3. **There are none.** Then you describe what you use yourself, in a file ending in `.d.ts`:

```ts title="slow-charts.d.ts"
declare module "slow-charts" {
  export function draw(target: HTMLElement, values: number[]): void;
}
```

A `.d.ts` file contains only descriptions and no code. `declare` means: "Believe me, this exists." Nobody checks whether it is true. So describe only what you really use, and look it up in the documentation.

## Checking at the border {#boundary}

`JSON.parse` and `response.json()` return `any`. If you simply write a type behind them, you have let somebody in without a check:

```ts title="boundary.ts" runnable
interface Config {
  port: number;
  host: string;
}

const careless: Config = JSON.parse('{"port":"8080"}');
console.log(careless.port + 1); // 80801

function parseConfig(text: string): Config {
  const data: unknown = JSON.parse(text);
  if (typeof data !== "object" || data === null) throw new Error("Config must be an object");
  if (!("port" in data) || typeof data.port !== "number") throw new Error("port must be a number");
  if (!("host" in data) || typeof data.host !== "string") throw new Error("host must be a text");
  return { port: data.port, host: data.host };
}

console.log(parseConfig('{"port":8080,"host":"localhost"}').port + 1); // 8081
```

`unknown` forces you to check, and every check narrows the type. In the end there is a real `Config`, without a single `as`. The error message comes at the entrance and says exactly what is wrong.

With large objects this becomes tedious. Libraries such as **Zod** let you write the description once and give you the check **and** the type from it.

## Errors are unknown too {#catch}

In JavaScript you can throw anything, even a text. So in `catch` the type with `strict` is `unknown`:

```ts title="catch.ts" runnable
function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

try {
  JSON.parse("{");
} catch (error) {
  console.log(message(error).length > 0); // true
}
console.log(message("just a text")); // just a text
```

## Converting a JavaScript project {#migration}

You need not convert everything at once:

1. Create a `tsconfig.json` with `"allowJs": true`. JavaScript and TypeScript now live side by side.
2. Rename one file after the other, beginning with those that depend on nothing.
3. If you cannot solve a place right now, write `// @ts-expect-error` with a reason above it. As soon as the error has gone, TypeScript reports the superfluous comment. `@ts-ignore` would stay for ever.
4. Put `tsc --noEmit` into CI, so that no new errors are added.

## Common mistakes {#mistakes}

:::mistake[as for data from outside]
`(await response.json()) as User` checks nothing. If the server changes its answer, your program crashes somewhere quite different.
:::

:::mistake[Relying on the build tool]
Vite and similar tools only remove the types. Without `tsc --noEmit` in CI, type errors reach your users.
:::

:::mistake[Switching off strict because there are too many errors]
Then TypeScript overlooks the most frequent mistakes. It is better to convert file by file.
:::

:::mistake[Packages with types among the normal dependencies]
`@types/...` and `typescript` are needed only during development. Install them with `-D`.
:::

## Practice {#practice}

::exercise{slug="ts-parse-order"}

::exercise{slug="ts-predict-enum"}

::exercise{slug="ts-fix-catch"}

::exercise{slug="ts-complete-project"}

::exercise{slug="ts-config-options"}

::exercise{slug="ts-type-legacy"}

## Check your knowledge {#check}

::knowledge-check
