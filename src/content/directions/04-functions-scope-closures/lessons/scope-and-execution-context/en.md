---
title: Scope and Execution Context
summary: Scope decides which names a piece of code can see. The call stack decides which function is running and where it returns to. Together they explain how JavaScript finds a variable and how it keeps track of nested calls.
objectives:
  - Name the kinds of scope and find the scope a variable belongs to
  - Follow the scope chain from the inside out
  - Read the call stack and explain a stack overflow
  - Separate where a function is written from where it is called
---

## Why this matters {#why}

Two questions come up every day while programming. "Why is this variable not defined here?" is a question about scope. "How did the program get to this line?" is a question about the call stack. If you can answer both calmly, error messages and the debugger become easy to use.

:::beginner
**Scope** is the area in which a name is known. Imagine nested rooms with glass walls that you can only look through from the inside. From an inner room you see everything in the rooms around it. From outside you cannot look in.

```js runnable
const city = "Tbilisi"; // outer room

function showAddress() {
  const street = "Rustaveli"; // inner room
  console.log(`${street}, ${city}`); // Rustaveli, Tbilisi
}

showAddress();
console.log(typeof street); // undefined
```

The function can see `city`, because `city` is outside and the function is inside. The last line is outside and cannot see `street`.

When a function calls another function, JavaScript remembers where it has to continue afterwards. It works like a pile of books: the newest call lies on top, and only the top one is active. When it finishes, it is taken away, and the one below continues.

```js runnable
function inner() {
  console.log("inner"); // inner
}

function outer() {
  console.log("outer starts"); // outer starts
  inner();
  console.log("outer ends"); // outer ends
}

outer();
```

This pile is called the **call stack**.
:::

:::deep

## What an execution context contains {#execution-context}

For every function call the engine creates an **execution context**. It holds the state needed to run and later resume the function:

- the **lexical environment**, where names declared with `let`, `const` and `class` are looked up
- the **variable environment**, which holds the `var` declarations of the function
- the function itself, the realm with its built-in objects, and the current position in the code

The value of `this` is stored in the function's Environment Record. The execution contexts form the stack, and the topmost one is the **running execution context**.

## Two different chains {#two-chains}

The call stack is dynamic. It depends on who called whom. The scope chain is static. It is determined by where the function is written. The two are independent of each other:

```js runnable
const name = "global";

function printName() {
  console.log(name); // global
}

function caller() {
  const name = "caller";
  printName();
}

caller();
```

`printName` is called from `caller`, but it is written at the top level. Its outer environment is therefore the global one, and the local `name` of `caller` plays no part. This is called **lexical scoping**.

## Entering a block {#blocks}

A block does not create an execution context, only a new Environment Record that becomes the current lexical environment until the block ends. That is why entering a block is cheap and does not appear in a stack trace.

## Stack depth {#stack-depth}

Each context needs memory. If calls never return, the limit is reached and the engine throws a `RangeError`:

```js runnable
function forever() {
  return forever();
}

try {
  forever();
} catch (error) {
  console.log(error.name); // RangeError
}
```

The specification describes proper tail calls, which would let this example run without growing the stack. Among the large engines only JavaScriptCore has implemented them, so do not rely on them.
:::

Go through a small program step by step and watch the frames come and go:

::visualization{id="call-stack"}

## Kinds of scope {#kinds}

| Scope        | Created by                              | Contains                                      |
| ------------ | --------------------------------------- | --------------------------------------------- |
| **Global**   | The program itself                      | Names visible everywhere                      |
| **Module**   | Each file loaded as a module            | Top-level names of that file                  |
| **Function** | Each call of a function                 | Parameters, and everything declared inside    |
| **Block**    | `{ }` after `if`, `for`, `while`, `try` | `let`, `const` and `class` declared inside    |

`var` ignores block scope and belongs to the enclosing function. That is the main reason to avoid it.

In a module, names at the top level stay inside the file. In a classic script they are shared with all other scripts on the page, so two scripts can easily get in each other's way.

## The scope chain {#scope-chain}

When code uses a name, JavaScript searches the current scope first. If the name is not there, the search moves to the surrounding scope, and so on up to the global scope. The first match wins. If there is none, a `ReferenceError` is thrown.

```js runnable
const a = "global a";
const b = "global b";

function outer() {
  const b = "outer b";

  if (true) {
    const c = "block c";
    console.log(a); // global a
    console.log(b); // outer b
    console.log(c); // block c
  }
}

outer();
```

The search only goes outwards, never inwards and never sideways into another function.

## Reading a stack trace {#stack-trace}

An error records the call stack at the moment it was created. Read it from the top:

```text
TypeError: price.toFixed is not a function
    at formatPrice (shop.js:4:16)
    at renderItem (shop.js:11:10)
    at renderCart (shop.js:18:5)
```

The error occurred in `formatPrice`, which was called by `renderItem`, which was called by `renderCart`. The faulty line is the first one, but the cause is often further down: somebody passed the wrong value.

In the browser's developer tools you can stop the program at any line with a **breakpoint**. The panel then shows the call stack and, for the selected function, all scopes with their current values.

## Real-world use {#uses}

Keep each name in the smallest scope that needs it. Then a reader only has to look at a few lines to know everything that can happen to a variable:

```js title="report.js" runnable
function createReport(orders) {
  let total = 0;

  for (const order of orders) {
    const discount = order.total > 100 ? 0.1 : 0; // only needed in the loop
    total += order.total * (1 - discount);
  }

  return `Orders: ${orders.length}, total: ${total}`;
}

console.log(createReport([{ total: 50 }, { total: 200 }])); // Orders: 2, total: 230
```

## Common mistakes {#mistakes}

:::mistake[Declaring a result inside the block]
A `const result` inside an `if` block is gone after the closing brace. Declare the variable before the block if you need it afterwards.
:::

:::mistake[Hiding an outer variable by accident]
`let count = 0` inside a function creates a second `count`, and the outer one never changes. Linters can warn about this with the rule `no-shadow`.
:::

:::mistake[Expecting a function to see its caller's variables]
A function sees the scope in which it was written. Values from the caller must be passed as arguments.
:::

:::mistake[Looking only at the first line of a stack trace]
The first line shows where the program noticed the problem. Follow the trace down to the place where the wrong value came from.
:::

## Practice {#practice}

::exercise{slug="scope-resolve-name"}

::exercise{slug="scope-predict-lookup"}

::exercise{slug="scope-fix-shadow"}

::exercise{slug="scope-complete-block"}

::exercise{slug="scope-visible-names"}

::exercise{slug="scope-call-trace"}

## Check your knowledge {#check}

::knowledge-check
