---
title: CommonJS and Interoperability
summary: Before JavaScript had modules of its own, Node.js invented require and module.exports. Millions of packages still use them. This lesson shows how CommonJS works, how it differs from ES modules, and what to do when both meet.
objectives:
  - Read and write CommonJS modules
  - Explain how require finds and caches a module
  - Tell Node.js which kind of module a file is
  - Solve the typical errors when mixing both systems
---

## Why you still meet it {#why}

"require is not defined" or "Cannot use import statement outside a module": sooner or later everybody sees one of these two messages. They appear because JavaScript has two module systems. New code uses `import`. But older packages, configuration files and answers on the internet use `require`. You do not have to write it any more, but you should be able to read it.

:::beginner
Imagine two countries with different power sockets. Both supply the same electricity, but the plugs do not fit. The newer standard is ES modules, and the older one is **CommonJS**.

The same thing in both:

```js title="price.js (ES module)"
export function withTax(price) {
  return price * 1.18;
}
```

```js title="price.js (CommonJS)"
function withTax(price) {
  return price * 1.18;
}

module.exports = { withTax };
```

And using it:

```js
import { withTax } from "./price.js"; // ES module
const { withTax } = require("./price"); // CommonJS
```

`module.exports` is an ordinary object. Whatever you put into it is what others receive. `require` is an ordinary function that returns this object.
:::

:::deep

## A function around every file {#wrapper}

CommonJS needs no new syntax. Before running, Node.js wraps each file in a function:

```js
(function (exports, require, module, __filename, __dirname) {
  // your code
});
```

That is where `require` and `__dirname` come from, and why variables do not become global. In ES modules they do not exist. Instead there are `import.meta.dirname` and `import.meta.filename`.

## Values instead of connections {#copies}

`const { count } = require("./counter")` copies the current value into a new variable. If the module changes `count` later, you do not notice. With ES modules the connection stays alive. `require` runs synchronously at the moment it is reached, so it may also stand in a condition or a loop. This makes it impossible to know the dependencies reliably in advance, and tree shaking is correspondingly weak.

## Double instances {#dual-package}

Some packages deliver both versions. If one part of your program loads the CommonJS version and another the ES version, both exist side by side. Then `instanceof` fails, and shared state is duplicated. This is known as the **dual package hazard**.
:::

## How require works {#require}

When you call `require("./price")`, four things happen:

1. **Resolve**: the text becomes a full file path. `./price` may mean `price.js`, `price.json` or `price/index.js`.
2. **Look in the cache**: if the file has already been loaded, the result comes from there.
3. **Run**: otherwise the file is executed, with an empty `module.exports`.
4. **Return**: the result is `module.exports`.

The core fits into a few lines:

```js title="mini-require.js" runnable
const files = {
  "./price": (module) => {
    console.log("running price"); // running price
    module.exports = { tax: 0.18 };
  },
};
const cache = {};

function miniRequire(path) {
  if (cache[path]) return cache[path].exports;
  const module = (cache[path] = { exports: {} });
  files[path](module);
  return module.exports;
}

const first = miniRequire("./price");
const second = miniRequire("./price");
console.log(first === second); // true
```

The module runs only once, and both receive the same object.

## exports is only a shortcut {#exports-shortcut}

At the beginning `exports` points to the same object as `module.exports`. You may therefore add something to it. If you assign a new value, however, the connection is broken:

```js title="shortcut.js" runnable
function load(code) {
  const module = { exports: {} };
  code(module, module.exports);
  return module.exports;
}

const good = load((module, exports) => {
  exports.name = "tea"; // adds to the shared object
});
const bad = load((module, exports) => {
  exports = { name: "tea" }; // only changes the local variable
});

console.log(good.name); // tea
console.log(bad.name); // undefined
```

If you want to replace the whole object, write `module.exports = ...`.

## Which kind is a file? {#which-kind}

| File extension | Meaning in Node.js                                              |
| -------------- | --------------------------------------------------------------- |
| `.mjs`         | Always an ES module                                             |
| `.cjs`         | Always CommonJS                                                 |
| `.js`          | Depends on `"type"` in the nearest `package.json`               |

With `"type": "module"`, all `.js` files are ES modules, and with `"commonjs"` they are CommonJS. Enter the field in new projects explicitly, so that nobody has to guess.

## Using both together {#interop}

**CommonJS in an ES module**: works with an ordinary import. `module.exports` becomes the default export:

```js
import legacy from "old-package"; // always works
import { helper } from "old-package"; // often works, if Node.js can recognise the names
```

**An ES module in CommonJS**: in current Node.js versions `require` works, as long as the module has no top-level `await`. In older versions you need the dynamic form, which works everywhere:

```js
async function main() {
  const { default: chalk } = await import("chalk");
}
```

## Reading the messages {#messages}

| Message                                         | Meaning and solution                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `Cannot use import statement outside a module`  | The file counts as CommonJS. Set `"type": "module"` or use `.mjs`             |
| `require is not defined`                        | The file is an ES module. Use `import`, or name it `.cjs`                     |
| `does not provide an export named 'x'`          | Import the default and then take `x` from it                                  |
| `ERR_REQUIRE_ESM`                               | Old Node.js version. Use `await import(...)` or update                        |

## Common mistakes {#mistakes}

:::mistake[Mixing both systems in one file]
`import` and `module.exports` do not work together. Decide on one per file.
:::

:::mistake[Replacing exports]
`exports = function () {}` exports nothing. Use `module.exports = ...`.
:::

:::mistake[Forgetting .default]
`const chart = await import("./chart.js")` returns the module object. The default export is in `chart.default`.
:::

:::mistake[Writing new code in CommonJS]
ES modules are the standard in browsers, Node.js and all modern tools. Use CommonJS only where an old project requires it.
:::

## Practice {#practice}

::exercise{slug="commonjs-build-require"}

::exercise{slug="commonjs-predict-cache"}

::exercise{slug="commonjs-fix-exports"}

::exercise{slug="commonjs-complete-translation"}

::exercise{slug="commonjs-or-esm"}

::exercise{slug="commonjs-default-helper"}

## Check your knowledge {#check}

::knowledge-check
