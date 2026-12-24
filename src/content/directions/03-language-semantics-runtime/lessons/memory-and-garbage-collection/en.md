---
title: Memory and Garbage Collection
summary: JavaScript frees memory on its own, but only for objects that nothing can reach any more. This lesson explains reachability, how the garbage collector works, and how to write programs that do not hold on to data forever.
objectives:
  - Describe the life of an object from creation to collection
  - Decide whether an object is still reachable
  - Recognise the usual causes of growing memory use
  - Choose between Map and WeakMap for data that belongs to an object
---

## Why memory matters {#why}

You never free memory by hand in JavaScript, so it is easy to forget that memory exists. A page that is open for five minutes hides every mistake. A dashboard that stays open all day, or a server that runs for weeks, shows them: it becomes slower and slower, and finally stops. Such a program usually has no wrong calculation. It only keeps references to things it no longer needs.

:::beginner
Every object you create takes up some memory. As long as your program can still get to the object, it must be kept. When nothing leads to it any more, its memory can be used again. The part of JavaScript that finds such objects is the **garbage collector**.

```js runnable
let user = { name: "Ana" };
console.log(user.name); // Ana

user = null;
console.log(user); // null
```

After the last assignment no variable refers to the object `{ name: "Ana" }`. Nobody can ever use it again, so the garbage collector may remove it. You do not need to do anything.

The important word is **reach**. If the same object is also stored in an array, it stays:

```js runnable
let user = { name: "Ana" };
const everyone = [user];

user = null;
console.log(everyone[0].name); // Ana
```

The variable is empty, but the array still leads to the object. Lists that only grow are therefore the most common reason why a program needs more and more memory.
:::

:::deep

## Stack and heap {#stack-and-heap}

When a function is called, the engine sets up a **stack frame** for its local variables and removes it when the function ends. Objects, arrays and functions live on the **heap**, a large area without a fixed order, because they may outlive the call that created them. Variables captured by a closure are stored on the heap for the same reason.

This is a useful model rather than a rule of the language. The specification does not mention stack or heap, and engines optimise freely.

## Mark and sweep {#mark-and-sweep}

The collector starts from a set of **roots**: global variables, the variables of all running functions, and references held by the environment, such as active timers and event listeners of elements on the page. It follows every reference and marks each object it reaches. Everything without a mark is garbage, and its memory is released.

Two objects that refer only to each other are not reachable from a root, so they are collected. Cycles are not a problem:

```js runnable
function createPair() {
  const a = {};
  const b = { partner: a };
  a.partner = b;
  return "done";
}

console.log(createPair()); // done
```

After the call both objects are garbage, although each is still referenced by the other.

## Generations {#generations}

Most objects die young: a temporary array, the result of a `map`, an object literal for one calculation. V8 therefore divides the heap. New objects are created in a small **young generation**, which is cleaned often and quickly by copying the few survivors. Objects that survive twice move to the **old generation**, which is cleaned less often by marking and sweeping. Much of this work happens in parallel or in small steps, so that the page does not freeze.

In practice, short-lived objects are cheap. Problems come from objects that should be short-lived and are not.

## References that do not keep anything alive {#weak}

The keys of a `WeakMap` are held **weakly**. If a key object is not reachable in any other way, the entry disappears together with its value. Because entries may vanish at any time, a `WeakMap` has no `size` and cannot be iterated.

`WeakRef` and `FinalizationRegistry` go further and let you observe collection. The moment of collection is unpredictable and may never come, so do not build program logic on them.
:::

Follow the references and see which objects are removed:

::visualization{id="garbage-collection"}

## What keeps an object alive {#reachable}

| Reference                                  | Keeps the object until                      |
| ------------------------------------------ | ------------------------------------------- |
| A variable in a running function           | The function ends                           |
| A variable captured by a closure           | The closure itself is unreachable           |
| A global or module variable                | It is overwritten, or the page is closed    |
| An entry in an array, `Map` or `Set`       | The entry is removed                        |
| A callback of `setInterval`                | `clearInterval` is called                   |
| An event listener                          | It is removed, or its target is collected   |

## Three typical leaks {#leaks}

**A cache without a limit.** Every new key adds an entry, and nothing ever removes one. Limit the size, or remove old entries.

```js runnable
const cache = new Map();

function remember(key, value, limit = 2) {
  cache.set(key, value);
  if (cache.size > limit) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
}

remember("a", 1);
remember("b", 2);
remember("c", 3);

console.log([...cache.keys()].join(", ")); // b, c
```

A `Map` remembers the order in which keys were added, so its first key is the oldest.

**A forgotten timer or listener.** The callback and everything it uses stay in memory until you stop it. Whoever starts something should also be able to stop it:

```js
function showClock(element) {
  const id = setInterval(() => {
    element.textContent = new Date().toLocaleTimeString();
  }, 1000);
  return () => clearInterval(id);
}

const stop = showClock(document.querySelector("#clock"));
// later, when the clock is removed from the page:
stop();
```

**Extra data for objects you do not own.** A `Map` with elements or users as keys keeps every one of them alive. A `WeakMap` does not:

```js runnable
const clicks = new WeakMap();

function countClick(element) {
  clicks.set(element, (clicks.get(element) ?? 0) + 1);
  return clicks.get(element);
}

const button = { id: "save" };
countClick(button);
console.log(countClick(button)); // 2
```

When the button disappears from the program, its counter disappears with it.

## Finding a leak {#finding}

1. Open the **Memory** panel of the browser's developer tools and take a heap snapshot.
2. Use the feature you suspect several times, for example open and close a dialog ten times.
3. Take a second snapshot and compare it with the first. Look for objects whose number grew by ten.
4. Select one of them. The **Retainers** section shows the chain of references that keeps it alive. Cut that chain in your code.

## Common mistakes {#mistakes}

:::mistake[Setting every variable to null]
Local variables disappear on their own when the function ends. Assigning `null` only helps for references that live long, such as module variables and properties of long-lived objects.
:::

:::mistake[Passing a new function to removeEventListener]
`removeEventListener("click", () => save())` removes nothing, because this is a different function from the one that was added. Keep a reference to the original function, or use an `AbortSignal`.
:::

:::mistake[Taking high memory use for a leak]
The collector runs when it seems worthwhile, not immediately. Memory that rises and falls is normal. A leak is a level that keeps rising after every collection.
:::

:::mistake[Optimising too early]
Reusing objects to avoid garbage makes code harder to read and rarely faster. Measure first.
:::

## Practice {#practice}

::exercise{slug="memory-limited-cache"}

::exercise{slug="memory-predict-reach"}

::exercise{slug="memory-fix-history"}

::exercise{slug="memory-complete-weak"}

::exercise{slug="memory-what-leaks"}

::exercise{slug="memory-subscriptions"}

## Check your knowledge {#check}

::knowledge-check
