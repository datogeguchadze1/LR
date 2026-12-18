---
title: Variables and Values
summary: A variable is a name for a value. This lesson covers declaring variables with const and let, the primitive types of values, where a variable is visible, and why modern code avoids var.
objectives:
  - Declare variables with const and let, and choose correctly between them
  - Name the primitive types and check a value with typeof
  - Predict where a variable is visible and what happens when it is used too early
  - Explain the difference between reassigning a variable and changing an object
---

## Why variables matter {#why}

Programs work with data: the price of a product, the name of a user, the number of unread messages. A variable gives a piece of data a name, so that you can use it again, combine it with other data and read the code later without guessing what `0.18` means.

:::beginner
Think of a variable as a label attached to a value. You write the label once, and from then on you use the label instead of the value.

```js title="price.js" runnable
const price = 20;
const quantity = 3;
const total = price * quantity;

console.log(total); // 60
```

Read `const price = 20;` as "from now on, `price` means 20". The `=` sign does not ask a question. It **assigns** the value on the right to the name on the left.

There are two keywords to remember:

- `const` creates a variable that always keeps the value it was given first.
- `let` creates a variable that can be given a new value later.

```js runnable
let score = 0;
score = score + 10;
score = score + 5;

console.log(score); // 15
```

The line `score = score + 10` first calculates the right side with the old value, then stores the result under the same name. There is no `let` the second time, because the variable already exists.

Start with `const`. Change it to `let` only when you really need to assign a new value. A reader who sees `const` knows immediately that the name will not be assigned again.
:::

:::deep

## Bindings {#bindings}

The specification calls the link between a name and a value a **binding**. `const` creates an immutable binding: assigning to it a second time throws a `TypeError`. It says nothing about the value itself. If the value is an object, its contents can still change.

```js runnable
const user = { name: "Nino" };
user.name = "Giorgi"; // allowed: the object changes
console.log(user.name); // Giorgi

try {
  user = { name: "Ana" }; // not allowed: the binding would change
} catch (error) {
  console.log(error.name); // TypeError
}
```

When the contents must not change either, `Object.freeze(user)` prevents adding, removing or changing the object's own properties. The freeze is shallow: objects nested inside are not frozen.

## The temporal dead zone {#tdz}

`let` and `const` bindings are created when execution enters their block, but they stay uninitialised until the declaration runs. Reading them before that point throws a `ReferenceError`. This period is called the **temporal dead zone**.

```js runnable
try {
  console.log(city);
  let city = "Tbilisi";
} catch (error) {
  console.log(error.name); // ReferenceError
}
```

The error is useful: it turns a wrong order of statements into a visible failure instead of a silent `undefined`.

## What var does differently {#var}

`var` has three behaviours that cause bugs, and they are the reason `let` and `const` were added in ES2015:

- It is scoped to the enclosing function and ignores blocks such as `if` and `for`.
- It is initialised with `undefined` at the start of that function, so reading it too early gives `undefined` instead of an error.
- It can be declared twice with the same name without any warning.

```js runnable
console.log(message); // undefined
var message = "first";

if (true) {
  var message = "second"; // the same variable, not a new one
}

console.log(message); // second
```

You will meet `var` in older code, so you need to be able to read it. Do not write it in new code.
:::

## Kinds of values {#types}

Every value has a type. JavaScript has seven **primitive** types, and everything else is an object, including arrays and functions.

| Type        | Example             | Used for                                                    |
| ----------- | ------------------- | ----------------------------------------------------------- |
| `string`    | `"Hello"`           | Text                                                        |
| `number`    | `42`, `3.14`        | Whole and decimal numbers                                   |
| `boolean`   | `true`, `false`     | Yes or no decisions                                         |
| `undefined` | `undefined`         | A variable that has not been given a value                  |
| `null`      | `null`              | "No value", written deliberately                            |
| `bigint`    | `9007199254740993n` | Whole numbers too large for `number` to represent precisely |
| `symbol`    | `Symbol("id")`      | Unique property keys                                        |

The `typeof` operator returns the type as a string:

```js runnable
console.log(typeof "Hello"); // string
console.log(typeof 42); // number
console.log(typeof true); // boolean

let nothingYet;
console.log(nothingYet); // undefined
console.log(typeof nothingYet); // undefined
```

In JavaScript the type belongs to the value, not to the variable. A `let` variable can hold a number now and a string later. It is allowed, but it makes code harder to follow, so keep one variable for one kind of value.

:::warning[typeof null is "object"]
`typeof null` returns `"object"`. It is a mistake from the first version of the language that was never corrected, because fixing it would break existing websites. To check for `null`, write `value === null`.
:::

## Where a variable is visible {#scope}

A pair of braces `{ }` forms a **block**. A variable declared with `let` or `const` exists only inside the block where it was declared, and in blocks nested inside it. This area is the variable's **scope**.

```js runnable
const temperature = 31;

if (temperature > 30) {
  const advice = "Drink water";
  console.log(advice); // Drink water
}

console.log(typeof advice); // undefined: advice does not exist here
```

An inner block can declare a variable with a name that is already used outside. The inner one is a separate variable that hides the outer one until the block ends. This is called **shadowing**. It is legal, but two different names are usually clearer.

## Good names {#names}

Names may contain letters, digits, `_` and `$`, cannot start with a digit, and are case-sensitive: `total` and `Total` are different variables. By convention JavaScript uses `camelCase`.

| Instead of    | Write                   | Why                                               |
| ------------- | ----------------------- | ------------------------------------------------- |
| `x`           | `unreadCount`           | Says what the value means                         |
| `data`        | `orders`                | Says what is inside                               |
| `flag`        | `isLoggedIn`            | Reads as a yes or no question                     |
| `0.18` inline | `const VAT_RATE = 0.18` | Explains a fixed number and keeps it in one place |

## Real-world use {#uses}

```js title="checkout.js" runnable
const VAT_RATE = 0.18;
const prices = [12, 30, 8];

let subtotal = 0;
for (const price of prices) {
  subtotal = subtotal + price;
}

const total = subtotal + subtotal * VAT_RATE;
console.log(total); // 59
```

Only `subtotal` uses `let`, because it is the only variable that is assigned again. Each pass of the loop gets its own new `price`, which is why `const` works there.

## Common mistakes {#mistakes}

:::mistake[Declaring again instead of assigning]
Writing `let score = 5` inside a block creates a new variable and leaves the outer `score` unchanged. To change the existing variable, leave out the keyword: `score = 5`.
:::

:::mistake[Forgetting the keyword completely]
In old, non-strict scripts `total = 5` without a declaration silently creates a global variable. In modules and strict mode it throws a `ReferenceError`. Always declare first.
:::

:::mistake[Believing that const freezes the value]
`const` protects the name, not the contents. `const list = []; list.push(1)` is valid, and `list` now contains one element.
:::

:::mistake[Putting quotes around numbers]
`"5"` is text and `5` is a number. `"5" + 1` gives `"51"`, because `+` joins text when one side is a string.
:::

## Practice {#practice}

::exercise{slug="variables-order-summary"}

::exercise{slug="variables-block-output"}

::exercise{slug="variables-fix-total"}

::exercise{slug="variables-choose-keyword"}

::exercise{slug="variables-const-object"}

## Check your knowledge {#check}

::knowledge-check
