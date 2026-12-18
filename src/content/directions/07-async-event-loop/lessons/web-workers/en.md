---
title: Web Workers
summary: Asynchronous code waits without blocking, but a long calculation still freezes the page. A web worker runs JavaScript on a second thread. This lesson shows how to start one, how the two sides exchange messages, and when the effort is worthwhile.
objectives:
  - Explain why async and await do not help with heavy calculations
  - Start a worker and exchange messages with it
  - Name what can be sent to a worker and what cannot
  - Decide when a worker is worth its cost
---

## Why workers matter {#why}

The page in the browser and your JavaScript share one thread. While a calculation runs, nothing else happens: no scrolling, no typing, no animation. Anything over about 50 milliseconds is noticeable. A file with a hundred thousand rows or the filtering of a large image easily takes seconds. `async` does not change that, because it only organises waiting. Here there is nothing to wait for. Somebody has to do the work.

:::beginner
Imagine a small restaurant with a single employee, who takes orders and cooks. While they are cooking, nobody answers the guests. A **web worker** is a cook in the kitchen. The employee passes a note with the order through the hatch, carries on serving, and gets the finished dish through the same hatch later.

The two do not share anything except the hatch. They communicate only through messages:

```js title="page.js"
const worker = new Worker("worker.js");

worker.postMessage(1000000); // pass in the order

worker.addEventListener("message", (event) => {
  console.log("result:", event.data); // receive the dish
});
```

```js title="worker.js"
self.addEventListener("message", (event) => {
  let sum = 0;
  for (let i = 1; i <= event.data; i++) sum += i;
  self.postMessage(sum);
});
```

The calculation is in a file of its own. The page stays responsive while it runs.
:::

:::deep

## A world of its own {#isolation}

A worker has its own global object, its own heap and its own event loop. There is no `window`, no `document` and no access to the variables of the page. Available are `fetch`, timers, `crypto`, IndexedDB, `OffscreenCanvas` and the language itself. Because nothing is shared, the typical errors of multithreaded programs, in which two threads change the same variable at once, cannot occur.

## Copying and transferring {#transfer}

`postMessage` copies data with the **structured clone** algorithm. For large amounts of data this costs time on both sides. An `ArrayBuffer` can be **transferred** instead. Its memory changes owner without being copied, and it can no longer be used on the sending side.

```js runnable
const buffer = new ArrayBuffer(8);
const moved = structuredClone(buffer, { transfer: [buffer] });

console.log(moved.byteLength); // 8
console.log(buffer.byteLength); // 0
```

With `postMessage` it works in the same way: `worker.postMessage(buffer, [buffer])`.

## Shared memory {#shared-memory}

A `SharedArrayBuffer` is visible to several threads at the same time. Access must then be coordinated with `Atomics`. Because of the Spectre vulnerability, browsers allow this only on pages that are isolated with the headers `Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy`. Ordinary applications rarely need it.
:::

## What can be sent {#what-can-be-sent}

| Can be sent                                         | Cannot be sent                          |
| --------------------------------------------------- | --------------------------------------- |
| Texts, numbers, arrays, plain objects               | Functions                               |
| `Date`, `Map`, `Set`, typed arrays, `Blob`, `File`  | DOM elements                            |
| Nested and circular structures                      | The methods of class instances          |

The worker always receives a copy. Changes there do not affect the original:

```js runnable
const original = { list: [1, 2] };
const received = structuredClone(original); // what postMessage does

received.list.push(3);
console.log(original.list.length); // 2

try {
  structuredClone({ run: () => 1 });
} catch (error) {
  console.log(error.name); // DataCloneError
}
```

## Starting, errors and stopping {#lifecycle}

```js title="page.js"
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });

worker.addEventListener("error", (event) => {
  console.error(`${event.filename}:${event.lineno} ${event.message}`);
});

worker.terminate(); // stops immediately, even in the middle of a calculation
```

With `type: "module"` you can use `import` in the worker. Bundlers such as Vite recognise the form with `new URL(...)` and package the file correctly. Inside the worker, `self.close()` ends it.

## Connecting answers with questions {#protocol}

Messages are not function calls. If several orders are under way, an answer does not say by itself which one it belongs to. A number solves that, and a promise makes it comfortable:

```js title="client.js" runnable
function createClient(port) {
  const open = new Map();
  let nextId = 1;

  port.onmessage = ({ data }) => {
    open.get(data.id)(data.result);
    open.delete(data.id);
  };

  return (value) =>
    new Promise((resolve) => {
      const id = nextId++;
      open.set(id, resolve);
      port.postMessage({ id, value });
    });
}

// A stand-in for a worker that squares numbers
const port = {
  postMessage: ({ id, value }) => setTimeout(() => port.onmessage({ data: { id, result: value ** 2 } }), 5),
};

const square = createClient(port);
const results = await Promise.all([square(3), square(5)]);
console.log(results.join(", ")); // 9, 25
```

Small libraries such as Comlink do this for you, so that calling a worker looks like calling an async function.

## When is it worth it? {#when}

Starting a worker takes some milliseconds and memory, and every message has to be copied. So ask two questions: does the work really keep the processor busy for a noticeable time, and is it small enough to describe in a message?

| Suitable                                    | Not suitable                                   |
| ------------------------------------------- | ---------------------------------------------- |
| Reading and analysing large files           | Waiting for a server, which `fetch` does anyway |
| Processing images, sound and video          | Changing the page, because there is no DOM     |
| Encryption, compression, search in much data | Calculations of a few milliseconds            |

Keep a worker alive if you need it repeatedly. For many tasks, a small number of workers that take turns is enough. `navigator.hardwareConcurrency` gives the number of processor cores.

## An alternative: small portions {#chunks}

If a worker would be too much, you can divide the work and let the browser breathe in between:

```js title="chunks.js" runnable
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

async function sumInPortions(numbers, size = 1000) {
  let sum = 0;
  for (let i = 0; i < numbers.length; i += size) {
    for (const n of numbers.slice(i, i + size)) sum += n;
    await pause(); // clicks and drawing get their turn
  }
  return sum;
}

console.log(await sumInPortions(Array.from({ length: 5000 }, (_, i) => i + 1))); // 12502500
```

## Common mistakes {#mistakes}

:::mistake[Accessing the page from the worker]
`document` is not defined in a worker. Send the result back, and let the page display it.
:::

:::mistake[Believing that async moves work to another thread]
An `async` function with a long loop blocks the page just like any other. Only a worker uses a second thread.
:::

:::mistake[Creating a new worker for every small task]
Starting then takes longer than the calculation. Use one worker again, and terminate it when it is no longer needed.
:::

:::mistake[Sending far too much data]
If you send a huge object for a tiny calculation, copying takes longer than calculating. Send only what is needed, or transfer buffers.
:::

## Practice {#practice}

::exercise{slug="workers-split-work"}

::exercise{slug="workers-predict-clone"}

::exercise{slug="workers-fix-answers"}

::exercise{slug="workers-complete-messages"}

::exercise{slug="workers-when-useful"}

::exercise{slug="workers-request-ids"}

## Check your knowledge {#check}

::knowledge-check
