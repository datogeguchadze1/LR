---
title: Higher-Order Functions
summary: A higher-order function receives a function, returns one, or does both. This lesson shows how to use them to remove repetition, add behaviour such as waiting or caching to existing functions, and build larger functions from small ones.
objectives:
  - Recognise higher-order functions and explain what they make possible
  - Write functions that create and return specialised functions
  - Wrap a function to add behaviour without changing it
  - Use partial application, currying and composition where they help
---

## Why this matters {#why}

Programs contain repetition that is hard to see. Ten functions differ in one line, or five places wait until the user stops typing. You cannot remove such repetition with variables alone, because the part that differs is an action. Functions that work with other functions let you separate what always stays the same from what changes.

:::beginner
In JavaScript a function is a value, like a number or a text. You can pass it to another function, and a function can also give one back. A function that does one of these things is called a **higher-order function**.

You already know the first kind. `map` receives a function and decides when to call it:

```js runnable
const prices = [10, 20];
console.log(prices.map((price) => price * 2).join(", ")); // 20, 40
```

The second kind creates functions. Think of a machine that builds machines:

```js runnable
function multiplyBy(factor) {
  return (number) => number * factor;
}

const double = multiplyBy(2);
const triple = multiplyBy(3);

console.log(double(5)); // 10
console.log(triple(5)); // 15
```

`multiplyBy(2)` does not multiply anything yet. It returns a new function that remembers the `2`. You give this function a name and use it as often as you like.
:::

:::deep

## Currying and partial application {#currying}

**Partial application** fixes some arguments of a function and returns a function for the rest. **Currying** turns a function with several parameters into a chain of functions with one parameter each.

```js runnable
const add = (a) => (b) => a + b;
console.log(add(2)(3)); // 5

function partial(fn, ...fixed) {
  return (...rest) => fn(...fixed, ...rest);
}

const log = (level, area, text) => `[${level}] ${area} - ${text}`;
const warn = partial(log, "warn");
console.log(warn("cart", "empty")); // [warn] cart - empty
```

Both rely on a closure. Put the parameter that changes least often first, so that fixing it is useful. A generic `curry` helper can use `fn.length`, the number of declared parameters. Note that `length` does not count rest parameters, nor any parameter from the first one with a default value onwards.

## Keeping this in wrappers {#wrappers-this}

A wrapper around a method must pass on `this`. An arrow function as the outer wrapper would take `this` from the wrong place, so use an ordinary function and `call` or `apply`:

```js runnable
function logged(fn) {
  return function (...args) {
    const result = fn.apply(this, args);
    return `${fn.name} -> ${result}`;
  };
}

const account = {
  balance: 50,
  withdraw: logged(function withdraw(amount) {
    this.balance -= amount;
    return this.balance;
  }),
};

console.log(account.withdraw(20)); // withdraw -> 30
```

## What it costs {#cost}

Each call of a factory creates a new function object and keeps its closure alive. That rarely matters, but identity does. Two functions created by the same factory are never equal, so code that compares functions, such as `removeEventListener` or the dependency lists of React, sees a new value each time.
:::

## Wrapping functions {#wrapping}

A wrapper receives a function and returns one that behaves almost the same, with something added. The original stays unchanged.

```js title="measure.js" runnable
function countCalls(fn) {
  function wrapped(...args) {
    wrapped.calls++;
    return fn(...args);
  }
  wrapped.calls = 0;
  return wrapped;
}

const max = countCalls(Math.max);
console.log(max(3, 8)); // 8
console.log(max(1, 2, 3)); // 3
console.log(max.calls); // 2
```

Three things make a good wrapper. It passes on all arguments with `...args`, it returns the result, and it does not hide errors.

## Debounce and throttle {#timing}

A search field triggers an event on every key press. Asking the server each time would be wasteful. **Debounce** waits until there has been a pause:

```js title="debounce.js"
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const search = debounce((text) => console.log(`Searching for ${text}`), 300);
input.addEventListener("input", () => search(input.value));
```

Every call cancels the previous timer, so only the last one in a quick series has an effect. **Throttle** is the related idea of calling a function at most once per interval, for example while scrolling.

| Situation                          | Use      |
| ---------------------------------- | -------- |
| Search while typing, saving a form | Debounce |
| Scrolling, dragging, resizing      | Throttle |

## Composition {#composition}

Small functions can be joined so that the result of one becomes the input of the next:

```js title="slug.js" runnable
const pipe =
  (...steps) =>
  (value) =>
    steps.reduce((result, step) => step(result), value);

const trim = (text) => text.trim();
const lower = (text) => text.toLowerCase();
const dashes = (text) => text.replaceAll(" ", "-");

const createSlug = pipe(trim, lower, dashes);

console.log(createSlug("  Hello New World ")); // hello-new-world
```

`createSlug` reads like a list of steps. Each step can be tested alone and used elsewhere.

## When a plain function is better {#when-not}

These techniques are tools, not goals. If you only need a function once, write it directly. A chain such as `f(a)(b)(c)` saves nothing if all three values are known at the same moment, and it is harder to read and to debug.

A good sign for a higher-order function is that you have written the same structure three times and only one action inside it differs.

## Common mistakes {#mistakes}

:::mistake[Calling instead of passing]
`debounce(search(), 300)` runs `search` immediately and passes on its result. Pass the function itself: `debounce(search, 300)`.
:::

:::mistake[Forgetting the result in a wrapper]
If the inner function does not `return fn(...args)`, every wrapped function suddenly gives back `undefined`.
:::

:::mistake[Creating the debounced function on every event]
`input.oninput = () => debounce(search, 300)()` creates a new timer each time, so nothing is ever cancelled. Create the debounced function once, outside the handler.
:::

:::mistake[Passing a function with optional parameters to map]
`["1", "2", "3"].map(parseInt)` gives `[1, NaN, NaN]`, because `map` also passes the index, which `parseInt` takes as the number base. Write `map((text) => Number(text))`.
:::

## Practice {#practice}

::exercise{slug="hof-pipe"}

::exercise{slug="hof-predict-factory"}

::exercise{slug="hof-fix-once"}

::exercise{slug="hof-complete-partial"}

::exercise{slug="hof-recognise"}

::exercise{slug="hof-debounce"}

## Check your knowledge {#check}

::knowledge-check
