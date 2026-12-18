---
title: Async Iteration
summary: Some data arrives piece by piece, such as the pages of a long list or the lines of a large file. Async generators produce such sequences, and for await goes through them. This lesson shows how to process data while the rest is still on its way.
objectives:
  - Go through asynchronous sequences with for await
  - Write async generators that fetch data as it is needed
  - Process a stream in pieces
  - Choose between for await, Promise.all and an ordinary loop
---

## Why this matters {#why}

A server rarely hands over ten thousand entries at once. It delivers pages of a hundred. If you load all of them before showing anything, the user waits for a long time, and perhaps only wanted to see the first ten. Async iteration lets you write a simple loop over "all entries", while in the background only as many pages are loaded as are really needed.

:::beginner
You already know two ideas: a **generator** produces values one after another, and **`await`** waits for a result. An **async generator** combines them. It produces values and may wait before each one.

```js runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function* deliveries() {
  yield "bread";
  await wait(20);
  yield "milk";
  await wait(20);
  yield "eggs";
}

for await (const item of deliveries()) {
  console.log(item); // bread, then milk, then eggs
}

console.log("all delivered"); // all delivered
```

`for await` waits for each delivery and then runs its body. Only when nothing more is coming does the program continue below the loop.

Because it waits, `for await` may only be used in an `async` function or at the top level of a module.
:::

:::deep

## The protocol {#protocol}

An async iterable has a method under `Symbol.asyncIterator`. Its iterator has a `next()` that returns a **promise** for `{ value, done }`. `for await` first looks for this method. If it is missing, it uses the ordinary `Symbol.iterator` and awaits each value. That is why it also works with an array of promises.

```js runnable
const list = [Promise.resolve("a"), "b"];

for await (const value of list) {
  console.log(value); // a, then b
}
```

Beware of errors in such an array, though. If the second promise is rejected while the loop is still waiting for the first, the rejection counts as unhandled. For promises that are already running, `Promise.all` is the right tool.

## One after another {#sequential}

An async generator processes the calls of `next()` strictly in order. If `next()` is called several times without waiting, the requests form a queue. The consumer therefore sets the pace. As long as the loop body is busy, the generator does not continue. This behaviour is called **backpressure**, and it prevents data from piling up in memory.

## Cleaning up {#cleanup}

If the loop is left with `break`, `return` or an error, `for await` calls `return()` on the generator and waits for it. The `finally` block is thus the right place to close connections:

```js runnable
async function* readings() {
  try {
    let n = 0;
    while (true) yield n++;
  } finally {
    console.log("connection closed"); // connection closed
  }
}

for await (const n of readings()) {
  if (n === 2) break;
}
```
:::

## Loading pages {#pagination}

The typical use is a list that a server delivers in pages. The generator hides the pages, and the consumer sees only entries:

```js title="pages.js" runnable
const pages = { 1: { items: ["a", "b"], next: 2 }, 2: { items: ["c", "d"], next: 3 }, 3: { items: ["e"], next: null } };
let requests = 0;

async function loadPage(number) {
  requests++;
  return pages[number];
}

async function* allItems() {
  let number = 1;
  while (number !== null) {
    const page = await loadPage(number);
    yield* page.items;
    number = page.next;
  }
}

const firstThree = [];
for await (const item of allItems()) {
  firstThree.push(item);
  if (firstThree.length === 3) break;
}

console.log(firstThree.join(", ")); // a, b, c
console.log(requests); // 2
```

The third page was never requested, because the loop had ended before. With `Promise.all` or an array you would have had to load everything first.

## Processing a stream {#streams}

The body of a `fetch` response is a stream. You can read it while the rest is still being transferred:

```js title="progress.js"
async function* readChunks(response) {
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

const response = await fetch("/big-file.csv");
const total = Number(response.headers.get("content-length"));
let received = 0;

for await (const chunk of readChunks(response)) {
  received += chunk.length;
  showProgress(received / total);
}
```

In Node.js and in newer browsers the stream itself is async iterable, so `for await (const chunk of response.body)` is enough.

## Steps in a chain {#pipeline}

Async generators can be connected in the same way as ordinary ones. Each step receives a sequence and produces a new one:

```js title="pipeline.js" runnable
async function* numbers() {
  for (let n = 1; n <= 6; n++) yield n;
}

async function* filter(source, test) {
  for await (const value of source) if (test(value)) yield value;
}

async function* map(source, change) {
  for await (const value of source) yield change(value);
}

const even = filter(numbers(), (n) => n % 2 === 0);
const labels = map(even, (n) => `#${n}`);

const result = [];
for await (const label of labels) result.push(label);
console.log(result.join(" ")); // #2 #4 #6
```

Only one value is on its way at a time. This works equally well with millions of lines.

## Which tool when? {#choice}

| Situation                                                  | Suitable                     |
| ---------------------------------------------------------- | ---------------------------- |
| A known number of independent requests                     | `Promise.all`                |
| A list, where each step waits for the previous one         | `for...of` with `await`      |
| A sequence whose values arrive over time                   | `for await`                  |
| Pages, streams, messages, as many as needed                | An async generator           |
| Clicks and key presses                                     | `addEventListener`           |

## Common mistakes {#mistakes}

:::mistake[Using for await to speed up requests]
`for await (const r of urls.map(load))` starts everything, but handles the results in order, and errors can be lost. For requests that run at the same time use `Promise.all`.
:::

:::mistake[Spreading an async generator]
`[...allItems()]` throws a `TypeError`, because spread knows only the synchronous protocol. Collect the values in a `for await` loop, or use `Array.fromAsync`.
:::

:::mistake[Forgetting await in the loop]
`for (const x of asyncGenerator())` throws a `TypeError` as well. The word `await` belongs after `for`.
:::

:::mistake[Assuming that a piece is a complete line]
The pieces of a stream end anywhere, even in the middle of a word. Keep the incomplete remainder until the next piece arrives.
:::

## Practice {#practice}

::exercise{slug="async-iteration-pages"}

::exercise{slug="async-iteration-predict-pace"}

::exercise{slug="async-iteration-fix-collect"}

::exercise{slug="async-iteration-complete-loop"}

::exercise{slug="async-iteration-choose"}

::exercise{slug="async-iteration-lines"}

## Check your knowledge {#check}

::knowledge-check
