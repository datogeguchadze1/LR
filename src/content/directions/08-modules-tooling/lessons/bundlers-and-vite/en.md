---
title: Bundlers and Vite
summary: You write many small files with TypeScript, packages and pictures. The browser should receive few, small and well-cached ones. A bundler does the work in between. This lesson shows what happens there, using Vite as the example.
objectives:
  - Explain the tasks of a bundler
  - Create a project with Vite, and build it
  - Understand tree shaking, code splitting and hashed file names
  - Use environment variables without revealing secrets
---

## Why a step in between {#why}

Browsers can load modules by themselves. Why still use a tool? An average project imports hundreds of files, and each one would be a request. Browsers do not understand TypeScript or JSX, and they do not know where the package `date-fns` is. In addition, the files contain comments and long names that nobody needs when the page runs. A bundler solves all of that and gives you a convenient development server as well.

:::beginner
Think of moving house. You could carry every book to the car individually. It is better to pack boxes:

- things that belong together go in the same box (**bundling**)
- what you no longer use stays behind (**tree shaking**)
- air is squeezed out of the bags (**minifying**)
- the winter things are fetched later, when you need them (**code splitting**)

A new project with **Vite** is ready in a minute:

```bash
npm create vite@latest tea-shop
cd tea-shop
npm install
npm run dev      # development server with instant updates
npm run build    # pack the boxes: creates the folder dist
npm run preview  # look at the finished result locally
```

While you are working, `npm run dev` is running. If you save a file, the page shows the change within a fraction of a second.
:::

:::deep

## Two modes, two strategies {#two-modes}

During **development** Vite does not bundle your files at all. It delivers them individually as ES modules and translates each one only when the browser asks for it. Starting therefore hardly depends on the size of the project. Only packages from `node_modules` are prepared once, because some consist of hundreds of files or use CommonJS.

For **production** everything is bundled, because hundreds of successive requests would be slow despite HTTP/2. Since two different routes are involved, always check the result with `npm run build` and `npm run preview` before publishing.

## Hot module replacement {#hmr}

If you save a file, the server informs the browser through a WebSocket. Only the changed module is replaced, and the state of the rest of the page remains. The entries in a half-filled form are still there. If a module cannot be replaced, the page reloads completely.

## When tree shaking fails {#side-effects}

A bundler may remove a module only if it is certain that loading it has no effect. If a file changes something global at the top level, it has to stay. Packages declare with `"sideEffects": false` in `package.json` that all their files are harmless. CommonJS can hardly be analysed, so a single old package may bring its entire contents with it.
:::

## What a bundler does {#tasks}

Beginning at the entry file it follows all imports and builds a graph from them. Then:

| Task              | What happens                                                    | Benefit                              |
| ----------------- | --------------------------------------------------------------- | ------------------------------------ |
| Resolving         | `"date-fns"` becomes a path in `node_modules`                   | Packages can be used                 |
| Translating       | TypeScript, JSX and Sass become JavaScript and CSS              | The browser understands it           |
| Tree shaking      | Unused exports are removed                                      | Less code                            |
| Minifying         | Comments, spaces and long names disappear                       | Smaller files                        |
| Code splitting    | `import(...)` creates separate files                            | Faster start                         |
| Hashing           | `app.js` becomes `app-B7x2k1.js`                                | Files can be cached for a long time  |

## Unused code disappears {#tree-shaking}

```js title="math.js"
export function add(a, b) {
  return a + b;
}
export function hugeSimulation() {
  // 2000 lines
}
```

```js title="main.js"
import { add } from "./math.js";
console.log(add(1, 2));
```

The finished file does not contain `hugeSimulation`, because nobody imports it. The core of the idea is a question of sets:

```js title="shake.js" runnable
const exported = ["add", "subtract", "hugeSimulation"];
const imported = new Set(["add"]);

const kept = exported.filter((name) => imported.has(name));
console.log(kept.join(", ")); // add
```

## Splitting into parts {#code-splitting}

Not every visitor opens the chart page. With a dynamic import, the bundler creates a separate file, which is loaded only then:

```js title="routes.js"
const routes = {
  "/": () => import("./home.js"),
  "/charts": () => import("./charts.js"), // brings the large chart library
};
```

Frameworks such as Next.js do this automatically for each page.

## Names with a fingerprint {#hashing}

The bundler calculates a short **hash** from the content of a file and puts it into the name. If the content changes, so does the name. The server may therefore say: "Keep this file for a year." Only the HTML, which contains the current names, has to be fetched fresh each time. That solves the old problem of visitors seeing outdated files after an update.

## Environment variables {#environment}

Addresses and keys differ between development and production. Vite reads them from `.env` files:

```text title=".env"
VITE_API_URL=https://api.example.com
DATABASE_PASSWORD=secret
```

```js
console.log(import.meta.env.VITE_API_URL); // available
console.log(import.meta.env.DATABASE_PASSWORD); // undefined
```

Only names with the prefix `VITE_` reach your code. Understand this as a warning: such values are **written into the finished JavaScript**, where every visitor can read them. A secret does not become secret by standing in an `.env` file. It belongs on the server.

## The configuration {#config}

Often none is needed. If it is, it looks like this:

```js title="vite.config.js"
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 3000 },
});
```

Besides Vite you will meet **webpack** in older projects, **esbuild** and **Rollup** as fast tools for libraries, and **Turbopack** in Next.js. The terms in this lesson apply to all of them.

## Common mistakes {#mistakes}

:::mistake[Opening dist/index.html with a double-click]
With `file://` browsers do not load modules. Use `npm run preview`.
:::

:::mistake[Putting a secret in a VITE_ variable]
It ends up in the public JavaScript. Let your own server make the request.
:::

:::mistake[Testing only in development mode]
The production version is created in a different way. Look at it before publishing.
:::

:::mistake[Importing a whole library for one function]
`import _ from "lodash"` brings everything. Use `import debounce from "lodash-es/debounce"`, or write the five lines yourself.
:::

## Practice {#practice}

::exercise{slug="bundlers-tree-shake"}

::exercise{slug="bundlers-predict-chunks"}

::exercise{slug="bundlers-fix-env"}

::exercise{slug="bundlers-complete-split"}

::exercise{slug="bundlers-tasks"}

::exercise{slug="bundlers-hash-names"}

## Check your knowledge {#check}

::knowledge-check
