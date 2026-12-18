---
title: Promises
summary: A promise is an object that stands for a result which will arrive later. This lesson covers the states of a promise, chaining with then, handling errors in one place, and creating promises of your own.
objectives:
  - Describe the three states of a promise
  - Build chains with then, catch and finally
  - Explain what a then callback may return and what follows from it
  - Turn callback-based functions into promises
---

## Why promises matter {#why}

With callbacks, you hand your code to another function and hope that it is called correctly. A promise turns this around. The function gives **you** an object, and you decide what happens with the result. Because the promise is an ordinary value, you can store it, pass it on and combine it with others. Almost all newer browser functions, such as `fetch`, return promises, and `async`/`await` is built on them.

:::beginner
When you order food at a counter, you get a number. The number is not your food, but it promises that you will get it, or be told that it is sold out. Meanwhile you can find a table.

A **promise** is that number. You attach instructions to it: what to do when the food is ready, and what to do if something goes wrong.

```js runnable
function order(dish) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (dish === "soup") resolve("Your soup is ready");
      else reject(new Error("Sold out"));
    }, 50);
  });
}

order("soup")
  .then((message) => console.log(message)) // Your soup is ready
  .catch((error) => console.log(error.message));

console.log("looking for a table"); // looking for a table
```

- `.then(...)` receives the result when everything went well.
- `.catch(...)` receives the error when something failed.

The last line is printed first, because nobody waits at the counter.
:::

:::deep

## Reactions are microtasks {#microtasks}

Callbacks from `then`, `catch` and `finally` never run immediately, even if the promise has been fulfilled for a long time. They are put into the microtask queue and run as soon as the current code has finished, before the next timer.

```js runnable
const ready = Promise.resolve("value");

setTimeout(() => console.log("timer"), 0); // timer
ready.then((value) => console.log(value)); // value
console.log("sync"); // sync
```

The output is `sync`, `value`, `timer`. This guarantee removes the uncertainty of callbacks, which may be called now or later.

## Resolved is not the same as fulfilled {#resolved}

`resolve(x)` settles the promise directly only if `x` is an ordinary value. If `x` is a promise, or any object with a `then` method (a **thenable**), the new promise follows it. It is then **resolved**, meaning that its fate is tied to another promise, but still pending. That is why a promise can never be fulfilled with another promise as its value.

```js runnable
const inner = new Promise((resolve) => setTimeout(() => resolve("done"), 20));
const outer = new Promise((resolve) => resolve(inner));

outer.then((value) => console.log(value)); // done
```

## Unhandled rejections {#unhandled}

If a promise is rejected and no handler has been attached by the end of the current task, the environment reports it. Browsers fire the event `unhandledrejection`, and Node.js ends the process by default. Use this event for logging, not for handling errors.
:::

## The three states {#states}

| State         | Meaning                                  | Next step                             |
| ------------- | ---------------------------------------- | ------------------------------------- |
| **pending**   | The result is not there yet              | Becomes fulfilled or rejected         |
| **fulfilled** | There is a result                        | Final                                 |
| **rejected**  | It failed, and there is a reason         | Final                                 |

A promise that is fulfilled or rejected is called **settled**. It never changes again. Further calls of `resolve` or `reject` have no effect:

```js runnable
const promise = new Promise((resolve, reject) => {
  resolve("first");
  resolve("second");
  reject(new Error("too late"));
});

promise.then((value) => console.log(value)); // first
```

## Chaining {#chaining}

`then` always returns a **new** promise. What your callback returns decides how that promise ends:

| The callback                   | The new promise                          |
| ------------------------------ | ---------------------------------------- |
| Returns a value                | Is fulfilled with this value             |
| Returns a promise              | Waits for it and takes over its result   |
| Throws an error                | Is rejected with this error              |
| Returns nothing                | Is fulfilled with `undefined`            |

That makes flat chains possible instead of nested callbacks:

```js title="chain.js" runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

wait(10, { id: 1, name: "Ana" })
  .then((user) => wait(10, [`order of ${user.name}`]))
  .then((orders) => orders[0].toUpperCase())
  .then((text) => console.log(text)); // ORDER OF ANA
```

The first callback returns a promise, and the chain waits for it. The second returns an ordinary value.

## Handling errors {#errors}

An error jumps over all following `then` callbacks until it reaches a `catch`. One `catch` at the end is therefore enough for the whole chain:

```js runnable
Promise.resolve("{broken")
  .then((text) => JSON.parse(text))
  .then(() => console.log("never printed"))
  .catch((error) => {
    console.log(error.name); // SyntaxError
    return {};
  })
  .then((data) => console.log(Object.keys(data).length)) // 0
  .finally(() => console.log("finished")); // finished
```

After a `catch` the chain continues normally, with whatever the `catch` returned. If you want to pass the error on, throw it again. `finally` runs in both cases, receives no value and changes nothing about the result.

## Creating promises {#creating}

The function you pass to `new Promise` is called the **executor**. It runs immediately. You need it only to wrap functions that work with callbacks:

```js title="wait.js" runnable
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

wait(20).then(() => console.log("20 ms later")); // 20 ms later
```

If you already have a promise, chain it. `new Promise` around an existing promise is superfluous and often loses errors. `Promise.resolve(value)` and `Promise.reject(error)` create promises that are settled from the start, which is useful in tests.

## Real-world use {#uses}

```js title="fetch.js"
function loadUser(id) {
  return fetch(`/api/users/${id}`).then((response) => {
    if (!response.ok) {
      throw new Error(`Status ${response.status}`);
    }
    return response.json();
  });
}

loadUser(7)
  .then((user) => showUser(user))
  .catch((error) => showMessage(error.message));
```

`fetch` rejects only when there is no connection. A response such as 404 counts as a success from its point of view, so the check of `response.ok` is necessary. The function returns the chain and leaves it to the caller to handle errors.

## Common mistakes {#mistakes}

:::mistake[Forgetting the return in a chain]
`.then((user) => { loadOrders(user); })` starts the request, but the chain does not wait for it, and its errors are lost. Return the promise.
:::

:::mistake[Nesting instead of chaining]
A `then` inside a `then` brings back the pyramid. Return the inner promise and continue on the outer level.
:::

:::mistake[Leaving out the catch]
Every chain needs somebody who handles errors, either a `catch` or a caller to whom you return the promise.
:::

:::mistake[Catching too early]
A `catch` in the middle that only logs the error turns the failure into a success with the value `undefined`. The following steps then work with missing data.
:::

## Practice {#practice}

::exercise{slug="promises-promisify"}

::exercise{slug="promises-predict-chain"}

::exercise{slug="promises-fix-return"}

::exercise{slug="promises-complete-chain"}

::exercise{slug="promises-state-facts"}

::exercise{slug="promises-retry"}

## Check your knowledge {#check}

::knowledge-check
