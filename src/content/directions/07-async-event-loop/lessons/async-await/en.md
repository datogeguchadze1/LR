---
title: Async and Await
summary: With async and await, code that waits for promises reads almost like ordinary code, from top to bottom. This lesson covers how they work, how to handle errors with try and catch, and how to avoid waiting longer than necessary.
objectives:
  - Write async functions and wait for promises with await
  - Handle errors with try, catch and finally
  - Decide whether steps must run one after another or can run at the same time
  - Use await correctly in loops
---

## Why this matters {#why}

Chains of `then` are better than nested callbacks, but conditions, loops and values from earlier steps quickly make them awkward. `async` and `await` let you use the ordinary tools of the language again: variables, `if`, `for` and `try`. Today they are the usual way to write asynchronous code, so you will meet them in almost every project.

:::beginner
`await` means "wait here until the promise has a result, then give me the result". It may only be used in a function that is marked with `async`:

```js runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function makeTea() {
  console.log("heat water"); // heat water
  await wait(50);
  console.log("pour tea"); // pour tea
  return "tea";
}

makeTea().then((result) => console.log(result)); // tea
console.log("read the newspaper"); // read the newspaper
```

Only the function `makeTea` waits. The rest of the program goes on, so `read the newspaper` appears directly after `heat water`.

An `async` function **always** returns a promise. What you write after `return` becomes its result. If you want the value outside, you need `await` or `then` there as well.
:::

:::deep

## What await really does {#mechanics}

At `await`, the function is suspended and its state is kept. Control returns to the caller, who receives a promise that is still pending. When the awaited promise is settled, the continuation is queued as a microtask. Even `await` with an ordinary value pauses the function for one round of microtasks:

```js runnable
async function demo() {
  console.log("1"); // 1
  await null;
  console.log("3"); // 3
}

demo();
console.log("2"); // 2
```

Up to the first `await`, an async function runs synchronously. An error thrown in this part still does not reach the caller as an exception, but as a rejected promise.

## return or return await {#return-await}

`return promise` and `return await promise` usually give the same result. There is a difference inside `try`. Only with `await` does the function wait for the failure, so that its own `catch` can react:

```js runnable
const fail = () => Promise.reject(new Error("failed"));

async function withoutAwait() {
  try {
    return fail();
  } catch {
    return "handled";
  }
}

async function withAwait() {
  try {
    return await fail();
  } catch {
    return "handled";
  }
}

withoutAwait().catch((error) => console.log(error.message)); // failed
withAwait().then((value) => console.log(value)); // handled
```

## The state may have changed {#races}

After an `await`, time has passed. Variables outside the function, the page and the user's selection may be different now. A typical case is a search: the answer to an older request arrives after that of the newer one and overwrites it. Check after waiting whether the result is still wanted, or cancel the older request with an `AbortController`.
:::

## From a chain to await {#translation}

Both functions do the same:

```js
function loadName(id) {
  return fetch(`/api/users/${id}`)
    .then((response) => response.json())
    .then((user) => user.name);
}

async function loadName(id) {
  const response = await fetch(`/api/users/${id}`);
  const user = await response.json();
  return user.name;
}
```

The benefit grows when a later step needs several earlier results. With `await`, they are simply variables in the same function.

## Handling errors {#errors}

If an awaited promise is rejected, `await` throws the error. You catch it with an ordinary `try`:

```js title="load.js" runnable
const load = (ok) => (ok ? Promise.resolve({ name: "Ana" }) : Promise.reject(new Error("offline")));

async function show(ok) {
  try {
    const user = await load(ok);
    return `Hello ${user.name}`;
  } catch (error) {
    return `Problem: ${error.message}`;
  } finally {
    console.log("loading finished"); // loading finished
  }
}

console.log(await show(true)); // Hello Ana
console.log(await show(false)); // Problem: offline
```

Put `try` where you can do something sensible about the error. A function that cannot should let it pass. Its promise is then rejected, and the caller decides.

In the example, `await` stands outside any function. That works in modules and is called **top-level await**.

## One after another, or at the same time {#parallel}

Every `await` waits. If two steps do not depend on each other, that costs time for nothing:

```js title="parallel.js" runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

async function oneByOne() {
  const user = await wait(50, "user");
  const news = await wait(50, "news");
  return [user, news];
}

async function together() {
  const [user, news] = await Promise.all([wait(50, "user"), wait(50, "news")]);
  return [user, news];
}

let start = performance.now();
await oneByOne();
const slow = performance.now() - start;

start = performance.now();
await together();
const fast = performance.now() - start;

console.log(fast < slow); // true
```

`oneByOne` needs about 100 milliseconds, and `together` about 50. `Promise.all` receives promises that are already running and waits for all of them.

| Situation                                  | Form                                   |
| ------------------------------------------ | -------------------------------------- |
| Step 2 needs the result of step 1          | `await` one after another              |
| The steps are independent                  | `await Promise.all([...])`             |
| A list, in order, without overload         | `for...of` with `await`                |
| A list, all at the same time               | `await Promise.all(list.map(...))`     |

## await in loops {#loops}

In a `for...of` loop, `await` waits in every pass. `forEach` does not, because it ignores the promises returned by its callback:

```js runnable
const save = (n) => new Promise((resolve) => setTimeout(() => resolve(n * 10), 10));

const results = [];
for (const n of [1, 2, 3]) {
  results.push(await save(n));
}
console.log(results.join(", ")); // 10, 20, 30

const quick = await Promise.all([1, 2, 3].map((n) => save(n)));
console.log(quick.join(", ")); // 10, 20, 30
```

With `map`, the order of the results is kept, no matter which promise finishes first.

## Real-world use {#uses}

```js title="submit.js"
async function submit(form) {
  button.disabled = true;
  try {
    const response = await fetch("/api/orders", { method: "POST", body: new FormData(form) });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const order = await response.json();
    showMessage(`Order ${order.id} received`);
  } catch (error) {
    showMessage("Please try again later");
    console.error(error);
  } finally {
    button.disabled = false;
  }
}
```

The button is released in every case. The user gets an understandable message, and the details go to the console.

## Common mistakes {#mistakes}

:::mistake[Forgetting await]
`const user = loadUser()` puts a promise into `user`, and `user.name` is `undefined`. In conditions it is worse: `if (isAllowed())` is always true for an async function, because a promise is truthy.
:::

:::mistake[Using forEach with async]
`list.forEach(async (x) => await save(x))` starts everything at once, and the line after it does not wait. Use `for...of` or `Promise.all`.
:::

:::mistake[Waiting one by one without need]
Three independent requests one after another take as long as all three together. Start them first and wait with `Promise.all`.
:::

:::mistake[Calling an async function without handling errors]
If nobody awaits the promise or attaches a `catch`, a failure becomes an unhandled rejection.
:::

## Practice {#practice}

::exercise{slug="async-load-profile"}

::exercise{slug="async-predict-order"}

::exercise{slug="async-fix-foreach"}

::exercise{slug="async-complete-try"}

::exercise{slug="async-what-returns"}

::exercise{slug="async-first-available"}

## Check your knowledge {#check}

::knowledge-check
