---
title: Stacks and Queues
summary: Two structures that deliberately permit less than an array. A stack returns the last one first, and a queue the first one first. This lesson shows why this restriction is useful, how to build both efficiently, and the tasks in which they appear.
objectives:
  - Explain LIFO and FIFO and recognise them in tasks
  - Use an array as a stack and avoid it as a large queue
  - Check nested structures with a stack
  - Build a queue with O(1) for both operations
---

## Why permit less? {#why}

An array can do everything: access anywhere, insert, sort. A stack and a queue can do only two things, put something in and take something out. Precisely this is their value. Whoever reads `stack.pop()` knows at once **which** element comes: the last one. Whoever reads `queue.dequeue()` knows: the one that has waited longest. The restriction is a promise. And you already use both every day, for every function call is on a stack, and every event handler waits in a queue.

:::beginner
**Stack**: a pile of plates. You put a clean plate on top, and you also take one from the top. What was put down last is taken first. In English: *last in, first out*, **LIFO**.

**Queue**: the queue at the bakery. You join at the back, and the one at the front is served. Whoever came first gets their turn first: *first in, first out*, **FIFO**.

| Situation                                   | Which one? | Why?                                          |
| ------------------------------------------- | ---------- | --------------------------------------------- |
| The "Back" button of the browser            | Stack      | The page visited last comes first             |
| Undo in the text editor                     | Stack      | The last step is undone first                 |
| Print jobs                                  | Queue      | Whoever printed first gets the paper first    |
| Messages in a chat                          | Queue      | The order should be kept                      |
| Functions that call one another             | Stack      | The innermost one finishes first              |

A test question for every task: **"Who is next, the newest or the oldest?"** The newest: stack. The oldest: queue.
:::

:::deep

## Ring buffer {#ring}

If the maximum size of a queue is known, an array of fixed size is enough. Two indexes move round in a circle with `% capacity`. Nothing is ever moved or created anew. Sound cards, network drivers and log files with "the last 1,000 lines" work like this.

## Deque {#deque}

A **deque** (double-ended queue) permits putting in and taking out on both sides in O(1). With it the maximum of a sliding window can be calculated in O(n). For this you keep a **monotonic** deque, in which the values only fall.

## Monotonic stack {#monotonic}

"For each day: how long until it becomes warmer?" looks like O(n²). With a stack of the days that are still waiting for an answer, it becomes O(n), because each day is put on once and taken off once. Look for this pattern in tasks with "the next greater element".

## Priority queue {#priority}

Sometimes it is not the oldest one's turn but the most important one's, as in the emergency department. For this there is the **heap**, with a lesson of its own.

## Backpressure {#backpressure}

A queue into which more goes than comes out grows until the memory is full. Every queue in production needs an answer to the question of what happens when it is full: reject, slow down the sender or drop the oldest.
:::

## Stack: an array is enough {#stack}

`push` and `pop` work at the end and are O(1). You need nothing more:

```js title="stack.js" runnable
const history = [];

history.push("home");
history.push("products");
history.push("tea");

console.log(history.pop()); // tea
console.log(history.at(-1)); // products
console.log(history.length); // 2
```

`at(-1)` looks at the top element without removing it. This is usually called `peek`.

## Queue: careful with shift {#queue}

`push` and `shift` together make a queue. But `shift` removes the first element, and all the others have to move up. With ten entries nobody notices. With 100,000 each step may become expensive.

A simple solution: do not move, but remember how far you have come.

```js title="queue.js" runnable
class Queue {
  #items = new Map();
  #first = 0;
  #next = 0;

  enqueue(value) {
    this.#items.set(this.#next, value);
    this.#next += 1;
  }

  dequeue() {
    if (this.size === 0) return undefined;
    const value = this.#items.get(this.#first);
    this.#items.delete(this.#first);
    this.#first += 1;
    return value;
  }

  get size() {
    return this.#next - this.#first;
  }
}

const queue = new Queue();
queue.enqueue("Ana");
queue.enqueue("Ben");
console.log(queue.dequeue(), queue.size); // Ana 1
```

Both operations are O(1), and what has been taken out is released.

## Nested structures need a stack {#nesting}

Brackets, HTML tags, folders within folders: whatever was opened **last** must be closed **first**. This is the definition of a stack:

| Read | Stack afterwards | Comment                           |
| ---- | ---------------- | --------------------------------- |
| `(`  | `(`              | opened                            |
| `[`  | `( [`            | opened                            |
| `]`  | `(`              | fits the one on top, take it off  |
| `)`  | empty            | fits. At the end empty, so valid  |

Your editor, every compiler and every JSON parser work according to this principle. You build it yourself in the first exercise.

## The call stack {#call-stack}

Every function call puts a frame on the stack, and every `return` takes one off:

```js title="call-stack.js" runnable
const log = [];
function outer() {
  log.push("outer starts");
  inner();
  log.push("outer ends");
}
function inner() {
  log.push("inner");
}
outer();
console.log(log.join(" | ")); // outer starts | inner | outer ends
```

This is why an error message is called a *stack trace*, and an endless recursion ends with *Maximum call stack size exceeded*. Every recursion can be rewritten with a stack of your own:

```js title="own-stack.js" runnable
function sumNested(list) {
  const stack = [list];
  let sum = 0;
  while (stack.length > 0) {
    const item = stack.pop();
    if (Array.isArray(item)) stack.push(...item);
    else sum += item;
  }
  return sum;
}

console.log(sumNested([1, [2, [3, 4]], 5])); // 15
```

## Queues in everyday life {#everyday}

The event loop takes tasks out of a queue. Emails, image processing and payments are put into a queue on servers (BullMQ, SQS), so that the answer to the visitor does not have to wait. A queue also limits how much happens **at the same time**. And searching a graph with a queue finds the shortest path, which you will see in the lesson on graphs.

## Common mistakes {#mistakes}

:::mistake[shift in a large loop]
`while (queue.length) queue.shift()` may become O(n²). Use an index or a real queue.
:::

:::mistake[Taking out of an empty structure]
`[].pop()` returns `undefined` and no error. If `undefined` can also be a value, check the size beforehand.
:::

:::mistake[Checking only the number of brackets]
`)(` and `(]` have the right number and are nevertheless wrong. The order counts, and for this you need a stack.
:::

:::mistake[A queue without a limit]
If the recipient is slower than the sender, it grows forever. Determine what happens when it is full.
:::

## Practice {#practice}

::exercise{slug="stack-balanced-brackets"}

::exercise{slug="stack-predict-order"}

::exercise{slug="queue-fix-browser-history"}

::exercise{slug="stack-complete-names"}

::exercise{slug="stack-or-queue"}

::exercise{slug="queue-constant-time"}

## Check your knowledge {#check}

::knowledge-check
