---
title: Strings and Numbers
summary: Text and numbers are the two kinds of data you will handle most. This lesson covers building and searching strings, converting text to numbers, rounding, and the surprises of decimal arithmetic.
objectives:
  - Build text with template literals and read parts of a string
  - Clean, search and change text with the common string methods
  - Convert between text and numbers and detect a failed conversion
  - Round numbers and handle money without decimal errors
---

## Why this matters {#why}

Everything a user types arrives as text, even when it looks like a number. A price in a form, an age, a phone number: your program receives strings, has to clean them, convert some of them and show the result again as text. Most small bugs in beginner programs happen at exactly these borders.

:::beginner
A **string** is text between quotes. A **number** has no quotes. The quotes decide which one you have:

```js runnable
console.log(5 + 2); // 7
console.log("5" + "2"); // 52
```

With numbers, `+` adds. With strings, `+` joins the texts.

To put values into a sentence, use a **template literal**. It is written between backticks, and each `${ }` is replaced by the value inside it:

```js title="greeting.js" runnable
const name = "Nino";
const messages = 3;

console.log(`Hello ${name}, you have ${messages} messages`); // Hello Nino, you have 3 messages
```

Strings come with ready-made tools called **methods**. You write a dot and the name of the method after the string:

```js runnable
const input = "  Tbilisi ";

console.log(input.trim()); // Tbilisi
console.log(input.trim().toUpperCase()); // TBILISI
console.log(input.trim().length); // 7
```

`trim()` removes the spaces at both ends, which users often type by accident. `length` is the number of characters. It is not a method, so it has no parentheses.
:::

:::deep

## Strings are immutable {#immutable}

A string value can never change. Every method returns a new string and leaves the original as it was. Assigning to a position, as in `text[0] = "X"`, has no effect in old scripts and throws a `TypeError` in strict mode.

```js runnable
const city = "batumi";
city.toUpperCase();
console.log(city); // batumi

const upper = city.toUpperCase();
console.log(upper); // BATUMI
```

## Length counts code units {#code-units}

JavaScript strings are sequences of 16-bit **code units** (UTF-16). Latin and Georgian letters take one unit each. Characters outside the basic range, such as most pictographs, take two, so `length` can be larger than the number of characters you see.

```js runnable
console.log("გამარჯობა".length); // 9
console.log("\u{1F600}".length); // 2
console.log([..."\u{1F600}"].length); // 1
```

Spreading a string into an array goes through whole code points instead of code units.

## How numbers are stored {#floating-point}

Every `number` is a 64-bit floating-point value (IEEE 754). Whole numbers are exact up to `Number.MAX_SAFE_INTEGER`, which is 9007199254740991. Most decimal fractions have no exact binary form, just as 1/3 has no exact decimal form, so they are stored as the nearest possible value.

```js runnable
console.log(0.1 + 0.2); // 0.30000000000000004
console.log(0.1 + 0.2 === 0.3); // false
console.log(Math.abs(0.1 + 0.2 - 0.3) < Number.EPSILON); // true
```

`Number.EPSILON` works as a tolerance for values around 1. For larger values choose a tolerance that fits the data. For money, avoid the question by calculating in whole cents.
:::

## Reading parts of a string {#parts}

Positions start at 0. `at()` reads one character and accepts negative positions, which count from the end. `slice(start, end)` copies a part and does not include the position `end`.

```js runnable
const code = "GE-2026-TB";

console.log(code[0]); // G
console.log(code.at(-1)); // B
console.log(code.slice(0, 2)); // GE
console.log(code.slice(3, 7)); // 2026
console.log(code.slice(-2)); // TB
```

## The methods you need most {#methods}

| Method                  | What it does                                  | Example                          | Result        |
| ----------------------- | --------------------------------------------- | -------------------------------- | ------------- |
| `trim()`                | Removes spaces at both ends                   | `" a ".trim()`                   | `"a"`         |
| `toLowerCase()`         | Changes to lower case                         | `"Ana".toLowerCase()`            | `"ana"`       |
| `includes(text)`        | Is the text inside?                           | `"coffee".includes("fee")`       | `true`        |
| `startsWith(text)`      | Does it begin with the text?                  | `"img.png".startsWith("img")`    | `true`        |
| `indexOf(text)`         | Position of the text, or `-1`                 | `"a-b".indexOf("-")`             | `1`           |
| `replaceAll(old, new)`  | Replaces every occurrence                     | `"1 2 3".replaceAll(" ", "")`    | `"123"`       |
| `split(separator)`      | Cuts the text into a list                     | `"a,b".split(",")`               | `["a", "b"]`  |
| `padStart(length, fill)` | Adds characters in front until long enough   | `"7".padStart(2, "0")`           | `"07"`        |

`replace` with a text changes only the first occurrence. Use `replaceAll` when you want all of them.

Comparing is case-sensitive: `"Ana" === "ana"` is `false`. Convert both sides with `toLowerCase()` when the case should not matter.

## From text to number {#converting}

`Number(text)` converts the whole text. If that is not possible, the result is `NaN`, which means "not a number".

```js runnable
console.log(Number("42") + 1); // 43
console.log(Number("3.5")); // 3.5
console.log(Number("12px")); // NaN
console.log(Number.parseInt("12px", 10)); // 12
console.log(Number("")); // 0
```

`Number.parseInt` reads digits from the start and ignores the rest. Notice the last line: an empty text becomes `0`, not `NaN`. Check for an empty field before converting.

`NaN` is not equal to anything, not even to itself. Use `Number.isNaN(value)`:

```js runnable
const age = Number("twelve");

if (Number.isNaN(age)) {
  console.log("Please enter a number"); // Please enter a number
}
```

## Rounding {#rounding}

```js runnable
console.log(Math.round(4.6)); // 5
console.log(Math.floor(4.6)); // 4
console.log(Math.ceil(4.1)); // 5
console.log(Math.max(3, 9, 5)); // 9
console.log((4.5).toFixed(2)); // 4.50
```

`toFixed` returns a **string**, because it is meant for display. Round for the screen at the very end, after all calculations.

## Real-world use {#uses}

```js title="receipt.js" runnable
const fields = { item: "  green tea ", price: "19.99", quantity: "3" };

const item = fields.item.trim();
const label = item[0].toUpperCase() + item.slice(1);

const cents = Math.round(Number(fields.price) * 100);
const totalCents = cents * Number(fields.quantity);

console.log(`${label}: ${(totalCents / 100).toFixed(2)}`); // Green tea: 59.97
```

The text is cleaned, the price becomes a whole number of cents, the calculation uses whole numbers only, and the result turns into text on the last line.

## Common mistakes {#mistakes}

:::mistake[Adding numbers that are still text]
`"10" + "20"` is `"1020"`. Other operators convert automatically, so `"10" * "2"` is `20`, which hides the problem until the first `+`. Convert the input once, right where it arrives.
:::

:::mistake[Ignoring the returned string]
`name.trim();` on its own line does nothing useful, because the new string is thrown away. Write `const clean = name.trim();`.
:::

:::mistake[Calculating with the result of toFixed]
`(1.5).toFixed(2) + 1` gives `"1.501"`. `toFixed` returns text, so `+` joins. Keep the number and format it only for display.
:::

:::mistake[Comparing decimals with ===]
`0.1 + 0.2 === 0.3` is `false`. Compare whole cents, or check that the difference is very small.
:::

## Practice {#practice}

::exercise{slug="strings-clean-name"}

::exercise{slug="strings-predict-types"}

::exercise{slug="strings-fix-sum"}

::exercise{slug="strings-complete-trim"}

::exercise{slug="strings-money"}

::exercise{slug="strings-mask-card"}

## Check your knowledge {#check}

::knowledge-check
