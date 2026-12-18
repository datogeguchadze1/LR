---
title: Combining Promises
summary: Programs often wait for several things at once. Promise.all, allSettled, any and race answer different questions about a group of promises. This lesson shows which one fits which situation, and how to keep a large group from overloading a server.
objectives:
  - Choose between all, allSettled, any and race
  - Predict the result when one of several promises fails
  - Add a time limit to an operation
  - Limit how many operations run at the same time
---

## Why this matters {#why}

A start page needs the user, the news and the weather. Loading them one after another wastes time. Loading them together raises new questions: what if the weather service fails? What if one answer takes ten seconds? The four combinators are ready-made answers, and picking the wrong one is a common cause of pages that stay empty because of a minor problem.

:::beginner
Imagine you and three friends are going to the cinema.

- **`Promise.all`**: you go in only when **everyone** is there. If one cancels, the evening is off.
- **`Promise.allSettled`**: you wait until you have heard from everyone, whether they come or not. Then you decide.
- **`Promise.any`**: you need just **one** companion. The first to arrive is enough.
- **`Promise.race`**: whatever happens **first** counts, even if it is a cancellation.

```js runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

const all = await Promise.all([wait(30, "Ana"), wait(10, "Luka")]);
console.log(all.join(", ")); // Ana, Luka

const first = await Promise.any([wait(30, "Ana"), wait(10, "Luka")]);
console.log(first); // Luka
```

`all` gives an array with the results, in the order in which you passed the promises, not in the order in which they finished.
:::

:::deep

## Combinators do not start anything {#already-running}

A promise stands for work that has already begun. `Promise.all([loadA(), loadB()])` starts both loads while the array is being built. The combinator only watches. For the same reason it cannot cancel anything. If one promise fails, `Promise.all` rejects at once, but the others keep running, and their results are ignored. If you want them to stop, pass an `AbortSignal` to each operation.

## Every iterable, every value {#inputs}

All four accept any iterable, and ordinary values in it are treated like fulfilled promises. The result of an empty iterable differs, and it follows from the meaning of the question:

| Call                     | Result for an empty list               |
| ------------------------ | -------------------------------------- |
| `Promise.all([])`        | Fulfilled with `[]`                    |
| `Promise.allSettled([])` | Fulfilled with `[]`                    |
| `Promise.any([])`        | Rejected with an `AggregateError`      |
| `Promise.race([])`       | Pending forever                        |

## AggregateError {#aggregate-error}

`Promise.any` fails only when all have failed. Its error therefore collects all the reasons in the property `errors`:

```js runnable
try {
  await Promise.any([Promise.reject(new Error("a")), Promise.reject(new Error("b"))]);
} catch (error) {
  console.log(error.name); // AggregateError
  console.log(error.errors.map((e) => e.message).join(", ")); // a, b
}
```
:::

## The four at a glance {#overview}

| Combinator   | Fulfilled when              | Rejected when                 | Result                         |
| ------------ | --------------------------- | ----------------------------- | ------------------------------ |
| `all`        | All are fulfilled           | The first one is rejected     | Array of values                |
| `allSettled` | All have finished           | Never                         | Array of reports               |
| `any`        | The first one is fulfilled  | All are rejected              | One value                      |
| `race`       | The first to finish succeeded | The first to finish failed  | One value or one error         |

## All or nothing {#all}

`Promise.all` fits when you cannot do anything useful without every result:

```js runnable
const ok = (value) => Promise.resolve(value);
const fail = (message) => Promise.reject(new Error(message));

const [user, settings] = await Promise.all([ok("Ana"), ok("dark")]);
console.log(user, settings); // Ana dark

try {
  await Promise.all([ok("Ana"), fail("no connection")]);
} catch (error) {
  console.log(error.message); // no connection
}
```

In the second case the result `"Ana"` is lost, although that part succeeded.

## Take what you can get {#all-settled}

`Promise.allSettled` never fails. It gives one report for each promise, with a `status` and either a `value` or a `reason`:

```js title="partial.js" runnable
const results = await Promise.allSettled([
  Promise.resolve("news"),
  Promise.reject(new Error("weather offline")),
]);

for (const result of results) {
  if (result.status === "fulfilled") console.log(`show ${result.value}`); // show news
  else console.log(`skip, ${result.reason.message}`); // skip, weather offline
}
```

That is the right choice for a page made of independent parts. One failed part should not take the others with it.

## A time limit {#timeout}

`Promise.race` lets an operation compete against a timer:

```js title="timeout.js" runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${ms} ms`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

const slow = wait(200).then(() => "finished");

try {
  await withTimeout(slow, 30);
} catch (error) {
  console.log(error.message); // Timeout after 30 ms
}
```

The slow operation itself continues in the background. For network requests it is better to cancel it too: `fetch(url, { signal: AbortSignal.timeout(5000) })`.

## Not too many at once {#limit}

`Promise.all(urls.map(load))` with a thousand addresses starts a thousand requests. Servers then refuse to answer, and the browser queues them anyway. A simple remedy is working in groups:

```js title="batches.js" runnable
const load = (n) => new Promise((resolve) => setTimeout(() => resolve(n * 2), 5));

async function inBatches(items, size, task) {
  const results = [];
  for (let i = 0; i < items.length; i += size) {
    const batch = items.slice(i, i + size);
    results.push(...(await Promise.all(batch.map(task))));
  }
  return results;
}

console.log((await inBatches([1, 2, 3, 4, 5], 2, load)).join(", ")); // 2, 4, 6, 8, 10
```

Each group waits for its slowest member. A **pool**, which starts the next task as soon as one finishes, uses the time better. You will build one in the last exercise.

## Real-world use {#uses}

```js title="start-page.js"
async function loadStartPage(id) {
  const user = await loadUser(id); // without the user, nothing works

  const [orders, news] = await Promise.allSettled([
    withTimeout(loadOrders(user.id), 3000),
    withTimeout(loadNews(), 3000),
  ]);

  return {
    user,
    orders: orders.status === "fulfilled" ? orders.value : null,
    news: news.status === "fulfilled" ? news.value : [],
  };
}
```

The code shows which data is essential and which is a bonus.

## Common mistakes {#mistakes}

:::mistake[Passing functions instead of promises]
`Promise.all([loadA, loadB])` fulfils immediately with the two functions. Call them: `Promise.all([loadA(), loadB()])`.
:::

:::mistake[Awaiting inside the array]
`Promise.all([await loadA(), await loadB()])` loads one after the other. The `await` belongs in front of `Promise.all`.
:::

:::mistake[Forgetting the status with allSettled]
`allSettled` never throws, so a `try` around it catches nothing. If you do not check `status`, failures stay unnoticed.
:::

:::mistake[Confusing race with any]
`race` also accepts a failure as the first result. If you want the first success, use `any`.
:::

## Practice {#practice}

::exercise{slug="combinators-dashboard"}

::exercise{slug="combinators-predict-results"}

::exercise{slug="combinators-fix-sequential"}

::exercise{slug="combinators-complete-choice"}

::exercise{slug="combinators-which-fits"}

::exercise{slug="combinators-pool"}

## Check your knowledge {#check}

::knowledge-check
