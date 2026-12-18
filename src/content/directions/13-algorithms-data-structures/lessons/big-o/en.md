---
title: Big-O Notation
summary: Big-O describes how the work of a program grows when the data grows. This lesson shows how to read the complexity from code, which growth is harmless and which is dangerous, and how one different data structure turns minutes into milliseconds.
objectives:
  - Explain what Big-O says and what it does not say
  - Determine the complexity of loops and nested loops
  - Recognise hidden loops in built-in methods
  - Exchange memory for time with a Set or a Map
---

## Why we do not measure in seconds {#why}

A function takes 3 milliseconds. Is that good? It depends: on your computer, on what else is running, and above all on the amount of data. With 100 entries it is fast, and with 100,000 the same function may take an hour. The really interesting question is therefore: **what happens when the data doubles?** Does the work double as well, does it stay the same, or does it quadruple? This is exactly what Big-O answers, independently of the computer.

:::beginner
You are looking for somebody's number in a telephone book with 1,000 pages.

- **Know the page**: you open it directly. The thickness of the book does not matter. This is **O(1)**, constant.
- **Halve**: open in the middle, see whether the name is before or after, and throw away the wrong half. After 10 steps you are there. If the book becomes twice as thick, you need **one** step more. This is **O(log n)**.
- **Leaf through page by page**: twice as thick, twice as long. This is **O(n)**, linear.
- **Compare every entry with every other one**, for example to find duplicates: twice as thick, four times as long. This is **O(n²)**, quadratic.

`n` is the amount of data. So many steps are needed roughly:

| n         | O(1) | O(log n) | O(n)      | O(n log n) | O(n²)             |
| --------- | ---- | -------- | --------- | ---------- | ----------------- |
| 10        | 1    | 3        | 10        | 33         | 100               |
| 1,000     | 1    | 10       | 1,000     | 10,000     | 1,000,000         |
| 1,000,000 | 1    | 20       | 1,000,000 | 20,000,000 | 1,000,000,000,000 |

Look at the last line. A million million steps take a computer a quarter of an hour to several hours. The column next to it is finished in a fraction of a second.
:::

:::deep

## The formal meaning {#formal}

`f(n)` is in `O(g(n))` if there is a constant `c` and a starting point from which on `f(n) ≤ c · g(n)` always holds. Big-O is therefore an **upper bound**. Strictly speaking, a linear function is also in O(n²). In conversation people nearly always mean the closest bound, which is really called **Θ** (theta). A lower bound is written as **Ω** (omega).

## Worst, average, amortised {#cases}

| Term           | Meaning                                              | Example                                     |
| -------------- | ---------------------------------------------------- | ------------------------------------------- |
| Worst case     | The most unfavourable input                          | `includes` for something that is missing    |
| Average case   | With ordinary or random input                        | Reading from a `Map`: O(1)                  |
| Amortised      | Averaged over many operations in succession          | `push`: occasionally the array must grow    |

When `push` finds no more space, the engine creates a larger area and copies everything. That single step is O(n). Because the area grows by a factor each time, this happens so rarely that O(1) remains per `push` on average.

## Memory counts too {#space}

The same notation describes the additional memory. A recursion 10,000 levels deep needs O(n) memory on the stack, even if it creates no array.

## When constants win {#constants}

Big-O drops constant factors. With small n they can decide: searching an array with 8 elements is often faster than a `Map`, because the data lie next to each other in memory. Therefore: first choose the right class, then **measure**.
:::

## Reading complexity from code {#reading}

Four rules are enough for most cases.

**1. A fixed number of steps is O(1).** It does not matter whether there are 3 or 300, as long as it does not depend on n.

**2. A loop over the data is O(n).**

**3. One after the other is added, and only the greatest counts.** O(n) + O(n) is O(n), and O(n) + O(n²) is O(n²). Constant factors are dropped.

**4. Nested is multiplied.** A loop within a loop, both over the data, is O(n²).

```js title="counting.js" runnable
function countSteps(n) {
  let single = 0;
  let nested = 0;
  let halving = 0;

  for (let i = 0; i < n; i += 1) single += 1;
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j < n; j += 1) nested += 1;
  }
  for (let rest = n; rest > 1; rest /= 2) halving += 1;

  return `${single} ${nested} ${halving}`;
}

console.log(countSteps(8)); // 8 64 3
console.log(countSteps(16)); // 16 256 4
```

The data doubled: the simple loop doubles, the nested one quadruples, and the halving needs exactly one step more.

## Loops you do not see {#hidden}

Many methods contain a loop. Within a loop of your own the result is quickly O(n²):

| Operation                                   | Cost        |
| ------------------------------------------- | ----------- |
| `array[i]`, `push`, `pop`, `length`         | O(1)        |
| `map.get`, `set.has`, `set.add`             | O(1)        |
| `includes`, `indexOf`, `find`, `filter`     | O(n)        |
| `shift`, `unshift`, `splice` at the start   | O(n)        |
| `slice`, `[...array]`, `{ ...object }`      | O(n)        |
| `sort`                                      | O(n log n)  |

```js title="hidden-loop.js" runnable
const a = Array.from({ length: 2000 }, (_, i) => i);
const b = Array.from({ length: 2000 }, (_, i) => i * 2);

// O(n * m): includes searches through b again for each element
const slow = a.filter((value) => b.includes(value));

// O(n + m): build a Set once, and then every question is O(1)
const inB = new Set(b);
const fast = a.filter((value) => inB.has(value));

console.log(slow.length, fast.length); // 1000 1000
```

Both give the same result. With 2,000 elements you do not notice a difference. With 200,000 the first version takes a minute and the second a few milliseconds.

## Exchanging memory for time {#tradeoff}

The `Set` above needs additional memory, O(m). In return each search becomes free. This exchange is the most frequent and most useful trick of all. Ask yourself whenever there are nested loops: **"What am I looking for again and again inside? Can I prepare it beforehand?"**

## When is it worth it? {#worth-it}

| Amount of data                  | What to do                                          |
| ------------------------------- | --------------------------------------------------- |
| Always fewer than about 100     | Write the most readable version                     |
| Grows with users or over time   | Avoid O(n²), even if it is still fast today         |
| Runs with each key press or frame | Measure, even with small amounts                  |

## Common mistakes {#mistakes}

:::mistake[Two loops one after the other are O(n²)]
One after the other is added: O(n) + O(n) = O(n). Only nested loops are multiplied.
:::

:::mistake[Every nested loop is O(n²)]
If the inner one always runs 7 times, for example for the days of the week, it remains O(n).
:::

:::mistake[Spreading in a reduce]
`reduce((acc, x) => [...acc, x], [])` copies everything at each step, so it is O(n²). Use `push` or `map`.
:::

:::mistake[Optimising O(n) to O(log n) with ten entries]
Nobody notices, but everybody has to read it. Look at the size of the data first.
:::

## Practice {#practice}

::exercise{slug="bigo-has-duplicate"}

::exercise{slug="bigo-predict-steps"}

::exercise{slug="bigo-fix-slow-group"}

::exercise{slug="bigo-complete-classes"}

::exercise{slug="bigo-which-class"}

::exercise{slug="bigo-pair-sum"}

## Check your knowledge {#check}

::knowledge-check
