---
title: Operators and Control Flow
summary: Operators calculate and compare values. Control flow uses the results to decide which code runs and how many times. This lesson covers comparisons, logical operators, if and switch, and the loops you will use every day.
objectives:
  - Calculate and compare values, and explain why === is preferred over ==
  - Combine conditions with &&, || and !, and choose a default value with ??
  - Choose between if, the conditional operator and switch
  - Repeat work with for, for...of and while, and control a loop with break and continue
---

## Why control flow matters {#why}

Without control flow a program runs every line once, from top to bottom, and always does the same thing. Real programs react: a shop gives a discount only above a certain amount, a form shows an error only when a field is empty, and a list draws one row for every item it contains. Each of these is a comparison followed by a decision or a repetition.

:::beginner
A **condition** is a question with the answer yes or no. In JavaScript the answers are the values `true` and `false`. An `if` statement runs its block only when the answer is `true`.

```js title="delivery.js" runnable
const total = 60;

if (total >= 50) {
  console.log("Free delivery"); // Free delivery
} else {
  console.log("Delivery costs 5");
}
```

Change `total` to `30`, run the code again, and the other branch runs. Exactly one of the two blocks is executed.

A **loop** repeats a block. The most common one walks through a list and gives you one item at a time:

```js runnable
const names = ["Nino", "Giorgi", "Ana"];

for (const name of names) {
  console.log(name); // Nino, then Giorgi, then Ana
}
```

Read it as "for each name of the names, do this". The block runs three times, because the list has three items. If the list is empty, the block does not run at all.

Almost every program is built from these two ideas: make a decision, repeat some work.
:::

:::deep

## What a condition really checks {#truthiness}

A condition does not have to be `true` or `false`. JavaScript converts the value to a boolean. These values become `false` and are called **falsy**: `false`, `0`, `-0`, `0n`, `""`, `null`, `undefined` and `NaN`. Every other value you will meet in ordinary code is **truthy**, including `"0"`, `"false"`, `[]` and `{}`.

```js runnable
console.log(Boolean("")); // false
console.log(Boolean("0")); // true
console.log(Boolean([])); // true
```

That is why `if (list)` does not tell you whether an array has items. Use `if (list.length > 0)`.

## Logical operators return a value {#short-circuit}

`&&` and `||` do not convert their result to a boolean. They return one of their operands and stop as soon as the result is known. This is called **short-circuit evaluation**.

- `a && b` returns `a` if `a` is falsy, otherwise `b`.
- `a || b` returns `a` if `a` is truthy, otherwise `b`.
- `a ?? b` returns `b` only if `a` is `null` or `undefined`.

```js runnable
const volume = 0;

console.log(volume || 50); // 50
console.log(volume ?? 50); // 0
```

A volume of `0` is a valid setting, so `||` gives the wrong answer here. Mixing `??` with `&&` or `||` without parentheses is a `SyntaxError`, because the intended order would be unclear.

## Strict and loose equality {#equality}

`===` first compares the types. If they differ, the result is `false`. `==` converts the operands before comparing, following rules that few people remember completely.

```js runnable
console.log(1 === "1"); // false
console.log(1 == "1"); // true
console.log(0 == ""); // true
console.log(null == undefined); // true
console.log(NaN === NaN); // false
```

`NaN` is the only value that is not equal to itself. Check for it with `Number.isNaN(value)`. Objects are compared by identity: `{} === {}` is `false`, because they are two different objects.

The one common exception to "always use `===`" is `value == null`, which is a short way of asking whether `value` is `null` or `undefined`.
:::

## Arithmetic operators {#arithmetic}

| Operator | Meaning            | Example   | Result |
| -------- | ------------------ | --------- | ------ |
| `+`      | Add, or join text  | `7 + 2`   | `9`    |
| `-`      | Subtract           | `7 - 2`   | `5`    |
| `*`      | Multiply           | `7 * 2`   | `14`   |
| `/`      | Divide             | `7 / 2`   | `3.5`  |
| `%`      | Remainder          | `7 % 2`   | `1`    |
| `**`     | Raise to a power   | `7 ** 2`  | `49`   |

The remainder operator is more useful than it looks. `n % 2 === 0` asks whether `n` is even.

Multiplication and division are calculated before addition and subtraction, as in mathematics. Use parentheses whenever the order is not obvious.

There are short forms for changing a variable: `total += 5` means `total = total + 5`, and `count++` adds one to `count`.

```js runnable
let total = 10;
total += 5;
total++;

console.log(total); // 16
console.log(2 + 3 * 4); // 14
console.log((2 + 3) * 4); // 20
```

## Comparing values {#comparing}

| Operator     | Question                           |
| ------------ | ---------------------------------- |
| `===`        | Are they equal, with the same type? |
| `!==`        | Are they different?                |
| `<` and `>`  | Is it smaller, is it greater?      |
| `<=` and `>=` | The same, but equal also counts   |

Use `===` and `!==`. The shorter `==` and `!=` convert types first, and that hides mistakes.

Combine several conditions with **logical operators**: `&&` means "and", `||` means "or", and `!` means "not".

```js runnable
const age = 20;
const hasTicket = true;

console.log(age >= 18 && hasTicket); // true
console.log(age < 7 || age >= 65); // false
console.log(!hasTicket); // false
```

## Making decisions {#decisions}

Chain several conditions with `else if`. JavaScript checks them from top to bottom and runs only the first block whose condition is true, so the order matters.

```js title="weather.js" runnable
const temperature = 18;
let advice;

if (temperature >= 28) {
  advice = "Drink water";
} else if (temperature >= 15) {
  advice = "Take a light jacket";
} else {
  advice = "Wear a coat";
}

console.log(advice); // Take a light jacket
```

When you only choose between two values, the **conditional operator** is shorter: `condition ? valueIfTrue : valueIfFalse`.

```js runnable
const items = 1;
const label = items === 1 ? "item" : "items";

console.log(`${items} ${label}`); // 1 item
```

When you compare one value with many fixed options, `switch` can be easier to read. Each `case` needs a `break`, otherwise execution continues into the next case.

```js runnable
const status = "shipped";
let text;

switch (status) {
  case "new":
    text = "We received your order";
    break;
  case "shipped":
    text = "Your order is on its way";
    break;
  default:
    text = "Unknown status";
}

console.log(text); // Your order is on its way
```

## Repeating work {#loops}

| Loop       | Use it when                                                  |
| ---------- | ------------------------------------------------------------ |
| `for...of` | You need each item of a list                                 |
| `for`      | You need a counter or the position of an item                |
| `while`    | You do not know in advance how many repetitions are required |

A `for` loop has three parts: the start, the condition checked before every pass, and the change made after every pass.

```js runnable
for (let i = 1; i <= 3; i++) {
  console.log(i); // 1, then 2, then 3
}
```

A `while` loop continues as long as its condition is true. Something inside the loop must eventually make the condition false.

```js runnable
let savings = 100;
let months = 0;

while (savings < 200) {
  savings += 30;
  months++;
}

console.log(months); // 4
```

Two statements change the course of a loop: `break` ends it immediately, and `continue` skips the rest of the current pass.

```js runnable
const numbers = [4, 7, -1, 9];
let sum = 0;

for (const number of numbers) {
  if (number < 0) continue; // skip negative numbers
  if (sum > 10) break; // stop when the sum is large enough
  sum += number;
}

console.log(sum); // 11
```

## Real-world use {#uses}

```js title="cart.js" runnable
const cart = [
  { name: "Tea", price: 12, inStock: true },
  { name: "Mug", price: 25, inStock: false },
  { name: "Honey", price: 18, inStock: true },
];

let total = 0;
for (const item of cart) {
  if (item.inStock) {
    total += item.price;
  }
}

const delivery = total >= 50 ? 0 : 5;
console.log(total + delivery); // 35
```

A loop visits every product, a condition skips the ones that are not available, and the conditional operator chooses the delivery price.

## Common mistakes {#mistakes}

:::mistake[Writing = instead of ===]
`if (status = "new")` assigns a value instead of comparing. A non-empty string is truthy, so the block always runs, and `status` is overwritten.
:::

:::mistake[Checking conditions in the wrong order]
If `score >= 50` is tested before `score >= 90`, a score of 95 stops at the first test and never reaches the second. Put the most specific condition first.
:::

:::mistake[Writing a comparison the way you say it]
`if (color === "red" || "blue")` is always true, because `"blue"` is a truthy value of its own. Repeat the comparison: `color === "red" || color === "blue"`.
:::

:::mistake[Going one step too far in a list]
Positions start at 0, so the last item of `list` is at `list.length - 1`. With `i <= list.length` the last pass reads `undefined`. Use `i < list.length`, or `for...of` when you do not need the position.
:::

:::mistake[Creating an infinite loop]
If nothing inside a `while` loop changes its condition, the loop never ends and the page stops responding. Check which line brings the loop closer to its end.
:::

## Practice {#practice}

::exercise{slug="control-flow-ticket-price"}

::exercise{slug="control-flow-loop-output"}

::exercise{slug="control-flow-fix-grade"}

::exercise{slug="control-flow-complete-loop"}

::exercise{slug="control-flow-default-value"}

::exercise{slug="control-flow-sum-even"}

## Check your knowledge {#check}

::knowledge-check
