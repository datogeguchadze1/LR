---
title: Function Basics
summary: A function is a named piece of code that you can run whenever you need it. This lesson covers parameters, return values, arrow functions and the habits that make functions easy to understand and reuse.
objectives:
  - Define and call functions with parameters and default values
  - Explain the difference between returning a value and printing it
  - Write the same function as a declaration and as an arrow function
  - Pass a function to another function
---

## Why functions matter {#why}

Without functions you would copy the same lines to every place that needs them. When a rule changes, every copy has to change too, and one is always forgotten. A function keeps the rule in one place and gives it a name. The rest of the program only says what it wants, not how it is done.

:::beginner
Think of a function as a small machine. You put something in, the machine does its work, and something comes out.

```js title="area.js" runnable
function area(width, height) {
  return width * height;
}

console.log(area(4, 3)); // 12
console.log(area(10, 2)); // 20
```

There are two separate moments:

- **Defining** the function: the lines starting with `function` describe the machine. Nothing is calculated yet.
- **Calling** the function: `area(4, 3)` starts the machine with real values.

`width` and `height` are **parameters**, which are names for the values the function will receive. The values you pass, `4` and `3`, are called **arguments**.

`return` hands the result back to the place where the function was called. You can store it, print it or use it in another calculation:

```js runnable
function double(n) {
  return n * 2;
}

const result = double(5) + 1;
console.log(result); // 11
console.log(double(double(3))); // 12
```
:::

:::deep

## Declarations are hoisted {#hoisting}

A function declaration is available in its whole scope, even above the line where it is written, because it is created before the code of that scope runs. An arrow function stored in a `const` follows the rules of `const`: using it before its line throws a `ReferenceError`.

```js runnable
console.log(square(4)); // 16

function square(n) {
  return n * n;
}

try {
  cube(2);
} catch (error) {
  console.log(error.name); // ReferenceError
}

const cube = (n) => n ** 3;
```

## How arguments are passed {#arguments}

A parameter is a new variable that receives a copy of the argument. For objects and arrays, the copied value is the reference. Assigning to the parameter never affects the caller, but changing the object it refers to does.

```js runnable
function change(number, list) {
  number = 100;
  list.push("new");
}

const count = 1;
const items = [];
change(count, items);

console.log(count); // 1
console.log(items.length); // 1
```

## Missing and extra arguments {#arity}

JavaScript does not check the number of arguments. Missing ones are `undefined`, and extra ones are ignored. A **rest parameter** collects any number of arguments in a real array:

```js runnable
function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}

console.log(sum(1, 2, 3, 4)); // 10
console.log(sum()); // 0
```

A default value is used when the argument is `undefined`, but not when it is `null` or `0`. The default expression is evaluated again on every call, so `function add(item, list = [])` gets a new array each time.
:::

## Returning is not printing {#return}

`console.log` shows a value to the person looking at the console. `return` gives a value to the program. A function without `return` gives back `undefined`.

```js runnable
function printTotal(a, b) {
  console.log(a + b); // 5
}

const total = printTotal(2, 3);
console.log(total); // undefined
```

`return` also ends the function immediately. That is useful for dealing with special cases first, so that the main part stays free of nested conditions:

```js runnable
function describe(name) {
  if (!name) {
    return "Hello, guest";
  }
  return `Hello, ${name}`;
}

console.log(describe("")); // Hello, guest
console.log(describe("Nino")); // Hello, Nino
```

## Default values {#defaults}

A parameter can have a value that is used when the caller leaves it out:

```js runnable
function price(amount, currency = "GEL") {
  return `${amount} ${currency}`;
}

console.log(price(20)); // 20 GEL
console.log(price(20, "EUR")); // 20 EUR
```

Put parameters with default values at the end, so that they can be left out.

## Arrow functions {#arrows}

An **arrow function** is a shorter way to write a function. These three do the same:

```js runnable
function addOne(n) {
  return n + 1;
}

const addTwo = (n) => {
  return n + 2;
};

const addThree = (n) => n + 3;

console.log(addOne(1), addTwo(1), addThree(1)); // 2 3 4
```

When the body is a single expression, you can leave out the braces and `return`. To return an object this way, put it in parentheses: `() => ({ ok: true })`.

Use declarations for the main functions of a file, and arrows for short functions that you pass to other functions. Arrow functions also treat `this` differently, which matters once you write methods.

## Functions are values {#values}

A function can be stored in a variable, put into an array, or passed to another function. A function that is passed to be called later is a **callback**. You have already used this with `map` and `filter`.

```js runnable
function applyToAll(list, action) {
  const results = [];
  for (const item of list) {
    results.push(action(item));
  }
  return results;
}

const upper = applyToAll(["a", "b"], (text) => text.toUpperCase());
console.log(upper.join(" ")); // A B
```

Notice the parentheses. `action` is the function itself, and `action(item)` calls it.

## What makes a good function {#good}

- It does one thing, and its name says what, usually starting with a verb: `calculateTotal`, `isValid`, `sendMessage`.
- Everything it needs arrives through parameters, and its result leaves through `return`.
- It gives the same result for the same arguments and does not change anything outside. Such a function is called **pure**, and it is the easiest kind to test.

```js title="order.js" runnable
const subtotal = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
const delivery = (amount) => (amount >= 50 ? 0 : 5);

function orderTotal(items) {
  const amount = subtotal(items);
  return amount + delivery(amount);
}

const order = [
  { price: 12, quantity: 2 },
  { price: 8, quantity: 1 },
];
console.log(orderTotal(order)); // 37
```

Each rule lives in its own small function. If free delivery starts at a different amount next month, exactly one line changes.

## Common mistakes {#mistakes}

:::mistake[Forgetting to return]
The function calculates the right value and then loses it. If a result is `undefined` without an obvious reason, look for a missing `return` first.
:::

:::mistake[Starting a new line after return]
JavaScript inserts a semicolon after a `return` that stands alone on its line, so the value on the next line is never returned. Begin the value on the same line.
:::

:::mistake[Calling a function instead of passing it]
`button.addEventListener("click", save())` calls `save` immediately and passes its result. Pass the function itself: `save`, without parentheses.
:::

:::mistake[Relying on variables from outside]
A function that reads or changes outer variables behaves differently depending on what happened before. Pass the values as arguments instead.
:::

## Practice {#practice}

::exercise{slug="functions-discount"}

::exercise{slug="functions-predict-return"}

::exercise{slug="functions-fix-return"}

::exercise{slug="functions-complete-arrow"}

::exercise{slug="functions-pass-callback"}

::exercise{slug="functions-count-matching"}

## Check your knowledge {#check}

::knowledge-check
