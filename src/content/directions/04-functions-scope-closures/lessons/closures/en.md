---
title: Closures
summary: A closure is a function together with the environment it was created in. Closures let functions keep private state, build specialised functions and remember context long after the outer function has returned.
objectives:
  - Explain what a closure is in terms of lexical environments and the scope chain
  - Predict which values a closure sees, including in loops with var and let
  - Use closures for private state, function factories and memoization
  - Recognise when a closure keeps memory alive and how to avoid leaks
---

## Why closures matter {#why}

Almost every non-trivial JavaScript program relies on closures, often without naming them. Event handlers that remember which item they belong to, React hooks, debounce and throttle helpers, module-private variables and middleware chains all work because a function keeps access to the variables that were in scope where it was written.

:::beginner
Think of a function as carrying a small backpack. When you create a function inside another function, JavaScript packs a reference to the surrounding variables into that backpack. Wherever the inner function goes later, it can still open the backpack and use those variables.

```js title="greeter.js" runnable
function makeGreeter(greeting) {
  // `greeting` lives in makeGreeter's scope
  return function greet(name) {
    return `${greeting}, ${name}!`;
  };
}

const sayHello = makeGreeter("Hello");
const sayHi = makeGreeter("Hi");

console.log(sayHello("Ada")); // Hello, Ada!
console.log(sayHi("Linus")); // Hi, Linus!
```

`makeGreeter` has finished running by the time `sayHello("Ada")` is called, yet `greet` still knows `greeting`. Each call to `makeGreeter` creates a new, separate backpack, so `sayHello` and `sayHi` remember different greetings.

The important word is **reference**: the backpack does not hold a copy of the value from the moment the function was created. It holds the variable itself. If the variable changes later, the closure sees the new value.

```js runnable
function makeCounter() {
  let count = 0;
  return function increment() {
    count += 1;
    return count;
  };
}

const next = makeCounter();
console.log(next()); // 1
console.log(next()); // 2
console.log(next()); // 3
```

Nothing outside `makeCounter` can read or change `count` directly. The only way to touch it is through `next`. This is how closures give you private state.
:::

:::deep

## Lexical environments {#lexical-environments}

The specification describes scope with **Environment Records**. Every time code enters a function call, a block with `let`/`const`, a module or the global scope, the engine creates an Environment Record that maps identifiers to bindings. Each record also has an `[[OuterEnv]]` reference to the record of the code that surrounds it _in the source text_. The chain of `[[OuterEnv]]` links is the **scope chain**.

When a function object is created, `OrdinaryFunctionCreate` stores the currently running environment in the function's internal `[[Environment]]` slot. When the function is later called, the new function Environment Record gets `[[OuterEnv]] = F.[[Environment]]`. That one assignment is the whole mechanism of closures: name lookup inside the function walks from its own record to the record where the function was _defined_, not where it is _called_.

```js runnable
const label = "global";

function outer() {
  const label = "outer";
  return function inner() {
    return label;
  };
}

function caller(fn) {
  const label = "caller";
  return fn();
}

console.log(caller(outer())); // "outer": lexical, not dynamic, scope
```

::visualization{id="closures"}

## What exactly is captured {#what-is-captured}

A closure captures **bindings**, not values. Two functions created in the same call share one Environment Record, so they see each other's writes:

```js runnable
function makeAccount(initial) {
  let balance = initial;
  return {
    deposit(amount) {
      balance += amount;
    },
    getBalance() {
      return balance;
    },
  };
}

const account = makeAccount(100);
account.deposit(50);
console.log(account.getBalance()); // 150, both methods share `balance`
```

Engines optimise this. V8 analyses each function at parse time and only places variables that are referenced by inner functions into a heap-allocated _Context_ object; other locals stay in registers or on the stack and disappear when the call returns. In practice, a closure keeps alive the context objects on its scope chain, and those contain every variable that _any_ inner function of that scope references.

## Closures in loops {#loops}

`var` is function-scoped, so a loop with `var` has one binding shared by all iterations. `let` in a `for` head creates a fresh binding per iteration (ES2015, `CreatePerIterationEnvironment` in the specification).

```js runnable
const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}
console.log(withVar.map((f) => f())); // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}
console.log(withLet.map((f) => f())); // [0, 1, 2]
```

## Memory and lifetime {#memory}

A context object stays reachable as long as any function that closes over it is reachable. This is correct behaviour, but it can retain more than you expect:

```js
function attachLogger(element) {
  const hugeReport = buildReport(); // several MB
  const summary = hugeReport.summary;

  element.addEventListener("click", () => {
    console.log(summary);
  });
}
```

Only `summary` is referenced, so engines that allocate contexts per referenced variable will release `hugeReport` after the call. The risk appears when another inner function in the same scope references the large object: then it lives in the shared context for as long as the click handler lives. Practical rules:

- Copy what you need into a small variable before creating long-lived callbacks.
- Remove event listeners, clear intervals and unsubscribe when the owner goes away; otherwise the closure and everything it retains stays reachable.
- Use DevTools heap snapshots and look at the _(closure)_ and _Context_ entries in the retainers panel when memory grows.
  :::

## Real-world uses {#uses}

| Pattern                        | What the closure keeps                               |
| ------------------------------ | ---------------------------------------------------- |
| Private state (module pattern) | Variables that should not be reachable from outside  |
| Function factories             | Configuration such as a base URL or a multiplier     |
| Partial application            | Arguments supplied early, e.g. `const add5 = add(5)` |
| Event handlers                 | The item, index or id the handler belongs to         |
| Memoization                    | A cache shared across calls                          |
| Debounce and throttle          | The pending timer id and last call time              |

```js title="memoize.js" runnable
function memoize(fn) {
  const cache = new Map();
  return function memoized(arg) {
    if (cache.has(arg)) return cache.get(arg);
    const result = fn(arg);
    cache.set(arg, result);
    return result;
  };
}

const slowSquare = (n) => {
  for (let i = 0; i < 1e6; i++); // simulate work
  return n * n;
};

const fastSquare = memoize(slowSquare);
console.log(fastSquare(12)); // computed
console.log(fastSquare(12)); // from cache
```

## Common mistakes {#mistakes}

:::mistake[Expecting a snapshot of the value]
A closure reads the variable when it runs, not when it was created. If the variable changes between creation and call, the closure sees the latest value.
:::

:::mistake[Using var in loops with callbacks]
All callbacks share one `var` binding and see its final value. Use `let` (or `const` in `for...of`) so each iteration gets its own binding.
:::

:::mistake[Creating closures inside hot loops without need]
Creating a new function on every iteration of a performance-critical loop allocates objects and context records. Hoist the function out of the loop when it does not need per-iteration data.
:::

:::mistake[Forgetting to release long-lived callbacks]
A listener, interval or subscription keeps its closure, and everything the closure references, alive until it is removed.
:::

## Practice {#practice}

::exercise{slug="closures-make-counter"}

::exercise{slug="closures-loop-output"}

::exercise{slug="closures-fix-loop"}

::exercise{slug="closures-what-is-captured"}

## Check your understanding {#check}

::knowledge-check
