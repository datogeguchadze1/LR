---
title: Unit Testing
summary: A test is a small program that checks another one, again and again, without getting tired. This lesson shows how to write tests with Vitest, which cases are worth checking, and how to recognise a good test.
objectives:
  - Write and run tests with describe, test and expect
  - Structure a test in the steps arrange, act, assert
  - Find cases at the edges systematically
  - Distinguish good tests from fragile ones
---

## Why tests {#why}

You change a line, and everything still works. Really everything? Without tests you would have to click through the whole application by hand after each change. Nobody does that, and so the mistake is found by a user. With tests you find out within seconds. Their greatest value, however, lies elsewhere: they give you the courage to improve code. Whoever has no tests avoids touching anything old.

:::beginner
Imagine a checklist that a pilot goes through before every flight. They know the aircraft by heart, and nevertheless they check each point, because memory deceives.

A **test** is an entry in such a list: "With 100 and 18 % tax the result must be 118." The computer does the checking.

```js title="price.test.js"
import { expect, test } from "vitest";
import { withTax } from "./price.js";

test("adds 18 percent tax", () => {
  expect(withTax(100)).toBe(118);
});
```

Read it like a sentence: "I expect that `withTax(100)` is 118."

You have known this form for a long time, by the way. Every exercise on this platform is checked in exactly this way.

```bash
npm install -D vitest
npx vitest        # runs the tests again every time you save
```
:::

:::deep

## What a "unit" is {#unit}

There are two views. Some isolate every function strictly and replace everything around it. Others test a small piece of behaviour together with its real helpers. The second way usually leads to tests that survive rebuilding. Replace only what is slow, unpredictable or far away, such as the network, the time and databases.

## Properties instead of examples {#property-based}

Instead of individual examples you can describe properties that must always hold: "Sorting does not change the length", "Encoding and then decoding gives the original". A library such as `fast-check` generates hundreds of random inputs for this, and simplifies a failing one until only the core remains.

## Do the tests notice mistakes at all? {#mutation}

A test that can never fail is worthless. Check it: change the tested code deliberately, for example `<` into `<=`. If everything stays green, a case is missing. Tools such as Stryker do this automatically and call it **mutation testing**.

## Snapshots {#snapshots}

`toMatchSnapshot()` saves a result and compares it next time. That is convenient for large outputs, but tempts one to accept every change unread with `-u`. Use it sparingly and for small, readable results.
:::

## How a test is built {#structure}

Three steps, often separated by empty lines:

```js title="cart.test.js"
import { describe, expect, test } from "vitest";
import { createCart } from "./cart.js";

describe("cart", () => {
  test("adds up several products", () => {
    const cart = createCart(); // arrange: prepare everything

    cart.add({ price: 4 }, 2); // act: do the one thing that matters
    cart.add({ price: 6 }, 1);

    expect(cart.total()).toBe(14); // assert: check the result
  });

  test("is empty at the beginning", () => {
    expect(createCart().total()).toBe(0);
  });
});
```

`describe` groups tests that belong together. The name describes the **behaviour**, not the function. If the test fails, the message reads: "cart › adds up several products", and you know immediately what is broken.

## What you can expect {#matchers}

| Expectation                               | Checks                                               |
| ----------------------------------------- | ---------------------------------------------------- |
| `toBe(5)`                                 | Exactly the same value, like `Object.is`             |
| `toEqual({ a: 1 })`                       | The same content, for objects and arrays             |
| `toBeCloseTo(0.3)`                        | Decimal numbers with small rounding errors           |
| `toContain("tea")`                        | An element or a part of a text is included           |
| `toThrow("empty")`                        | The function throws this error                       |
| `resolves` / `rejects`                    | The result of a promise                              |

Two of them are often a stumbling block:

```js title="equality.js" runnable
const a = { name: "Tea" };
const b = { name: "Tea" };

console.log(Object.is(a, b)); // false
console.log(JSON.stringify(a) === JSON.stringify(b)); // true
console.log(0.1 + 0.2 === 0.3); // false
```

That is why objects need `toEqual` and decimal numbers `toBeCloseTo`.

For errors pass a **function**, otherwise the error occurs before `expect` is even called:

```js
expect(() => parseAge("abc")).toThrow("not a number");
await expect(loadUser(99)).rejects.toThrow("not found");
```

## Which cases? {#cases}

Nobody can test everything. Look for the places where mistakes like to hide:

| Kind             | Example for "discount from 100 GEL"              |
| ---------------- | ------------------------------------------------ |
| The normal case  | 150                                              |
| The limit        | 99.99, 100, 100.01                               |
| Empty and zero   | 0, an empty list                                 |
| Unusual          | Negative numbers, very large ones                |
| Wrong            | Text, `null`, a missing argument                 |

The limit is the most productive place. Whether `>` or `>=` was meant shows only there.

For several examples of the same kind there is a short form:

```js
test.each([
  [99.99, 0],
  [100, 10],
  [150, 15],
])("for %d the discount is %d", (total, expected) => {
  expect(discount(total)).toBeCloseTo(expected);
});
```

## Testable code {#testable}

Functions that only calculate are easy to test: the same input, the same output. Time, chance and the network make it difficult. Pass them in from outside:

```js title="greeting.js" runnable
// Hard to test: const hour = new Date().getHours();
function greeting(hour) {
  return hour < 12 ? "Good morning" : "Good day";
}

console.log(greeting(11)); // Good morning
console.log(greeting(12)); // Good day
```

If something is hard to test, this is often a sign that a function does too much.

## What makes a good test? {#good-tests}

- It checks **one** behaviour and has a name that says so.
- It is **independent**: the order of the tests does not matter.
- It is **fast**, otherwise nobody runs it.
- It checks **what** comes out and not **how**. If you rebuild the inside and the behaviour stays the same, the test must stay green.
- It was red **once**. Only then do you know that it can fail at all.

## Common mistakes {#mistakes}

:::mistake[Repeating the calculation in the test]
`expect(withTax(100)).toBe(100 * 1.18)` contains the same mistake as the code, if there is one. Write the result as a fixed number.
:::

:::mistake[Forgetting await]
A test with a promise that nobody waits for is always green. Use `async` and `await`.
:::

:::mistake[Shared state between tests]
If one test changes a list and the next uses it, both fail at some point, depending on the order. Create everything anew, for example in `beforeEach`.
:::

:::mistake[Testing only the normal case]
That is the one you have already tried by hand. The mistakes are at the edges.
:::

## Practice {#practice}

::exercise{slug="testing-write-tests"}

::exercise{slug="testing-predict-report"}

::exercise{slug="testing-fix-edges"}

::exercise{slug="testing-complete-test"}

::exercise{slug="testing-good-tests"}

::exercise{slug="testing-mini-runner"}

## Check your knowledge {#check}

::knowledge-check
