---
title: Debugging
summary: Finding bugs is not a talent but a method. This lesson shows how to reproduce a problem, narrow it down step by step, read a stack trace, and work with breakpoints instead of guessing.
objectives:
  - Reproduce a bug and describe it precisely
  - Read a stack trace and find the relevant line
  - Halve the search area again and again
  - Use breakpoints and the call stack
---

## Why a method helps {#why}

Programmers spend a large part of their time looking for mistakes. Two people with the same knowledge can differ greatly in speed here, and the reason is rarely intelligence. One changes something, tries, changes something else and after an hour no longer knows what the original state was. The other asks a question, finds the answer, and with each answer the area in which the mistake can hide becomes smaller. This second way can be learned.

:::beginner
Imagine a lamp that does not light. You could replace the lamp, the cable and the socket at the same time. If it lights afterwards, you do not know what it was.

It is better to ask one question at a time:

1. Does another device work in this socket? Yes. So electricity is **not** the problem.
2. Does the lamp light in another socket? No. So it lies in the **lamp**.
3. Does it light with a new bulb? Yes. Found.

Three questions, and with each the number of suspects shrank. Code is the same. The simplest question is: "What value does this variable have here?"

```js runnable
function average(numbers) {
  const sum = numbers.reduce((a, b) => a + b, 0);
  console.log({ sum, count: numbers.length }); // {"sum":"01020","count":2}
  return sum / numbers.length;
}

average(["10", "20"]);
```

The output answers the question at once: `sum` is a text, not a number. Curly brackets around the name are a little trick. They show the name together with the value.
:::

:::deep

## Conditional and other breakpoints {#breakpoints}

A breakpoint in a loop with ten thousand passes is useless. A **conditional** one stops only if an expression is true, such as `order.id === 4711`. A **logpoint** writes a message without stopping and without changing the code. In addition you can stop at every exception, also caught ones, at changes to a DOM element, or at a particular request.

## Bugs that disappear when you look {#heisenbugs}

If a mistake vanishes as soon as you use `console.log` or a breakpoint, time almost always plays a part: two operations run at the same time, and the order changes. Write down times with `performance.now()`, and look for a missing `await`, shared variables and answers that arrive out of order.

The console also has a trap. It shows objects **live**. If you open one later, you see its state at that moment, not at the time of the output. Log a copy with `structuredClone(object)`.

## Debugging Node.js {#node}

`node --inspect-brk server.js` starts the program and waits. Then open `chrome://inspect` or use the debugger of your editor. With `--watch` it restarts on changes.

## In production {#production}

There you cannot stop anything. What helps are structured logs with an identifier for each request, error collection such as Sentry together with source maps, and the question "What changed shortly before?".
:::

## Step 1: reproduce {#reproduce}

A bug that you can trigger at will is half solved. Find out exactly which steps, which data, which browser. Then make the example as small as possible. Often you discover the cause in the process.

A good report answers three questions:

| Question                | Example                                                |
| ----------------------- | ------------------------------------------------------ |
| What did I do?          | Put two products in the basket, entered the code SAVE10 |
| What did I expect?      | Total 18 GEL                                           |
| What happened?          | Total NaN, no message                                  |

## Step 2: read the message {#stack-trace}

```text
TypeError: Cannot read properties of undefined (reading 'price')
    at itemTotal (cart.js:8:22)
    at Array.map (<anonymous>)
    at cartTotal (cart.js:14:18)
    at render (page.js:31:5)
```

- The **first line** says what happened: something is `undefined`, and `.price` was requested from it.
- Below is the **call stack**, with the most recent call at the top. `render` called `cartTotal`, which called `itemTotal` through `map`.
- Look for the **topmost line from your own code**. That is where you begin.

But note: the place where it crashes is often not the place of the mistake. The question is "Who passed in `undefined`?", and for that you go down the stack.

## Step 3: halve {#halving}

If you do not know where the problem is, check in the middle. Is the value still right there? Then the mistake lies behind it, otherwise before it. With each question half the code is ruled out. For a thousand lines ten questions are enough:

```js title="halving.js" runnable
let size = 1000;
let questions = 0;
while (size > 1) {
  size = Math.ceil(size / 2);
  questions++;
}
console.log(questions); // 10
```

This works in several directions:

- **In the code**: check a value in the middle of the path.
- **In the data**: does it also happen with half of the file?
- **In time**: `git bisect` finds the commit with which a bug appeared, by testing the middle one again and again.

## Step 4: one assumption, one test {#hypothesis}

Formulate a sentence that can be wrong: "I think the price is a text, because it comes from a form." Check exactly this. If it is wrong, you have nevertheless learned something. Change only one thing at a time, and undo attempts that did not help.

## Looking inside {#debugger}

With a breakpoint you see **all** the variables at once and can go on step by step:

| Button           | Effect                                                         |
| ---------------- | -------------------------------------------------------------- |
| Step over        | Run the next line, do not go into functions                    |
| Step into        | Go into the function that is being called                      |
| Step out         | Finish the current function and stop in the caller             |
| Continue         | Run on to the next breakpoint                                  |

A click on a line of the call stack shows the variables of that caller. So you can trace back where a wrong value came from.

## Step 5: understand, fix, secure {#fix}

You have found it only when you can explain **why** it happened. Whoever adds `?.` so that the message disappears has only hidden the symptom. Afterwards write a test that fails without the correction. Then this bug will never return unnoticed. And ask: is there the same mistake elsewhere?

## When you are stuck {#stuck}

- **Explain it to somebody**, if need be to a rubber duck. While speaking you notice the gap.
- **Check your assumptions.** Is the file being loaded at all? Is it the right branch? Write `console.log("here")`.
- **Take a break.** Remarkably many bugs are solved on the way to the kitchen.

## Common mistakes {#mistakes}

:::mistake[Changing at random]
If it then works, you do not know why, and whether it will tomorrow. Form an assumption first.
:::

:::mistake[Not reading the message]
It usually contains the cause, the file and the line. Read it completely and slowly.
:::

:::mistake[Suspecting the library first]
Very occasionally it really is to blame. But begin with your own code.
:::

:::mistake[Leaving traces behind]
Forgotten `console.log` and `debugger` statements end up with visitors. A linter rule finds them.
:::

## Practice {#practice}

::exercise{slug="debugging-parse-stack"}

::exercise{slug="debugging-predict-trace"}

::exercise{slug="debugging-fix-total"}

::exercise{slug="debugging-complete-steps"}

::exercise{slug="debugging-good-habits"}

::exercise{slug="debugging-bisect"}

## Check your knowledge {#check}

::knowledge-check
