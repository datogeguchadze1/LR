---
title: ES Modules
summary: A module is a file that decides for itself what others may use. This lesson shows export and import in all their forms, what a live binding is, in which order modules run, and how to load code only when it is needed.
objectives:
  - Share code with named and default exports
  - Explain how modules differ from classic scripts
  - Predict the order in which modules run
  - Load modules on demand with dynamic import
---

## Why modules {#why}

In a single file with five thousand lines, everything can change everything. Nobody dares to delete a function, because it might be used somewhere. In the past, several `<script>` files shared one global space, and two variables with the same name quietly overwrote each other. Modules solve both problems. Each file has its own space, and at its edge it says clearly what goes in and what comes out.

:::beginner
Think of a workshop with a counter. In the back there are many tools and half-finished parts. Customers see only what lies on the counter.

A file is such a workshop. `export` puts something on the counter:

```js title="price.js"
const TAX = 0.18; // stays inside

export function withTax(price) {
  return price * (1 + TAX);
}
```

`import` fetches it from there:

```js title="shop.js"
import { withTax } from "./price.js";

console.log(withTax(100)); // 118
```

Nobody outside can see `TAX`. If you change it or rename it, no other file breaks.

So that the browser treats a file as a module, you write:

```html
<script type="module" src="shop.js"></script>
```
:::

:::deep

## Live bindings {#live-bindings}

An import is not a copy but a **live, read-only connection** to the variable of the other module. If the exporting module changes it, all importing modules see the new value. They cannot assign to it themselves:

```js title="counter.js"
export let count = 0;
export function increase() {
  count++;
}
```

```js title="main.js"
import { count, increase } from "./counter.js";

console.log(count); // 0
increase();
console.log(count); // 1
count = 5; // TypeError: Assignment to constant variable.
```

## Three phases {#phases}

Before any line runs, the engine reads all the files and follows their imports (**construction**), connects exports with imports (**linking**), and only then runs the code (**evaluation**). That is why `import` works only with a fixed text at the top level, and why a misspelled name is reported before the program starts. This fixed structure also makes it possible for bundlers to leave out unused exports, which is called **tree shaking**.

## Cycles {#cycles}

If `a.js` imports from `b.js` and `b.js` from `a.js`, one of the two runs first and finds the variables of the other not yet initialised. Functions declared with `function` work, because they are hoisted, whereas `const` and `class` throw a `ReferenceError`. As long as the values are used only later, inside functions, a cycle causes no harm. It usually shows, however, that something common belongs in a third file.

## Top-level await {#top-level-await}

In a module you may use `await` outside functions. Everything that imports this module waits for it. That is convenient for a configuration but can delay the start of the whole application.
:::

## The forms of export and import {#forms}

```js title="math.js"
export const PI = 3.14159; // directly with the declaration
export function area(radius) {
  return PI * radius ** 2;
}

function helper() {}
export { helper as internalHelper }; // later, under a different name

export default class Circle {} // at most one per file
```

```js title="use.js"
import Circle from "./math.js"; // default: choose the name freely, without brackets
import { PI, area } from "./math.js"; // named: exactly this name
import { area as circleArea } from "./math.js"; // renamed
import * as math from "./math.js"; // everything as one object: math.PI
import "./styles-setup.js"; // only run it, without importing anything
```

| Named export                                | Default export                                      |
| ------------------------------------------- | --------------------------------------------------- |
| Any number per file                         | One per file                                        |
| The name is fixed, typing errors are reported | Everyone can call it something else               |
| Editors can add the import automatically    | Common when a file contains exactly one thing       |

Many teams prefer named exports, because then one thing has the same name everywhere.

## What is different in a module {#differences}

| Classic script                        | Module                                             |
| ------------------------------------- | -------------------------------------------------- |
| Variables at the top level are global | Variables belong to the file                       |
| Strict mode only on request           | Always strict mode                                 |
| `this` at the top is `window`         | `this` at the top is `undefined`                   |
| Blocks reading the page               | Runs after reading, as if with `defer`             |
| Runs every time it is included        | Runs **once**, no matter how often it is imported  |

The last line is important. A module is evaluated only once, and all importing files share the same result. A variable in it is therefore shared state.

## In which order does it run? {#order}

Dependencies always come first. The module that imports something waits until all the imported ones are finished, in the order of the import lines. You can imitate this with a few lines:

```js title="order.js" runnable
const imports = {
  "main.js": ["cart.js", "user.js"],
  "cart.js": ["price.js"],
  "user.js": ["price.js"],
  "price.js": [],
};
const finished = new Set();

function run(name) {
  if (finished.has(name)) return; // every module runs only once
  finished.add(name);
  imports[name].forEach(run);
  console.log(name); // price.js, then cart.js, then user.js, then main.js
}

run("main.js");
```

`price.js` is needed twice but runs only once.

## Loading when needed {#dynamic}

`import(...)` as a function returns a promise. With it you load large parts only when somebody needs them:

```js title="editor.js"
button.addEventListener("click", async () => {
  const { openEditor } = await import("./editor-module.js");
  openEditor();
});
```

A default export is then found under the name `default`: `const { default: Chart } = await import("./chart.js")`.

## Paths {#paths}

| Form                 | Meaning                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| `"./price.js"`       | In the same folder. The browser and Node.js require the file extension   |
| `"../shared/log.js"` | One folder up                                                            |
| `"lodash-es"`        | A package. Node.js and bundlers find it, browsers only with an import map |

## Common mistakes {#mistakes}

:::mistake[Mixing up brackets]
`import area from "./math.js"` asks for the default export. Named exports need brackets: `import { area } from "./math.js"`.
:::

:::mistake[Opening the page as a file]
With `file://` the browser refuses to load modules. Use a development server.
:::

:::mistake[Forgetting the extension]
`import "./price"` works with many bundlers but not in the browser and not in Node.js.
:::

:::mistake[One file that exports everything again]
A large `index.js` with hundreds of `export *` makes starting slower and creates cycles. Import directly from the file that contains the function.
:::

## Practice {#practice}

::exercise{slug="modules-public-surface"}

::exercise{slug="modules-predict-binding"}

::exercise{slug="modules-fix-shared-state"}

::exercise{slug="modules-complete-imports"}

::exercise{slug="modules-true-statements"}

::exercise{slug="modules-load-order"}

## Check your knowledge {#check}

::knowledge-check
