---
title: How JavaScript Engines Work
summary: An engine turns the text of your program into something a processor can run. This lesson follows the code through parsing, bytecode and optimisation, explains what the language specification is for, and shows which performance advice is worth following.
objectives:
  - Describe the path from source text to running machine code
  - Tell the engine, the host environment and the specification apart
  - Explain what hidden classes and deoptimisation are
  - Judge performance advice and measure instead of guessing
---

## Why this matters {#why}

You can write good programs without knowing how an engine works. The knowledge helps in three situations: when an error appears before any line has run, when a feature exists in the browser but not in Node.js, and when somebody claims that one way of writing a loop is "faster". In each case it helps to know who is responsible for what.

:::beginner
A processor does not understand JavaScript. It only knows very simple instructions, such as "add these two numbers". The **engine** is the program that translates your text into such instructions and runs them.

The work happens in steps:

1. **Read**: the engine reads the text and splits it into words and symbols.
2. **Understand**: it checks that they form valid code and builds a plan of the program. If a bracket is missing, you get a `SyntaxError` here, before anything runs.
3. **Run**: it executes the plan, line by line.
4. **Improve**: it watches which parts run often and prepares faster versions of them.

Each browser contains an engine. Chrome and Edge use one called V8, Firefox uses SpiderMonkey, and Safari uses JavaScriptCore. Node.js uses V8 without a browser around it.

The engine only knows the language itself. `console`, `document` and `setTimeout` come from the **environment** in which the engine runs:

```js runnable
console.log(typeof Array); // function
console.log(typeof Promise); // function
console.log(typeof Math.max); // function
```

Those three belong to the language and exist everywhere. `document` exists only in a browser page, and a Node.js module such as `fs` only in Node.js.
:::

:::deep

## Shapes {#shapes}

An object looks like a dictionary, but searching for every property by name would be slow. Engines therefore group objects by their **shape**, which V8 calls a hidden class or map. A shape lists the property names and the position where each value is stored. Objects created in the same way share one shape.

```js
const a = { x: 1, y: 2 };
const b = { x: 5, y: 9 }; // same shape as a
const c = { y: 2, x: 1 }; // different order, different shape
```

## Inline caches {#inline-caches}

At every place in the code that reads a property, the engine remembers which shape it saw and where the value was. If the next object has the same shape, the value can be fetched directly. A place that always sees one shape is **monomorphic** and fast. With a few shapes it is polymorphic, and with many it is **megamorphic** and falls back to a general lookup.

This explains a sensible habit: create objects of one kind with all their properties, always in the same order, for example in one function or class. Adding properties later or removing them with `delete` creates additional shapes.

## Speculation and deoptimisation {#deoptimisation}

JavaScript does not declare types, so an optimising compiler has to guess. If a function has always received whole numbers, it generates machine code for whole numbers, plus a quick check. When the check fails one day, because a string arrives, the optimised code is thrown away and execution continues in the interpreter. That is **deoptimisation**. The result is still correct, only slower for a while.

```js runnable
function add(a, b) {
  return a + b;
}

for (let i = 0; i < 10000; i++) add(i, 1); // the engine learns: numbers

console.log(add(2, 3)); // 5
console.log(add("2", 3)); // 23
```

Both calls give the right result. Whether the engine optimised or deoptimised in between is never visible in the output.
:::

## From text to instructions {#pipeline}

| Step              | Input      | Output             | What happens                                     |
| ----------------- | ---------- | ------------------ | ------------------------------------------------ |
| Scanning          | Text       | Tokens             | `let x = 5` becomes `let`, `x`, `=`, `5`         |
| Parsing           | Tokens     | Syntax tree (AST)  | Structure is recognised, syntax errors are found |
| Compilation       | AST        | Bytecode           | Compact instructions for an interpreter          |
| Interpretation    | Bytecode   | Results            | The program runs and statistics are collected    |
| Optimisation      | Bytecode and statistics | Machine code | Frequently used functions become faster  |

Translating while the program is running is called **just-in-time compilation**, or JIT. It is a compromise. Starting quickly matters, so the first version is simple. Only code that runs often is worth the time an optimising compiler needs. V8 has several such tiers, and each one takes longer to compile but produces faster code.

Functions that are not called right away are at first only checked for syntax. They are compiled fully when they are needed, so unused code costs less, although it still has to be downloaded and scanned.

## Scanning in practice {#scanning}

The first step is easy to imitate. This small scanner splits a calculation into tokens:

```js title="scanner.js" runnable
function scan(text) {
  return text.match(/\d+|[+*]/g) ?? [];
}

const tokens = scan("12 + 3*4");
console.log(tokens.join(" | ")); // 12 | + | 3 | * | 4
```

A parser would now recognise that `3 * 4` belongs together and build a tree from the tokens. Tools such as Prettier, ESLint and TypeScript begin with exactly these two steps.

## Engine, host and specification {#roles}

| Who                  | Responsible for                                                  | Examples                              |
| -------------------- | ---------------------------------------------------------------- | ------------------------------------- |
| **Specification**    | What the language means                                          | ECMA-262, published by TC39           |
| **Engine**           | Running code as the specification demands                        | V8, SpiderMonkey, JavaScriptCore      |
| **Host**             | Everything around it: input, output, timers, the event loop      | Browser, Node.js, Deno                |

The specification uses its own vocabulary. **Abstract operations** such as `ToNumber` are named steps of an explanation and not functions you can call. Double square brackets, as in `[[Prototype]]`, mark **internal slots**, which are part of the description. An engine may do something completely different inside, as long as the result is the same.

New features go through stages at TC39, from stage 0 for an idea to stage 4 for a finished proposal. Features at stage 4 become part of the next yearly edition.

## Which advice is worth following {#advice}

The following habits help engines and readers alike:

- Create similar objects in the same way, with the same properties.
- Keep one variable for one kind of value.
- Keep functions small, so that the frequently used parts can be optimised.

And these are rarely worth it:

- Replacing `for...of` or `map` with another kind of loop for speed alone.
- Avoiding short-lived objects everywhere.
- Copying an old article about "V8 tricks". Engines change several times a year.

In typical web programs the time is spent elsewhere: waiting for the network, changing the page too often, loading too much code, or using an algorithm that does unnecessary work. Measure with the **Performance** panel before you change anything.

## Common mistakes {#mistakes}

:::mistake[Trusting a tiny benchmark]
An engine may notice that a result is never used and remove the whole calculation. Such a test measures nothing. Measure real tasks in the real program.
:::

:::mistake[Expecting browser objects in Node.js]
`document is not defined` does not mean that Node.js is broken. `document` is part of the browser, not of the language.
:::

:::mistake[Trying to catch a syntax error in the same file]
The file is parsed as a whole before its first line runs, so `try` in the same file cannot help. Editors and linters find these errors while you type.
:::

:::mistake[Calling JavaScript an interpreted language]
That was true for the first engines. Today the same function may run as bytecode in the morning and as optimised machine code a moment later.
:::

## Practice {#practice}

::exercise{slug="engines-tokenizer"}

::exercise{slug="engines-predict-parse"}

::exercise{slug="engines-fix-shape"}

::exercise{slug="engines-complete-pipeline"}

::exercise{slug="engines-who-provides"}

::exercise{slug="engines-evaluate"}

## Check your knowledge {#check}

::knowledge-check
