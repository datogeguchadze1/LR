---
title: Hoisting and Strict Mode
summary: Before a scope runs, JavaScript already knows every name declared in it. This lesson explains what that means for var, let, const, functions and classes, and how strict mode turns silent mistakes into visible errors.
objectives:
  - Explain hoisting as the preparation of a scope before it runs
  - Predict what happens when a name is used before its declaration
  - Describe what strict mode changes and where it is active automatically
  - Arrange code so that hoisting never surprises a reader
---

## Why this matters {#why}

Some functions can be called above the line where they are written, and others cannot. Some variables give `undefined` too early, and others stop the program. These differences look random until you see the single mechanism behind them. Strict mode belongs to the same topic, because it decides which careless mistakes are reported and which pass unnoticed.

:::beginner
JavaScript works through a piece of code in two steps. First it looks for all declarations and notes their names. Then it runs the lines from top to bottom. The effect of the first step is called **hoisting**.

Functions written with the keyword `function` are completely ready after the first step. That is why you can call them early:

```js runnable
console.log(greet("Ana")); // Hello Ana

function greet(name) {
  return `Hello ${name}`;
}
```

Variables are different. Their name is known, but the value is only assigned when the line with `=` runs. With `let` and `const`, using the name too early is an error:

```js runnable
try {
  console.log(total);
  const total = 5;
} catch (error) {
  console.log(error.name); // ReferenceError
}
```

In everyday work the rule is short. Declare variables before you use them. Functions may stand below, if that makes the file easier to read.
:::

:::deep

## Creating a scope {#instantiation}

When a function is called, the engine creates an Environment Record and fills it before the first statement runs. For each kind of declaration it does something different:

| Declaration        | Name exists from the start of | Value before its line                |
| ------------------ | ----------------------------- | ------------------------------------ |
| `function f() {}`  | the scope                     | the complete function                |
| `var x`            | the enclosing function        | `undefined`                          |
| `let x`, `const x` | the block                     | uninitialised, reading throws        |
| `class A {}`       | the block                     | uninitialised, reading throws        |
| `import`           | the module                    | linked before the module runs        |

The word "hoisting" suggests that lines are moved to the top. Nothing is moved. The names are simply registered earlier than the code runs.

## A hoisted name hides the outer one {#shadowing}

The dead zone begins at the start of the block, not at the point of use. An inner declaration therefore hides the outer variable in the whole block, even in the lines above it:

```js runnable
const level = "outer";

function show() {
  try {
    console.log(level);
  } catch (error) {
    console.log(error.name); // ReferenceError
  }
  const level = "inner";
  return level;
}

console.log(show()); // inner
```

If the inner `level` did not exist yet, the first line would print `outer`. It throws instead, which proves that the name is already registered. Even `typeof` throws inside the dead zone, although it is safe for names that do not exist at all.

## Function expressions follow their variable {#expressions}

Only declarations are ready early. A function stored in a variable follows the rules of that variable. With `var`, the name is `undefined` at first, so calling it gives a `TypeError` and not a `ReferenceError`:

```js runnable
try {
  run();
} catch (error) {
  console.log(error.name); // TypeError
}

var run = function () {
  return "running";
};

console.log(run()); // running
```
:::

## Strict mode {#strict-mode}

Early JavaScript accepted many mistakes silently. Since those programs still have to work, the language got a second, stricter mode. You switch it on with the text `"use strict"` as the first statement of a file or function.

```js runnable
function assign() {
  "use strict";
  try {
    misspelledName = 5;
  } catch (error) {
    return error.name;
  }
}

console.log(assign()); // ReferenceError
```

Without strict mode the assignment would have created a global variable called `misspelledName`.

| Situation                              | Without strict mode              | In strict mode    |
| -------------------------------------- | -------------------------------- | ----------------- |
| Assigning to an undeclared name        | Creates a global variable        | `ReferenceError`  |
| Writing to a read-only property        | Ignored                          | `TypeError`       |
| Adding a property to a frozen object   | Ignored                          | `TypeError`       |
| `this` in a plain function call        | The global object                | `undefined`       |
| Two parameters with the same name      | Allowed                          | `SyntaxError`     |

## Where strict mode is already active {#where}

You rarely have to write the directive today. Strict mode is always active in:

- ES modules, which means every file that is loaded with `type="module"` or uses `import` and `export`
- the bodies of classes

Frameworks and bundlers work with modules, so almost all new code is strict. You need the directive mainly in classic scripts.

## Real-world use {#uses}

Because function declarations are ready early, a file can tell its story from top to bottom. The main function comes first, and the details follow:

```js title="invoice.js" runnable
console.log(createInvoice([20, 15])); // Total: 41.30

function createInvoice(prices) {
  const net = sum(prices);
  return `Total: ${format(addTax(net))}`;
}

function sum(prices) {
  return prices.reduce((total, price) => total + price, 0);
}

function addTax(amount) {
  return amount * 1.18;
}

function format(amount) {
  return amount.toFixed(2);
}
```

With arrow functions in `const` the order inside `createInvoice` would still work, as long as every `const` has run before `createInvoice` is called for the first time.

## Common mistakes {#mistakes}

:::mistake[Calling an arrow function above its line]
`start(); const start = () => {};` throws a `ReferenceError`. Move the call below, or write a function declaration.
:::

:::mistake[Writing "use strict" too late]
The directive counts only as the first statement of a file or function. After any other statement it is just an unused text.
:::

:::mistake[Relying on undefined from var]
Code that reads a `var` before its assignment usually contains a bug that nobody has noticed yet. With `let` and `const` you would see it immediately.
:::

:::mistake[Using a class before its declaration]
Classes look like functions, but they have a dead zone. `new User()` above `class User {}` throws a `ReferenceError`.
:::

## Practice {#practice}

::exercise{slug="hoisting-run-actions"}

::exercise{slug="hoisting-predict-types"}

::exercise{slug="hoisting-fix-order"}

::exercise{slug="hoisting-complete-strict"}

::exercise{slug="hoisting-which-throw"}

::exercise{slug="hoisting-try-set"}

## Check your knowledge {#check}

::knowledge-check
