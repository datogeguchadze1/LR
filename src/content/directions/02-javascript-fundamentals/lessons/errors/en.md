---
title: Errors and try/catch
summary: Errors tell you what went wrong and where. This lesson covers reading error messages, the common error types, handling failures with try/catch, and throwing errors of your own when a function cannot do its job.
objectives:
  - Read an error message and find the line that caused it
  - Recognise SyntaxError, ReferenceError, TypeError and RangeError
  - Handle an expected failure with try, catch and finally
  - Throw meaningful errors and decide where to handle them
---

## Why errors matter {#why}

Every program meets situations it cannot handle: a file is missing, a server does not answer, a user types letters into a number field. An error is the way JavaScript says "I cannot continue from here". Learning to read errors makes you faster at fixing bugs, and learning to handle them keeps one small failure from stopping the whole program.

:::beginner
When something goes wrong, JavaScript stops and shows a message in the console. A message has three useful parts:

```text
TypeError: Cannot read properties of undefined (reading 'name')
    at showUser (app.js:12:20)
    at start (app.js:3:3)
```

- **The type**, `TypeError`, says what kind of problem it is.
- **The description** says what happened. Here the program tried to read `name` from something that is `undefined`.
- **The place**, `app.js:12:20`, gives the file, the line and the column. Start looking there.

The lines below show which function called which, with the newest at the top.

You can tell JavaScript what to do when a certain part fails. Put the risky code into `try` and the reaction into `catch`:

```js title="settings.js" runnable
const text = "this is not JSON";

try {
  const settings = JSON.parse(text);
  console.log(settings.theme);
} catch (error) {
  console.log("Using the default settings"); // Using the default settings
}

console.log("The program continues"); // The program continues
```

If a line inside `try` fails, the rest of the `try` block is skipped and `catch` runs. Without `try` the program would have stopped at `JSON.parse`, and the last line would never have run.
:::

:::deep

## How an exception travels {#propagation}

`throw` ends the current function immediately. If the function has no surrounding `try`, the exception moves to the caller, then to the caller's caller, and so on until a `catch` is found. This is called **propagation**, and leaving a function this way is called unwinding the stack. If nobody catches the exception, the browser reports it in the console and the current task ends. In Node.js the process ends by default.

```js runnable
function readPrice(text) {
  const price = Number(text);
  if (Number.isNaN(price)) {
    throw new TypeError("Price must be a number");
  }
  return price;
}

function total(texts) {
  let sum = 0;
  for (const text of texts) {
    sum += readPrice(text);
  }
  return sum;
}

try {
  console.log(total(["10", "x", "5"]));
} catch (error) {
  console.log(`${error.name} - ${error.message}`); // TypeError - Price must be a number
}
```

`total` knows nothing about the failure. The exception passes through it to the place that can decide what to do.

## Handle what you expect, pass on the rest {#rethrow}

A `catch` block receives every exception from its `try` block, including ones caused by your own typing mistakes. Check the kind of error and throw it again if it is not the one you planned for. The `cause` option keeps the original error when you replace it with a clearer one.

```js runnable
function loadSettings(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("The settings file is damaged", { cause: error });
    }
    throw error;
  }
}

try {
  loadSettings("{");
} catch (error) {
  console.log(error.message); // The settings file is damaged
  console.log(error.cause.name); // SyntaxError
}
```

## finally always runs {#finally}

The `finally` block runs after `try` and `catch`, even if they contain `return` or throw again. Use it to clean up. Do not put `return` into `finally`, because it replaces the result or hides the exception.

```js runnable
function work() {
  try {
    return "result";
  } finally {
    console.log("cleaning up"); // cleaning up
  }
}

console.log(work()); // result
```
:::

## The common error types {#types}

| Type             | Typical cause                                             |
| ---------------- | --------------------------------------------------------- |
| `SyntaxError`    | The code cannot be read: a missing bracket or quote       |
| `ReferenceError` | A name that does not exist, often a typing mistake        |
| `TypeError`      | A value has the wrong type, such as calling a non-function |
| `RangeError`     | A value is outside the allowed range                      |

A `SyntaxError` in your file is found before any line runs, so `try` in the same file cannot catch it. The others occur while the program is running.

```js runnable
const checks = [
  () => missingName,
  () => null.length,
  () => (5).toFixed(200),
  () => JSON.parse("{"),
];

for (const check of checks) {
  try {
    check();
  } catch (error) {
    console.log(error.name); // ReferenceError, then TypeError, then RangeError, then SyntaxError
  }
}
```

## Throwing your own errors {#throw}

A function that receives impossible input should say so immediately. Returning a wrong number would let the mistake travel through the program and appear somewhere else, far away from its cause.

```js runnable
function divide(a, b) {
  if (b === 0) {
    throw new RangeError("Cannot divide by zero");
  }
  return a / b;
}

console.log(divide(10, 4)); // 2.5

try {
  divide(1, 0);
} catch (error) {
  console.log(error.message); // Cannot divide by zero
}
```

Always throw an `Error` object, not a plain text. Only an `Error` records the place where it was created.

## When not to use try/catch {#when-not}

Many failures can be avoided with a simple check, and a check is easier to read:

```js runnable
const user = { name: "Ana" };

console.log(user.address?.city); // undefined
console.log(user.address?.city ?? "No city"); // No city
```

`?.` is **optional chaining**. It stops and gives `undefined` if the value before it is `null` or `undefined`, instead of throwing a `TypeError`.

Use `try`/`catch` for things you cannot check beforehand, such as parsing text from outside, reading files and network requests. Use a condition for ordinary cases, such as an empty field.

## Real-world use {#uses}

```js title="cart-storage.js" runnable
function loadCart(text) {
  if (!text) {
    return []; // nothing saved yet: an ordinary case
  }
  try {
    const cart = JSON.parse(text);
    return Array.isArray(cart) ? cart : [];
  } catch {
    return []; // damaged data: start with an empty cart
  }
}

console.log(loadCart("").length); // 0
console.log(loadCart('["tea","mug"]').length); // 2
console.log(loadCart("{broken").length); // 0
```

Saved data may be missing, damaged or of the wrong shape. The function handles all three cases, and the rest of the shop always receives an array. `catch` can be written without a parameter when the error itself is not needed.

## Common mistakes {#mistakes}

:::mistake[An empty catch block]
`catch {}` hides every problem, including your own bugs. At least report the error with `console.error(error)`, unless ignoring it is a deliberate decision that you explain in a comment.
:::

:::mistake[Too much code inside try]
If twenty lines are in the `try` block, you no longer know which one failed. Keep only the risky step inside.
:::

:::mistake[Expecting try/catch to catch later errors]
A callback passed to `setTimeout` runs after the `try` block has finished, so its errors are not caught. Put `try` inside the callback.
:::

:::mistake[Ignoring the first error]
One error often causes several others. Start with the first message in the console, not with the last.
:::

## Practice {#practice}

::exercise{slug="errors-safe-parse"}

::exercise{slug="errors-predict-order"}

::exercise{slug="errors-fix-hidden"}

::exercise{slug="errors-complete-throw"}

::exercise{slug="errors-choose-check"}

::exercise{slug="errors-validate-age"}

## Check your knowledge {#check}

::knowledge-check
