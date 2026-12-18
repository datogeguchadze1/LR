---
title: Design Patterns
summary: Certain problems return in every program, and for them proven solutions with names exist. This lesson shows the patterns that you really meet in JavaScript, in the short form the language permits, and when it is better to do without.
objectives:
  - Recognise frequent patterns in code and name them
  - Write strategy, observer, adapter, decorator and command in modern JavaScript
  - Choose a pattern according to the problem
  - Recognise when a pattern only adds complexity
---

## Why solutions have names {#why}

"We put an adapter in front of it." This sentence saves a conversation of ten minutes, provided that everybody knows the word. That is the greatest benefit of design patterns: not the code but the common language. The classic book on the subject dates from 1994 and describes solutions for languages in which functions could not simply be passed around. In JavaScript many of its patterns shrink to three lines. The ideas behind them, however, are as useful as ever.

:::beginner
You know patterns from everyday life, only not under this name.

| Everyday life                                                        | Pattern       |
| -------------------------------------------------------------------- | ------------- |
| A travel plug, with which your device fits into a foreign socket      | **Adapter**   |
| A newspaper subscription: whoever has registered receives every issue | **Observer**  |
| By car, by train or on foot: one destination, several ways            | **Strategy**  |
| Gift wrapping: the content stays the same, something is added outside | **Decorator** |
| An order slip in a kitchen: a wish becomes a thing that can be passed on, collected and cancelled | **Command** |
| Reception at a hotel: one desk for everything behind it               | **Facade**    |

Nobody uses a travel plug because it is elegant. One uses it because the plug does not fit. It is the same here: **first comes the problem and then the pattern.** Whoever looks for a place for a pattern they have just learned builds a complicated program for a simple task.
:::

:::deep

## Patterns that the language has absorbed {#absorbed}

| Pattern    | In JavaScript today                                           |
| ---------- | ------------------------------------------------------------- |
| Iterator   | `for...of`, generators                                        |
| Singleton  | A module: it is run once and shared by everybody              |
| Prototype  | Built in, as well as `structuredClone`                        |
| Proxy      | `new Proxy(...)`                                              |
| Module     | `import` and `export`                                         |
| Template method | A function that receives another one as a parameter      |

## Dependency injection {#di}

Whoever creates everything needed inside cannot be tested and cannot be exchanged. Passing it in as a parameter solves both problems and needs no framework:

```js
const createOrders = ({ db, mailer, now = Date.now }) => ({
  /* ... */
});
```

There is **one** place where everything is put together, usually the start of the program. It is called the *composition root*.

## The price of observers {#observer-cost}

Decoupling also means: you no longer see in the code who reacts. An event that triggers an event that triggers an event is hard to follow. Within one module a direct call is nearly always better.

## Singletons and servers {#singletons}

A module with a changeable variable is a singleton. In the browser this is often harmless. On a server **all** requests share it, and the data of Ana can land with Ben.
:::

## Strategy: exchangeable behaviour {#strategy}

A long chain of `if` or `switch`, in which every branch does the same thing in a different way, is the sign. Make a table of functions out of it:

```js title="strategy.js" runnable
const shipping = {
  standard: (weight) => 5 + weight,
  express: (weight) => 12 + weight * 2,
  pickup: () => 0,
};

function shippingCost(method, weight) {
  if (!Object.hasOwn(shipping, method)) throw new Error(`Unknown method: ${method}`);
  return shipping[method](weight);
}

console.log(shippingCost("express", 3)); // 18
console.log(shippingCost("pickup", 3)); // 0
```

A new method is a new line. The rest of the program does not change.

## Observer: whoever is interested registers {#observer}

Something happens, and several parts that do not know one another want to react. You know it from `addEventListener` and from `EventEmitter`:

```js title="observer.js" runnable
function createStore(state) {
  const listeners = new Set();
  return {
    get: () => state,
    set(next) {
      state = next;
      listeners.forEach((listener) => listener(state));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const seen = [];
const cart = createStore(0);
const stop = cart.subscribe((count) => seen.push(count));
cart.set(1);
cart.set(2);
stop();
cart.set(3);
console.log(seen); // [1,2]
```

Libraries for state management such as Zustand and Redux are basically these twenty lines with comfort.

## Adapter and facade: a border around foreign code {#adapter}

An **adapter** translates an interface into the one your program expects. A **facade** hides several complicated steps behind one simple function. Both protect you from foreign code:

```js title="adapter.js" runnable
// This is what the foreign weather service returns
const foreign = { temp_f: 68, cond: { txt: "Sunny" } };

// This is what the program works with
function toWeather(data) {
  return { celsius: Math.round(((data.temp_f - 32) * 5) / 9), description: data.cond.txt };
}

console.log(toWeather(foreign)); // {"celsius":20,"description":"Sunny"}
```

If you change the provider, you change **one** file. Without this border `temp_f` would be in forty places.

## Decorator: adding something without changing it {#decorator}

A function receives a function and returns an extended one. The original does not notice:

```js title="decorator.js" runnable
function withCache(fn) {
  const cache = new Map();
  return (key) => {
    if (!cache.has(key)) cache.set(key, fn(key));
    return cache.get(key);
  };
}

let calls = 0;
const square = withCache((n) => {
  calls += 1;
  return n * n;
});

console.log(square(4) + square(4), calls); // 32 1
```

In the same way you add retries, measurements, logging or a check of rights. Middleware in Express is a chain of this idea.

## Command: an action as an object {#command}

If you describe an action as a thing, you can store it, repeat it, send it and **undo** it:

```js title="command.js" runnable
const addItem = (list, item) => ({
  run: () => list.push(item),
  undo: () => list.pop(),
});

const list = ["tea"];
const command = addItem(list, "cake");
command.run();
console.log(list.join(", ")); // tea, cake
command.undo();
console.log(list.join(", ")); // tea
```

Text editors, drawing programs and queues on servers work like this.

## Which pattern for which problem? {#choice}

| Observation                                             | Pattern to consider    |
| ------------------------------------------------------- | ---------------------- |
| A growing `switch` with variants of the same task       | Strategy               |
| Several parts must learn about a change                 | Observer               |
| A foreign interface does not fit                        | Adapter                |
| Five steps that always belong together                  | Facade                 |
| The same extra around many functions                    | Decorator, middleware  |
| Undo, repeat, process later                             | Command                |
| Creating an object requires knowledge and decisions     | Factory function       |
| None of these                                           | No pattern             |

## Common mistakes {#mistakes}

:::mistake[Looking for a problem for the pattern]
A factory for something created once, or a strategy with a single variant, is only more to read. Wait until the second or third case really exists.
:::

:::mistake[Transferring patterns from Java one to one]
An `AbstractShippingStrategyFactory` is an object with three functions in JavaScript.
:::

:::mistake[Foreign data structures throughout the program]
Translate at the border. Otherwise the provider determines how your code looks.
:::

:::mistake[Events where a call would be enough]
If exactly one part reacts and both belong together, call the function directly.
:::

## Practice {#practice}

::exercise{slug="patterns-middleware"}

::exercise{slug="patterns-predict-decorators"}

::exercise{slug="patterns-fix-observer"}

::exercise{slug="patterns-complete-names"}

::exercise{slug="patterns-when"}

::exercise{slug="patterns-undo-history"}

## Check your knowledge {#check}

::knowledge-check
