---
title: Memory Leaks
summary: JavaScript tidies up by itself, but only what nobody holds on to any more. This lesson shows the five places where programs hold on by mistake, how to find a leak with heap snapshots, and how to build code that cleans up after itself.
objectives:
  - Explain why memory leaks exist despite garbage collection
  - Recognise the five most frequent causes
  - Find a leak with snapshots
  - Plan tidying up from the start, with signals, limits and weak references
---

## Why a program gets slower and slower {#why}

A page is fast in the morning and sluggish by the afternoon. A server runs for three days and then crashes, and after the restart everything is fine again, for three days. Such errors are unpleasant, because no single line is wrong and no test fails. Something merely remains, a little with every click or request. With pages that stay open for a long time and with servers that run for months, "a little" is enough.

:::beginner
Imagine a library that tidies up by itself. Every night somebody goes through the rooms and puts away all the books that **nobody is holding on to**. A good system.

But then there is a list at the entrance: "Books that Ana might still need." Ana moved away a year ago. Nobody has crossed out the entry. So the books stay on the table, and every week new ones are added. The cleaner is not doing anything wrong. They cannot know that nobody needs the books any more.

This is precisely a **memory leak**. The garbage collector deletes everything that can no longer be reached. What is still on some list can be reached and remains.

| In the library              | In the program                             |
| --------------------------- | ------------------------------------------ |
| Book                        | Object                                     |
| List at the entrance        | Array, Map, listener, timer                |
| Crossing out an entry       | `delete`, `removeEventListener`, `clearInterval` |
| Cleaner at night            | Garbage collector                          |

The remedy is always the same: whoever puts something on a list must also plan when it is crossed out.
:::

:::deep

## Retainers {#retainers}

In a heap snapshot every object has **retainers**, the objects that hold on to it. The chain leads to a root, such as `window`. Distinguish two sizes:

- **Shallow size**: the object itself
- **Retained size**: everything that would become free if it disappeared

A tiny listener can have a retained size of many megabytes, because its closure holds on to a whole page.

## What a closure holds {#closures}

Functions created in the same scope **share** one environment in V8. If one of them uses a large variable, it is kept alive as long as **any** of them lives, even if the surviving one does not use it. Therefore do not keep large data in a scope from which long-lived functions arise.

## Weak references {#weak}

| Tool                   | What it does                                                          |
| ---------------------- | --------------------------------------------------------------------- |
| `WeakMap`              | Data about an object that disappears together with the object         |
| `WeakSet`              | Marking objects without holding on to them                            |
| `WeakRef`              | A reference that permits deletion; `deref()` may return `undefined`   |
| `FinalizationRegistry` | A message after deletion, at some point or never                      |

The first two belong in everyday life. The last two are for special cases. Never base the logic of a program on when the garbage collector runs.

## Explicit resource management {#using}

With `using` a resource is closed at the end of the block, even after an error. The object needs a method `[Symbol.dispose]`. Newer versions of Node.js, Chromium and TypeScript support it. It is the language's answer to the question "who tidies up?".
:::

## The five usual suspects {#suspects}

**1. Event listeners that remain.** A component registers with `window` or `document` and is removed later. `window` still knows the function, the function knows the component, and the component knows its data.

**2. Timers.** A `setInterval` runs until somebody stops it. Everything its function uses lives exactly as long.

**3. Caches without a limit.** A `Map` that stores every result is at first a cache and later a leak.

**4. Detached elements.** You remove an element from the page but still have it in a variable. With it the whole subtree remains.

**5. Global lists.** Logs, histories, open connections. On a server module variables live as long as the process and are shared by all requests.

This model shows the first case. A single forgotten line, and the list grows:

```js title="listeners.js" runnable
const listeners = new Set();

function openDialog({ cleansUp }) {
  const content = new Array(1000).fill("text");
  const onResize = () => content.length;
  listeners.add(onResize);
  return () => {
    if (cleansUp) listeners.delete(onResize);
  };
}

for (let i = 0; i < 50; i += 1) openDialog({ cleansUp: true })();
console.log(listeners.size); // 0

for (let i = 0; i < 50; i += 1) openDialog({ cleansUp: false })();
console.log(listeners.size); // 50
```

Fifty closed dialogs, and all their contents are still in memory.

## One signal for everything {#signal}

With three listeners, a timer and a request it is easy to forget one when tidying up. An `AbortController` collects them:

```js title="component.js"
function mount(element) {
  const controller = new AbortController();
  const { signal } = controller;

  window.addEventListener("resize", update, { signal });
  document.addEventListener("keydown", onKey, { signal });
  fetch("/api/data", { signal }).then(show, ignoreAbort);

  const timer = setInterval(update, 1000);
  signal.addEventListener("abort", () => clearInterval(timer));

  return () => controller.abort();
}
```

The function returns its own tidying up. Exactly this pattern is also used by React with `useEffect`.

## Data that belongs to an object {#weakmap}

Do you want to remember something about an element or a user object? With a `Map` you hold on to the object forever. With a `WeakMap` the entry disappears along with it:

```js title="weakmap.js" runnable
const clicks = new WeakMap();

function count(element) {
  clicks.set(element, (clicks.get(element) ?? 0) + 1);
  return clicks.get(element);
}

const button = { name: "save" };
count(button);
console.log(count(button)); // 2
console.log(clicks.has({ name: "save" })); // false
```

A `WeakMap` has no `size` and cannot be gone through, because its content depends on when tidying up took place.

## Finding a leak {#finding}

First, the suspicion: in the **Performance monitor** or Task Manager of Chrome memory rises and does not fall again, even after pressing the bin symbol. Sawtooth patterns are normal. What matters is whether the **lowest points** rise.

Then, the three-snapshot method in the **Memory** panel:

1. Take a snapshot.
2. Carry out the suspicious action ten times, for example opening and closing a dialog. Take a second one.
3. Another ten times, a third one.
4. Choose the comparison between the snapshots. What has grown by exactly ten each time?
5. Click on such an object and read the **retainers** from top to bottom. The first name you recognise is usually the cause.

Search for "Detached" to find elements that are no longer on the page.

For Node.js start with `node --inspect` and use the same panel, or watch `process.memoryUsage().heapUsed`.

## Common mistakes {#mistakes}

:::mistake[Removing a listener with a new function]
`removeEventListener("resize", () => update())` removes nothing, because it is a different function. Keep the reference, or use a signal.
:::

:::mistake[Suspecting a leak at every increase]
The garbage collector runs when it wants. Only if memory remains after a forced collection is there something to look for.
:::

:::mistake[A cache without a limit]
Decide the maximum size or lifetime at the moment you create it.
:::

:::mistake[Setting everything to null]
Local variables disappear on their own. It helps only with long-lived references, and there removing the entry is better.
:::

## Practice {#practice}

::exercise{slug="leak-disposable-bag"}

::exercise{slug="leak-predict-listeners"}

::exercise{slug="leak-fix-remove-listener"}

::exercise{slug="leak-complete-tools"}

::exercise{slug="leak-which-remains"}

::exercise{slug="leak-bounded-cache"}

## Check your knowledge {#check}

::knowledge-check
