---
title: TDD and Coverage
summary: What if you write the test before the code? Test-driven development turns the order round and changes the way you design. This lesson shows the rhythm of red, green and refactor, what coverage measures, and why 100 percent does not mean that everything is right.
objectives:
  - Carry out the cycle red, green, refactor
  - Develop a function step by step from tests
  - Read a coverage report and interpret its gaps
  - Judge what coverage says and what it does not
---

## Why begin with the test {#why}

Usually the test comes at the end, when the code already works, the day is over, and one would rather go home. It is then often written so that it fits the existing code, including its mistakes. If it comes first, it forces an uncomfortable but useful question: "What exactly should happen?" You design the function from the point of view of whoever will use it. And at the end you have code that is tested from the first line.

:::beginner
Think of crossing a river on stones. You never jump three stones at a time. You test the next one, put your weight on it, find your balance, and only then look for the next.

**Test-driven development** (TDD) has three steps that repeat:

1. **Red**: write a small test that fails, because the code does not exist yet.
2. **Green**: write just enough code for it to pass. It may be ugly.
3. **Refactor**: tidy up. The tests make sure that nothing breaks.

```text
red  ->  green  ->  refactor
 ^                      |
 +----------------------+
```

A round often takes only a few minutes. The small steps have one great advantage: if something goes wrong, the mistake is in the last three lines.
:::

:::deep

## Design as a side effect {#design}

If a test is hard to write because you have to prepare ten things first, the code is too strongly interwoven. With TDD you feel this **before** the code exists. Supporters therefore see TDD less as a test method than as a design method.

## When it does not fit {#when-not}

If you do not yet know what you want, for example with a new design or an unknown library, tests written in advance only slow you down. Try it out first (a **spike**), throw the attempt away, and then do it properly. TDD suits rules, calculations, parsers and correcting mistakes particularly well.

## How coverage is measured {#how-measured}

The provider `v8` asks the engine directly which parts of the code ran. `istanbul` inserts counters into the code beforehand. The first is faster, the second somewhat more precise with branches. Both measure only **execution**. Whether anybody checked the result is unknown to them.

## Coverage only for what is new {#diff-coverage}

In an old project with 30 percent a target of 80 is discouraging. It is more sensible to require a value only for **changed** lines. So the project gets better with every change, without anyone having to test old code for weeks.
:::

## An example in four rounds {#example}

We want a function that divides a text into words for a search.

**Round 1.** The simplest thing that could be wanted:

```js
test("splits at spaces", () => {
  expect(words("green tea")).toEqual(["green", "tea"]);
});
```

Red, because `words` does not exist. Green with one line:

```js
const words = (text) => text.split(" ");
```

**Round 2.** What about several spaces?

```js
test("ignores superfluous spaces", () => {
  expect(words("  green   tea ")).toEqual(["green", "tea"]);
});
```

Red again. We adapt: `text.trim().split(/\s+/)`.

**Round 3.** Capital letters should not matter. **Round 4.** An empty text should give an empty list. In the end this is what stands there:

```js title="words.js" runnable
function words(text) {
  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "");
}

console.log(words("  Green   TEA ").join("|")); // green|tea
console.log(words("").length); // 0
```

In the last round `filter` made the `trim` superfluous, and we removed it while **refactoring**. Four tests confirmed that this was allowed.

## Start with a list {#test-list}

Before the first test write down what comes to mind: normal cases, edges, errors. Take the simplest first. If you think of something else in the meantime, put it on the list and stay with your step.

## Correcting mistakes with TDD {#bugs}

This is where the method pays off even for sceptics:

1. Write a test that **shows** the reported mistake. It is red.
2. Correct the code until it is green.
3. Done. The mistake cannot return unnoticed.

If the test is green immediately, you have not understood the mistake yet, and it is a good thing that you have not changed anything.

## What coverage measures {#coverage}

**Coverage** says which part of the code was executed by tests:

```bash
npx vitest run --coverage
```

```text
File        | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
cart.js     |   92.3  |   75.0   |  100    |   92.3  | 18-19
price.js    |  100    |  100     |  100    |  100    |
```

| Column   | Question                                                 |
| -------- | -------------------------------------------------------- |
| Stmts    | Which statements ran?                                    |
| Branch   | Were both sides of each `if` and `? :` taken?            |
| Funcs    | Which functions were called?                             |
| Lines    | Which lines ran?                                         |

The last column is the most valuable one. It shows **where** you can look for forgotten cases. Often it is the error handling.

## 100 percent, and yet wrong {#limits}

```js title="covered.js" runnable
function max(a, b) {
  return a > b ? a : a; // a typing error
}

// A "test" that executes both branches but checks only one
const results = [max(3, 1), max(1, 3)];
console.log(results[0] === 3); // true
console.log(results[1]); // 1
```

Every line and every branch ran, so the coverage is 100 percent. The mistake is still there, because nobody checked the second result.

So low coverage is a reliable warning, and high coverage is **no** proof. If a target number is imposed, tests are written without `expect`, only so that the number is right. Use coverage as a torch that shows dark corners, and not as a school mark.

## Common mistakes {#mistakes}

:::mistake[Writing too much at once]
Twenty tests and then two hundred lines of code is not TDD. One test, a few lines, on to the next.
:::

:::mistake[Skipping the third step]
Without refactoring the code grows into a heap of special cases. Green is the moment to tidy up.
:::

:::mistake[Never seeing red]
A test that is green straight away either tests nothing or something that already works. Make sure that it can fail.
:::

:::mistake[Chasing 100 percent]
The last few percent often cost more than they bring. Test first what would do damage if it were broken.
:::

## Practice {#practice}

::exercise{slug="tdd-slugify"}

::exercise{slug="tdd-predict-coverage"}

::exercise{slug="tdd-fix-reported-bug"}

::exercise{slug="tdd-complete-cycle"}

::exercise{slug="tdd-what-coverage-says"}

::exercise{slug="tdd-coverage-report"}

## Check your knowledge {#check}

::knowledge-check
