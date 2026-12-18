---
title: Destructuring and Spread
summary: Destructuring takes values out of objects and arrays in one step. Spread puts them into new ones. This lesson shows both directions, with default values, renaming and the rest pattern, and where they make code clearer.
objectives:
  - Take values out of objects and arrays with destructuring
  - Rename values, supply defaults and collect the rest
  - Destructure function parameters safely
  - Copy and combine objects and arrays with spread
---

## Why this matters {#why}

Code that works with objects is full of lines such as `const name = user.name;`. They say the same thing twice and hide the interesting part. Destructuring states in one line which values a piece of code needs. You will meet it in almost every modern codebase, and React components without it are hardly imaginable.

:::beginner
**Destructuring** is like unpacking a bag. On the left side you write a pattern that looks like the object, and the values land in variables with the same names:

```js runnable
const user = { name: "Ana", age: 24, city: "Tbilisi" };
const { name, age } = user;

console.log(name); // Ana
console.log(age); // 24
```

This line creates two variables. The object does not change, and you do not have to take everything.

For arrays you use square brackets. Here the position counts, not the name:

```js runnable
const colors = ["red", "green", "blue"];
const [first, second] = colors;

console.log(first); // red
console.log(second); // green
```

**Spread** works in the other direction. Three dots pour the contents of an array or object into a new one:

```js runnable
const fruit = ["apple", "pear"];
const basket = [...fruit, "plum"];

console.log(basket.join(", ")); // apple, pear, plum
console.log(fruit.length); // 2
```
:::

:::deep

## Objects and arrays follow different rules {#protocols}

An array pattern works with every **iterable**: strings, `Map`, `Set`, generators. It takes only as many elements as it needs. An object pattern reads properties, including inherited ones, and works with any value except `null` and `undefined`.

```js runnable
const [a, b] = "Go";
console.log(a, b); // G o

const { length } = "Tbilisi";
console.log(length); // 7

try {
  const { x } = null;
} catch (error) {
  console.log(error.name); // TypeError
}
```

The same distinction applies to spread. `[...value]` requires an iterable and throws for an ordinary object. `{ ...value }` copies the object's own enumerable properties and simply ignores `null` and `undefined`.

## Defaults are evaluated only when needed {#lazy-defaults}

A default value is an expression. It is evaluated only when the value is `undefined`, and it can use variables from further left in the pattern:

```js runnable
function expensive() {
  console.log("calculating"); // calculating
  return 10;
}

const { width = expensive() } = { width: 5 };
const { height = expensive() } = {};

console.log(width, height); // 5 10
```

`calculating` appears once, although there are two defaults.

## Assigning to existing variables {#assignment}

Destructuring also works without a declaration. An object pattern must then be in parentheses, because a statement that begins with a brace is read as a block:

```js runnable
let x = 1;
let y = 2;
[x, y] = [y, x];
console.log(x, y); // 2 1

let total;
({ total } = { total: 99 });
console.log(total); // 99
```
:::

## Renaming and default values {#rename-default}

```js runnable
const settings = { theme: "dark", size: null };

const { theme: color, language = "en", size = 14 } = settings;

console.log(color); // dark
console.log(language); // en
console.log(size); // null
```

- `theme: color` reads the property `theme` and calls the variable `color`. Read the colon as "into".
- `language = "en"` supplies a value if the property is `undefined` or missing.
- `null` counts as a value, so the default for `size` is not used.

Both can be combined: `{ theme: color = "light" }`.

## Nested patterns {#nested}

```js runnable
const order = { id: 7, customer: { name: "Luka", address: { city: "Batumi" } } };

const {
  id,
  customer: {
    name,
    address: { city },
  },
} = order;

console.log(id, name, city); // 7 Luka Batumi
```

`customer` and `address` are only steps on the way, so no variables with these names are created. More than two levels quickly become hard to read. In that case use two lines, or `order.customer.address.city`.

## Collecting the rest {#rest}

The same three dots on the left side of an assignment collect everything that is left over:

```js runnable
const [winner, ...others] = ["Ana", "Luka", "Nino"];
console.log(winner); // Ana
console.log(others.length); // 2

const { password, ...safe } = { name: "Ana", password: "secret", age: 24 };
console.log(Object.keys(safe).join(", ")); // name, age
```

The rest element must come last. The position tells you what the dots mean: in a pattern they **collect**, in an expression they **spread**.

## In function parameters {#parameters}

Functions with several options are easier to use with one object. The caller sees the names, and the order does not matter:

```js title="button.js" runnable
function createButton({ text, color = "blue", disabled = false } = {}) {
  return `${text ?? "Button"} (${color}${disabled ? ", disabled" : ""})`;
}

console.log(createButton({ text: "Save" })); // Save (blue)
console.log(createButton({ text: "Delete", color: "red", disabled: true })); // Delete (red, disabled)
console.log(createButton()); // Button (blue)
```

The `= {}` at the end is important. Without it, the call without an argument would try to destructure `undefined` and throw a `TypeError`.

## Copying and combining {#combining}

```js runnable
const defaults = { theme: "light", size: 14 };
const chosen = { theme: "dark" };

const settings = { ...defaults, ...chosen };
console.log(settings.theme, settings.size); // dark 14

const numbers = [3, 9, 4];
console.log(Math.max(...numbers)); // 9
```

With equal names the later one wins. In a function call, spread turns an array into individual arguments. The copies are shallow, so nested objects are still shared.

## Real-world use {#uses}

```js title="response.js" runnable
const response = {
  status: 200,
  data: { items: [{ id: 1, title: "Tea" }, { id: 2, title: "Mug" }], total: 2 },
};

const {
  status,
  data: { items = [], total = 0 },
} = response;

const lines = items.map(({ id, title }) => `${id}. ${title}`);

console.log(status, total); // 200 2
console.log(lines.join(" ")); // 1. Tea 2. Mug
```

The pattern documents which parts of the response are used. In the callback of `map`, destructuring removes the need for a variable `item`.

## Common mistakes {#mistakes}

:::mistake[Reading the colon as a type or a value]
`const { name: title } = book` creates the variable `title`, not `name`. Using `name` afterwards gives a `ReferenceError`.
:::

:::mistake[Destructuring something that may be missing]
`const { city } = user.address` fails if there is no address. Write `const { city } = user.address ?? {}`.
:::

:::mistake[Expecting a default for null]
Defaults only replace `undefined`. If a server sends `null`, use `??` after destructuring.
:::

:::mistake[Writing spread in the wrong order]
`{ ...chosen, ...defaults }` lets the defaults overwrite the user's choice. The more important object comes last.
:::

## Practice {#practice}

::exercise{slug="destructuring-format-user"}

::exercise{slug="destructuring-predict-values"}

::exercise{slug="destructuring-fix-options"}

::exercise{slug="destructuring-complete-rest"}

::exercise{slug="destructuring-collect-or-spread"}

::exercise{slug="destructuring-merge"}

## Check your knowledge {#check}

::knowledge-check
