---
title: Callbacks and Timers
summary: Some work takes time, and JavaScript does not stand still while waiting for it. This lesson explains what asynchronous code is, how callbacks and timers work, and why chains of callbacks led to the invention of promises.
objectives:
  - Tell synchronous from asynchronous code
  - Run code later or repeatedly with timers, and stop it again
  - Read and write functions with an error-first callback
  - Name the problems of nested callbacks
---

## Why this matters {#why}

A request to a server may take half a second. For a processor that is an eternity. If JavaScript simply waited, the page would freeze: no scrolling, no typing, no clicking. Instead it starts the work, goes on with something else and comes back when the result is there. Anyone who programs for the web needs this way of thinking every day.

:::beginner
Imagine ordering a pizza. You do not stand at the door until it arrives. You leave your address, continue with your day, and the delivery service rings when it is there.

Code that waits for each step is called **synchronous**. Code that continues and is notified later is **asynchronous**. The function that is called later is a **callback**, your address for the notification.

```js runnable
console.log("order"); // order

setTimeout(() => {
  console.log("pizza arrives");
}, 100);

console.log("continue reading"); // continue reading
```

`setTimeout` receives a function and a time in milliseconds. It does not pause the program. It only notes down: "call this function in 100 milliseconds". That is why `continue reading` appears before `pizza arrives`.

1000 milliseconds are one second.
:::

:::deep

## The delay is a minimum {#minimum}

`setTimeout(fn, 100)` does not guarantee that `fn` runs after exactly 100 milliseconds. After this time, the callback is put into the task queue. It runs when the call stack is empty and the tasks before it are finished. A long calculation delays every timer.

Browsers add further rules. From the fifth nested timer on, the delay is at least 4 milliseconds. In background tabs, timers are slowed down to once per second or even less. So never measure time by counting calls. Compare timestamps from `performance.now()` instead.

## Drift in setInterval {#drift}

`setInterval` places a task in the queue at regular intervals. If the callback takes longer than the interval, the runs follow one another without a pause. If each run should begin only after the previous one has finished, chain `setTimeout`:

```js
function poll() {
  checkServer(() => {
    setTimeout(poll, 5000); // the pause begins after the answer
  });
}
```

## Synchronous or asynchronous, but not both {#zalgo}

A function that sometimes calls its callback immediately and sometimes later is a trap, because the order of the lines after it changes:

```js runnable
const cache = new Map([["a", 1]]);

function load(key, callback) {
  if (cache.has(key)) {
    queueMicrotask(() => callback(cache.get(key))); // also asynchronous
    return;
  }
  setTimeout(() => callback(0), 10);
}

const order = [];
load("a", () => order.push("callback"));
order.push("after load");

queueMicrotask(() => console.log(order.join(", "))); // after load, callback
```

`queueMicrotask` makes the quick case asynchronous as well, so the caller can rely on one order. Promises have this property built in.
:::

## Two kinds of callbacks {#two-kinds}

Not every callback is asynchronous. `map` and `forEach` call their function immediately and are finished before the next line:

```js runnable
const order = [];

[1, 2].forEach((n) => order.push(n));
order.push("after forEach");

console.log(order.join(", ")); // 1, 2, after forEach
```

`setTimeout`, event listeners and network functions call it later. The syntax does not show the difference. You have to know it, or look it up in the documentation.

## Timers {#timers}

| Function                  | Effect                                              |
| ------------------------- | --------------------------------------------------- |
| `setTimeout(fn, ms)`      | Runs `fn` once, after at least `ms` milliseconds    |
| `setInterval(fn, ms)`     | Runs `fn` again and again, at this interval         |
| `clearTimeout(id)`        | Cancels a timeout that has not fired yet            |
| `clearInterval(id)`       | Stops an interval                                   |

Both setters return an id that you need for stopping:

```js title="countdown.js" runnable
let seconds = 3;

const id = setInterval(() => {
  seconds--;
  if (seconds === 0) {
    clearInterval(id);
  }
}, 10);

const cancelled = setTimeout(() => console.log("never"), 10);
clearTimeout(cancelled);

console.log("timers started"); // timers started
```

An interval that nobody stops keeps running and keeps everything alive that its callback uses.

## A result through a callback {#results}

A function cannot `return` something that does not exist yet. It hands the result to a callback instead. In Node.js a convention developed: the first parameter is an error or `null`, and the second is the result. This is called an **error-first callback**.

```js title="load-user.js" runnable
function loadUser(id, callback) {
  setTimeout(() => {
    if (id < 1) {
      callback(new Error("Invalid id"));
      return;
    }
    callback(null, { id, name: "Ana" });
  }, 10);
}

loadUser(1, (error, user) => {
  if (error) {
    console.log("failed");
    return;
  }
  console.log(user.name);
});

console.log("request sent"); // request sent
```

The check for the error comes first, and `return` makes sure that the rest is not executed.

## Where callbacks reach their limits {#limits}

As soon as several steps depend on each other, the code grows to the right:

```js
loadUser(1, (error, user) => {
  if (error) return showError(error);
  loadOrders(user, (error, orders) => {
    if (error) return showError(error);
    loadDetails(orders[0], (error, details) => {
      if (error) return showError(error);
      show(details);
    });
  });
});
```

This form has the nickname **callback hell**. Its real problems go deeper than the indentation:

- Every step must handle errors itself. If one check is forgotten, the error disappears.
- `try`/`catch` does not help, because the callback runs only when the `try` block is long over.
- Running several things at the same time and waiting for all of them has to be programmed by hand.
- You trust another function to call your callback exactly once.

Promises, the subject of the next lesson, solve all four.

## Real-world use {#uses}

Callbacks remain the right tool for events, which can happen any number of times: clicks, key presses, incoming messages. Promises fit results that arrive exactly once.

```js title="autosave.js"
let timer;

editor.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => save(editor.value), 500);
});
```

## Common mistakes {#mistakes}

:::mistake[Calling the function instead of passing it]
`setTimeout(save(), 500)` runs `save` immediately. Write `setTimeout(save, 500)` or `setTimeout(() => save(text), 500)`.
:::

:::mistake[Using the result too early]
After `loadUser(1, (e, user) => { result = user; });` the variable `result` is still empty on the next line. Everything that needs the result belongs in the callback.
:::

:::mistake[Catching errors around the call]
`try { setTimeout(() => { throw new Error(); }, 0); } catch {}` catches nothing. The `try` must be inside the callback.
:::

:::mistake[Forgetting the return after an error]
Without `return`, the function goes on after `callback(error)` and calls the callback a second time.
:::

## Practice {#practice}

::exercise{slug="callbacks-run-in-order"}

::exercise{slug="callbacks-predict-timers"}

::exercise{slug="callbacks-fix-twice"}

::exercise{slug="callbacks-complete-stop"}

::exercise{slug="callbacks-which-async"}

::exercise{slug="callbacks-countdown"}

## Check your knowledge {#check}

::knowledge-check
