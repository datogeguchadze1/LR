---
title: Cancelling Work
summary: A promise cannot be cancelled, but the work behind it often can. An AbortController sends a stop signal to requests, timers and event listeners. This lesson shows how to use it and how to write your own functions that react to it.
objectives:
  - Cancel a request or your own operation with AbortController
  - Tell a cancellation apart from a real error
  - Write functions that accept a signal
  - Prevent outdated answers from overwriting newer ones
---

## Why cancelling matters {#why}

A user types "tea" into a search field. After each letter a request goes out, three in total. If the answer to "t" arrives last, it overwrites the right result. Or somebody opens a page, changes their mind and leaves, while a large file keeps loading in the background. In both cases somebody should say: "Stop, I no longer need this."

:::beginner
An **AbortController** is like a remote control with a single button. It has two parts:

- the **signal**, which you give to the operation, so that it can listen
- the method **`abort()`**, the button

```js runnable
const controller = new AbortController();
const { signal } = controller;

console.log(signal.aborted); // false

signal.addEventListener("abort", () => console.log("stopping")); // stopping
controller.abort();

console.log(signal.aborted); // true
```

`fetch` understands such a signal. You pass it on and can stop the request at any time:

```js
const controller = new AbortController();

fetch("/big-file", { signal: controller.signal });

cancelButton.addEventListener("click", () => controller.abort());
```

The button works only once. For a new operation you need a new controller.
:::

:::deep

## The reason {#reason}

`abort(reason)` can carry a value, which is then available as `signal.reason`. Without an argument it is a `DOMException` with the name `AbortError`. Functions that follow the conventions reject their promise with exactly this reason. `signal.throwIfAborted()` throws it, which makes checks between the steps of a longer function very short.

```js runnable
const controller = new AbortController();
controller.abort(new Error("user left the page"));

try {
  controller.signal.throwIfAborted();
} catch (error) {
  console.log(error.message); // user left the page
}

const plain = AbortSignal.abort();
console.log(plain.reason.name); // AbortError
```

## Ready-made and combined signals {#combining}

`AbortSignal.timeout(ms)` fires by itself after a time, with a `TimeoutError` as the reason. `AbortSignal.any([a, b])` fires as soon as one of several signals does. Together they express "at most five seconds, or until the user cancels":

```js
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
const response = await fetch(url, { signal });
```

## Cancelling is a request {#cooperative}

An aborted signal forces nothing. It only informs. JavaScript code that is running cannot be interrupted from outside, so every function has to react by itself. With `fetch`, the browser closes the connection, but the server may already have carried out the order. Never use cancelling to undo something.
:::

## Cancelled is not failed {#abort-error}

If an operation is cancelled, its promise is rejected. For the user, however, that is not an error, because they wanted it. Check the name before you show a message:

```js title="load.js" runnable
function load(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve("data"), 200);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

const controller = new AbortController();
setTimeout(() => controller.abort(), 20);

try {
  await load(controller.signal);
} catch (error) {
  if (error.name === "AbortError") console.log("cancelled, nothing to do"); // cancelled, nothing to do
  else console.log(`real problem: ${error.message}`);
}
```

## Writing a function that accepts a signal {#own-functions}

Four steps belong to it:

1. If the signal has already been aborted, do not even start.
2. When `abort` arrives, clean up: clear timers, close connections.
3. Reject the promise with `signal.reason`.
4. When the work finishes normally, remove the listener.

```js title="wait.js" runnable
function wait(ms, { signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve("done");
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

console.log(await wait(10)); // done

const early = wait(1000, { signal: AbortSignal.timeout(20) });
console.log(await early.catch((error) => error.name)); // TimeoutError
```

The signal is optional and, as in `fetch`, part of an options object. If your function only calls other functions that accept signals, it is enough to pass the signal on.

## Removing listeners in one go {#listeners}

`addEventListener` accepts a signal too. One `abort()` then removes any number of listeners, and you do not have to keep the functions for `removeEventListener`:

```js title="dialog.js"
function openDialog(dialog) {
  const controller = new AbortController();
  const { signal } = controller;

  document.addEventListener("keydown", onKey, { signal });
  window.addEventListener("resize", onResize, { signal });
  dialog.addEventListener("click", onClick, { signal });

  return () => controller.abort(); // removes all three
}
```

## Only the latest answer counts {#latest}

For the search from the beginning, each new request cancels the previous one:

```js title="search.js"
let current;

async function search(text) {
  current?.abort();
  current = new AbortController();

  try {
    const response = await fetch(`/search?q=${encodeURIComponent(text)}`, { signal: current.signal });
    showResults(await response.json());
  } catch (error) {
    if (error.name !== "AbortError") showError(error);
  }
}
```

An outdated answer can no longer arrive late, because its request has been stopped. Combined with debounce, unnecessary requests are not even sent.

## Common mistakes {#mistakes}

:::mistake[Using a controller again]
After `abort()` a signal stays aborted. A second `fetch` with the same signal fails immediately. Create a new controller for each operation.
:::

:::mistake[Showing an error message after cancelling]
"Something went wrong" after clicking "Cancel" confuses people. Treat `AbortError` separately.
:::

:::mistake[Checking the signal only at the start]
`signal.aborted` is a snapshot. In a long function check it again after every `await`, or pass the signal on.
:::

:::mistake[Cancelling orders that change something]
A cancelled `POST` may still have been carried out. Ask the server for the state instead of assuming that nothing happened.
:::

## Practice {#practice}

::exercise{slug="abort-cancellable-wait"}

::exercise{slug="abort-predict-state"}

::exercise{slug="abort-fix-reuse"}

::exercise{slug="abort-complete-listener"}

::exercise{slug="abort-what-is-true"}

::exercise{slug="abort-latest-only"}

## Check your knowledge {#check}

::knowledge-check
