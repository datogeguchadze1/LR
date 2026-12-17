---
title: The Event Loop, Tasks and Microtasks
summary: JavaScript runs one piece of code at a time. The event loop decides what runs next by taking tasks from the task queue and draining the microtask queue in between. Knowing these rules lets you predict output order, keep interfaces responsive and avoid subtle timing bugs.
objectives:
  - Explain why JavaScript is single-threaded yet handles many asynchronous operations
  - Describe the call stack, the task queue and the microtask queue and how the event loop moves between them
  - Predict the output order of code mixing synchronous calls, timers, promises and await
  - Recognise code that blocks rendering or starves the task queue and fix it
---

## One thread, many waiting operations {#one-thread}

A JavaScript engine executes your code on a single thread. While a function runs, nothing else in that realm runs: no click handler, no timer callback, no promise reaction. Yet a web page can download files, wait for timers and react to user input at the same time. The trick is that the waiting does not happen in JavaScript. The host environment (the browser or Node.js) does the waiting and, when something is ready, queues a callback. The **event loop** is the mechanism that picks those callbacks up and runs them one after another.

:::beginner
Picture a single cashier (the JavaScript thread) and two queues of customers.

- The **task queue** holds ordinary callbacks: timers, clicks, network events.
- The **microtask queue** holds promise reactions and `queueMicrotask` callbacks. These customers have priority.

The cashier always finishes the current customer completely. Then, before calling the next ordinary customer, the cashier serves **everyone** in the priority line. Only when that line is empty does the next ordinary customer come forward.

```js title="order.js" runnable
console.log("1: synchronous");

setTimeout(() => console.log("4: task (timer)"), 0);

Promise.resolve().then(() => console.log("3: microtask (promise)"));

console.log("2: synchronous");
```

Even with a delay of `0`, the timer callback runs last. A delay is a minimum waiting time, not a promise to run immediately: the callback still has to wait for the current code to finish and for every microtask to run.
:::

:::deep

## The processing model {#processing-model}

The HTML Standard defines an event loop with one or more **task queues** and one **microtask queue**. Each turn of the loop does roughly this:

1. Take the oldest runnable task from a task queue and run it to completion. The whole initial script is a task too.
2. Perform a **microtask checkpoint**: run microtasks until the microtask queue is empty, including microtasks queued by other microtasks.
3. If it is time to render, run `requestAnimationFrame` callbacks, recalculate styles and layout, and paint.
4. Repeat.

ECMAScript itself only knows about **jobs**. When a promise settles, the specification calls `HostEnqueuePromiseJob`, and browsers implement that by queueing a microtask. That is why every `.then`, `.catch`, `.finally` and every resumption after `await` is a microtask.

::visualization{id="event-loop"}

## await is sugar over promise reactions {#await}

An `async` function runs synchronously until its first `await`. At that point it returns a pending promise to its caller and schedules its own continuation as a promise reaction, which is a microtask.

```js runnable
async function work() {
  console.log("B: inside work, before await");
  await null;
  console.log("D: after await (microtask)");
}

console.log("A: start");
work();
console.log("C: after calling work");
```

The output is `A, B, C, D`. `work()` prints B synchronously, then pauses. C runs because the caller continues. D runs in the microtask checkpoint after the script task ends.

## Starving the loop {#starvation}

Because the microtask checkpoint runs until the queue is empty, a microtask that keeps queueing more microtasks prevents any task and any rendering from happening:

```js
function forever() {
  queueMicrotask(forever); // the page freezes: rendering never gets a turn
}
```

The same happens with long synchronous work. A loop that takes 300 ms blocks clicks, timers and painting for 300 ms. Long work should be split into chunks scheduled as tasks (for example with `setTimeout` or `scheduler.postTask` where supported) or moved to a Web Worker, which has its own thread and its own event loop.

## Node.js differences {#node}

Node.js uses libuv and splits tasks into phases (timers, pending callbacks, poll, check, close). Two details matter in practice:

- `process.nextTick` callbacks run before promise microtasks.
- Between phases, Node.js drains `nextTick` callbacks and then microtasks, just as browsers drain microtasks between tasks.

The ordering of a `setTimeout(fn, 0)` and a `setImmediate(fn)` called from the main module is not guaranteed, but inside an I/O callback `setImmediate` always runs first.
:::

## Where this matters {#uses}

| Situation                                               | What the event loop explains                                 |
| ------------------------------------------------------- | ------------------------------------------------------------ |
| A spinner never appears                                 | Synchronous work blocked rendering until it finished         |
| State looks stale right after `setState` in a framework | Updates are batched and applied in a later microtask or task |
| Tests pass only with an extra `await`                   | The code under test resolves in a later microtask            |
| A timer fires later than requested                      | The thread was busy; delays are minimums                     |
| Logs appear in a surprising order                       | Microtasks run before tasks queued earlier                   |

## Common mistakes {#mistakes}

:::mistake[Expecting setTimeout(fn, 0) to run immediately]
The callback becomes a task. It runs after the current code and after all microtasks. Browsers also clamp nested timers to at least 4 ms.
:::

:::mistake[Blocking the thread with heavy synchronous loops]
Nothing else can run until the loop finishes, including painting. Split the work or move it to a Worker.
:::

:::mistake[Queueing microtasks recursively]
The microtask queue is drained completely before the next task, so recursive microtasks freeze the page.
:::

:::mistake[Forgetting that code after await runs later]
Everything after `await` is a continuation. Variables may have changed and the caller has already moved on.
:::

## Practice {#practice}

::exercise{slug="event-loop-order"}

::exercise{slug="event-loop-sleep"}

::exercise{slug="event-loop-await-first"}

::exercise{slug="event-loop-fill-promise"}

## Check your understanding {#check}

::knowledge-check
