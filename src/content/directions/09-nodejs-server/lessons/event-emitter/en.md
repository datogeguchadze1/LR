---
title: The Event Emitter
summary: Many objects in Node.js report what happens to them, such as servers, streams and processes. All of them build on the class EventEmitter. This lesson shows how to use it, how to write your own emitters, and which two traps have already crashed many servers.
objectives:
  - Register, remove and trigger events with EventEmitter
  - Explain that listeners run synchronously and in order
  - Handle the special event error
  - Avoid memory leaks caused by listeners
---

## Why events on the server {#why}

An order has been paid. Now an email should go out, the stock should decrease and a statistic should be updated. If the order function calls all of this itself, it has to know every part, and with each new wish it grows. With events it simply says: "An order has been paid." Whoever is interested listens. Node.js itself works according to this principle: `server.on("request")`, `stream.on("data")`, `process.on("SIGTERM")`.

:::beginner
Think of a radio station. It broadcasts the news without knowing who is listening. You switch on your radio and tune in to the station. If nobody listens, it broadcasts anyway.

```js
import { EventEmitter } from "node:events";

const shop = new EventEmitter();

shop.on("paid", (order) => {
  console.log(`Send an email for order ${order.id}`);
});

shop.emit("paid", { id: 7 }); // Send an email for order 7
```

- **`on`** tunes in: "When `paid` comes, call this function."
- **`emit`** broadcasts and passes on information.

You choose the names of the events yourself. In contrast to the browser there is no event object. The listeners receive directly the values that were passed to `emit`.
:::

:::deep

## Asynchronous listeners {#async-listeners}

`emit` does not wait for promises. If an `async` listener fails, its promise is rejected without anyone noticing, and the process ends with an unhandled rejection. Either catch errors inside the listener, or create the emitter with `new EventEmitter({ captureRejections: true })`. Then a rejection triggers the `error` event.

If the program depends on the results of the listeners, events are the wrong tool. Call the functions directly and wait for them with `await`.

## Events as promises and sequences {#once-and-on}

`node:events` offers two bridges:

```js
import { on, once } from "node:events";

const [order] = await once(shop, "paid"); // wait for the next event

for await (const [order] of on(shop, "paid", { signal })) {
  // go through all future events
}
```

`once` is rejected if an `error` event comes first. That is exactly the behaviour one wants when waiting for "connected".

## EventEmitter and EventTarget {#event-target}

`EventTarget` is the standard from the browser and also exists in Node.js. It passes an event object, catches errors of individual listeners and knows `{ signal }`. `EventEmitter` is older and faster, and everything in the core of Node.js uses it. For code that should run in both worlds, `EventTarget` is the better choice.
:::

## The methods {#methods}

| Method                    | Effect                                                              |
| ------------------------- | ------------------------------------------------------------------- |
| `on(name, fn)`            | Register a listener                                                 |
| `once(name, fn)`          | Register a listener that is removed after the first call            |
| `off(name, fn)`           | Remove a listener. It has to be the same function                   |
| `emit(name, ...values)`   | Call all the listeners. Returns `true` if there was at least one    |
| `listenerCount(name)`     | Number of listeners                                                 |

## Synchronous and in order {#synchronous}

`emit` calls the listeners immediately, one after another, in the order of their registration. Only then does the next line run. A minimal emitter shows why:

```js title="mini.js" runnable
class MiniEmitter {
  #listeners = new Map();

  on(name, fn) {
    if (!this.#listeners.has(name)) this.#listeners.set(name, []);
    this.#listeners.get(name).push(fn);
  }

  emit(name, ...values) {
    for (const fn of this.#listeners.get(name) ?? []) fn(...values);
  }
}

const steps = [];
const shop = new MiniEmitter();
shop.on("paid", (id) => steps.push(`email ${id}`));
shop.on("paid", (id) => steps.push(`stock ${id}`));

steps.push("before");
shop.emit("paid", 7);
steps.push("after");

console.log(steps.join(", ")); // before, email 7, stock 7, after
```

Two consequences: a slow listener delays everyone who called `emit`. And if a listener throws an error, the following ones are not called, and the error reaches the caller of `emit`.

## The special event error {#error}

The name `error` has a special meaning. If it is triggered and **nobody is listening**, Node.js throws the error, and the process ends:

```js
shop.emit("error", new Error("Payment service unreachable")); // crash without a listener
```

This is intended, because errors should not go unnoticed. But it means: everything that inherits from `EventEmitter` needs a listener for `error`, including streams, sockets and database connections. A single interrupted connection without such a listener can stop a whole server.

## Your own emitters {#own}

Usually a class inherits from `EventEmitter`:

```js title="order-service.js"
import { EventEmitter } from "node:events";

export class OrderService extends EventEmitter {
  async pay(order) {
    await charge(order);
    this.emit("paid", order); // first the action, then the report
  }
}

const orders = new OrderService();
orders.on("paid", sendReceipt);
orders.on("paid", updateStock);
orders.on("error", logError);
```

Document the names and values of your events. They belong to the interface of the class, just like its methods.

## Forgotten listeners {#leaks}

```js
function handle(request) {
  shop.on("paid", () => notify(request)); // one more for each request
}
```

Here every request adds a listener that is never removed. It also keeps the whole `request` in memory. From the eleventh listener for the same event, Node.js warns:

```text
MaxListenersExceededWarning: Possible EventEmitter memory leak detected.
11 paid listeners added to [EventEmitter].
```

This warning is nearly always right. Raising the limit with `setMaxListeners` only silences it. Remove the listener with `off` when it is no longer needed, or use `once`.

## Common mistakes {#mistakes}

:::mistake[No listener for error]
An `error` event without a listener ends the process. Register one for every emitter.
:::

:::mistake[emit in the constructor]
At this moment nobody can have registered yet, so the event is lost. Postpone it, for example with `queueMicrotask`.
:::

:::mistake[Expecting emit to wait]
`await shop.emit(...)` waits for nothing. The result is only `true` or `false`.
:::

:::mistake[Using events for everything]
Chains of events are hard to follow, because nobody sees in the code who reacts. If there is exactly one receiver and you need its result, call the function directly.
:::

## Practice {#practice}

::exercise{slug="emitter-build"}

::exercise{slug="emitter-predict-order"}

::exercise{slug="emitter-fix-leak"}

::exercise{slug="emitter-complete-service"}

::exercise{slug="emitter-true-statements"}

::exercise{slug="emitter-once-promise"}

## Check your knowledge {#check}

::knowledge-check
