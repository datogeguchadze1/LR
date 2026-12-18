---
title: Type Coercion and Equality
summary: JavaScript often converts a value from one type to another without being asked. This lesson explains when that happens, which rules it follows, and how to write code whose conversions are visible and intended.
objectives:
  - Tell explicit conversion apart from implicit coercion
  - Predict the result of mixed-type expressions with +, -, comparisons and conditions
  - Explain the rules behind == and choose between ===, == null and Object.is
  - Check the type of a value reliably, including null and arrays
---

## Why coercion matters {#why}

Data arrives in the wrong type all the time: form fields contain text, query parameters contain text, and a JSON file contains `"5"` where you expected `5`. JavaScript rarely complains. It converts the value and continues, sometimes with a result nobody intended. Once you know the rules, the strange results become predictable, and most of them become avoidable.

:::beginner
**Conversion** means turning a value of one type into another. You can ask for it yourself:

```js runnable
console.log(Number("5") + 1); // 6
console.log(String(5) + 1); // 51
console.log(Boolean("")); // false
```

This is **explicit** conversion. Everyone who reads the code sees what happens.

JavaScript also converts on its own when the types do not fit an operator. That is **implicit** conversion, or **coercion**:

```js runnable
console.log("5" - 1); // 4
console.log("5" + 1); // 51
console.log("5" * "2"); // 10
```

Minus and multiplication only work with numbers, so the text becomes a number. Plus has two jobs, adding and joining. As soon as one side is text, it joins.

A simple habit avoids most surprises: convert values once, explicitly, at the point where they enter your program. After that, work only with the right types and compare with `===`.
:::

:::deep

## From object to primitive {#to-primitive}

Operators work on primitives. When one operand is an object, the engine first runs the abstract operation **ToPrimitive**. It looks for a method `[Symbol.toPrimitive]`, and otherwise tries `valueOf` and `toString`. For ordinary objects `valueOf` returns the object itself, so `toString` decides.

```js runnable
console.log([1, 2] + [3]); // 1,23
console.log(String({})); // [object Object]
console.log([] + 1); // 1
console.log([5] * 2); // 10
```

An array turns into its elements joined with commas. An empty array therefore becomes `""`, and `[5]` becomes `"5"`, which `*` then converts to a number.

You can define the conversion for your own objects. The method receives a hint: `"number"`, `"string"` or `"default"`.

```js runnable
const price = {
  amount: 20,
  currency: "GEL",
  [Symbol.toPrimitive](hint) {
    return hint === "string" ? `${this.amount} ${this.currency}` : this.amount;
  },
};

console.log(`${price}`); // 20 GEL
console.log(price * 2); // 40
```

Dates use the same mechanism, which is why subtracting two `Date` objects gives milliseconds.

## The steps of == {#loose-equality}

With `==` the specification follows a fixed list. Simplified:

1. Same type: compare like `===`.
2. `null` and `undefined` are equal to each other and to nothing else.
3. Number and string: convert the string to a number.
4. A boolean on either side: convert it to a number, then start again.
5. Object and primitive: convert the object with ToPrimitive, then start again.

```js runnable
console.log(null == 0); // false
console.log("" == 0); // true
console.log([] == false); // true
console.log("1" == true); // true
console.log("true" == true); // false
```

Follow the last line: `true` becomes `1`, then `"true"` becomes `NaN`, and `NaN` is equal to nothing.

## BigInt and Symbol refuse {#refuse}

Not everything is converted silently. Mixing `bigint` and `number` in arithmetic throws a `TypeError`, because precision could be lost. Converting a symbol to a number or joining it to text with `+` throws as well.

```js runnable
try {
  console.log(1n + 1);
} catch (error) {
  console.log(error.name); // TypeError
}

console.log(1n + BigInt(1) === 2n); // true
console.log(2n > 1); // true
```
:::

## What values become {#table}

| Value       | `Number(value)` | `String(value)` | `Boolean(value)` |
| ----------- | --------------- | --------------- | ---------------- |
| `""`        | `0`             | `""`            | `false`          |
| `" "`       | `0`             | `" "`           | `true`           |
| `"12"`      | `12`            | `"12"`          | `true`           |
| `"12px"`    | `NaN`           | `"12px"`        | `true`           |
| `true`      | `1`             | `"true"`        | `true`           |
| `null`      | `0`             | `"null"`        | `false`          |
| `undefined` | `NaN`           | `"undefined"`   | `false`          |
| `[]`        | `0`             | `""`            | `true`           |
| `{}`        | `NaN`           | `"[object Object]"` | `true`       |

Two rows cause the most trouble. `null` becomes `0`, but `undefined` becomes `NaN`. And text made only of spaces becomes `0`, although it is truthy.

## Where coercion happens {#where}

```js runnable
console.log(1 + 2 + "3"); // 33
console.log("1" + 2 + 3); // 123
console.log("10" < "9"); // true
console.log("10" < 9); // false
console.log(+"7" + 1); // 8
```

- `+` works from left to right. In the first line `1 + 2` is calculated before the text appears.
- `<` and `>` compare two strings character by character, and convert to numbers in all other cases.
- A single `+` in front of a value converts it to a number. `Number(value)` does the same and is easier to notice.

Conditions convert to a boolean. The operators `&&`, `||` and `!` use the same list of falsy values.

## Which comparison to use {#which}

| Comparison        | Use it for                                      |
| ----------------- | ----------------------------------------------- |
| `a === b`         | Almost everything                               |
| `a == null`       | Asking whether `a` is `null` or `undefined`     |
| `Number.isNaN(a)` | Asking whether a calculation failed             |
| `Object.is(a, b)` | The rare cases where `NaN` or `-0` matter       |

```js runnable
console.log(NaN === NaN); // false
console.log(Object.is(NaN, NaN)); // true
console.log(0 === -0); // true
console.log(Object.is(0, -0)); // false
```

## Checking a type {#checking}

`typeof` is reliable for primitives other than `null`, and for functions. For everything else it answers `"object"`:

```js runnable
console.log(typeof null); // object
console.log(typeof [1, 2]); // object
console.log(Array.isArray([1, 2])); // true
console.log(typeof NaN); // number
console.log(typeof missingVariable); // undefined
```

Use `value === null` for `null` and `Array.isArray(value)` for arrays. The last line shows that `typeof` is safe even for a name that was never declared.

## Real-world use {#uses}

Parameters in a web address are always text. Convert them in one place, with a decision for every bad input:

```js title="query.js" runnable
function readPage(query) {
  const text = new URLSearchParams(query).get("page");
  const page = Number(text);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

console.log(readPage("page=3") + 1); // 4
console.log(readPage("page=abc")); // 1
console.log(readPage("")); // 1
```

`get` returns `null` when the parameter is missing, and `Number(null)` is `0`, which the check for `page >= 1` rejects.

## Common mistakes {#mistakes}

:::mistake[Adding a form value to a number]
`input.value + 1` joins, because `value` is always a string. Convert first: `Number(input.value) + 1`.
:::

:::mistake[Testing a number with if (count)]
The condition is false for `0`, even though `0` may be a valid count. Say what you mean: `count !== undefined` or `count > 0`.
:::

:::mistake[Comparing with true]
`if (value == true)` is false for most truthy values, because `true` becomes `1` first. Write `if (value)`, or `value === true` if only the boolean counts.
:::

:::mistake[Creating wrapper objects]
`new Boolean(false)` is an object and therefore truthy. Call `Boolean(value)`, `Number(value)` and `String(value)` without `new`.
:::

## Practice {#practice}

::exercise{slug="coercion-type-name"}

::exercise{slug="coercion-predict-mixed"}

::exercise{slug="coercion-fix-zero"}

::exercise{slug="coercion-complete-checks"}

::exercise{slug="coercion-loose-equality"}

::exercise{slug="coercion-parse-quantity"}

## Check your knowledge {#check}

::knowledge-check
