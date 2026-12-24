---
title: Binary Search
summary: Whoever halves the remaining possibilities at each step finds one entry among a million in 20 steps. This lesson shows how to write binary search without the usual errors at the edges, how to find the first suitable place, and how to search even where there is no array.
objectives:
  - Write binary search and explain why it is O(log n)
  - Find the first position that fulfils a condition
  - Avoid endless loops and errors by one at the edges
  - Search for the smallest sufficient answer with halving
---

## Why halving is so powerful {#why}

Somebody thinks of a number between 1 and 1,000,000. You may ask, and the answer is "higher" or "lower". If you begin at 1 and count up, you need half a million questions on average. If you always ask for the middle, you need at most **20**. If the range doubles to two million, it becomes 21. Hardly any other idea in computer science gives so much for so little. And it does not stop at looking things up: Git finds the commit that introduced an error in this way, and engineers use it to find the smallest sufficient size of something.

:::beginner
You are looking for a word in a paper dictionary. Nobody starts on page 1.

1. You open it in the **middle** and read a word.
2. Does yours come **before** it? Then you forget the whole right half. Does it come **after**? Then you forget the left one.
3. You open the rest in the middle again.

After each step only half is left:

| Step | Pages left |
| ---- | ---------- |
| 0    | 1,024      |
| 1    | 512        |
| 2    | 256        |
| 5    | 32         |
| 10   | 1          |

This works for only one reason: the dictionary is **sorted**. If the words stood there in any order, one look would tell you nothing about the rest, and you would have to read every page.

Remember the question that makes the search possible: *"If I look here, do I then know on which side to continue?"* If so, you can halve.
:::

:::deep

## An invariant instead of trial and error {#invariant}

Most errors come from changing `<` to `<=` and `mid` to `mid + 1` until the tests pass. Better: write down a sentence that is always true. For the search for the first suitable place:

**Everything before `low` is unsuitable. Everything from `high` on is suitable.**

At the beginning `low = 0` and `high = length`, so the sentence is true, because both areas are empty. Each step preserves it and makes the gap smaller. When `low === high`, the border lies exactly there.

## The overflow error {#overflow}

In languages with 32-bit numbers `(low + high) / 2` overflowed with very large arrays. This error was in the Java library for nine years. In JavaScript it does not occur with realistic sizes. `low + Math.floor((high - low) / 2)` is safe everywhere.

## Hash table or binary search? {#versus}

| Question                                        | Better suited          |
| ----------------------------------------------- | ---------------------- |
| Is exactly this key present?                    | `Map`, O(1)            |
| What is the next larger value?                  | Binary search          |
| Everything between 100 and 200?                 | Binary search, twice   |
| Is the data constantly being changed?           | `Map` or a tree        |

Indexes in databases are sorted trees for the same reason. They can answer ranges as well.

## Floating-point numbers {#floats}

For a root or an exact price there is no `mid + 1`. Instead halve a fixed number of times. After 60 to 100 rounds the precision of a `Number` is exhausted.
:::

## The classic version {#classic}

```js title="binary-search.js" runnable
function indexOfSorted(values, target) {
  let low = 0;
  let high = values.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (values[mid] === target) return mid;
    if (values[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}

const years = [1994, 1999, 2005, 2009, 2015, 2020, 2024];
console.log(indexOfSorted(years, 2015)); // 4
console.log(indexOfSorted(years, 2000)); // -1
```

Three details decide:

- **`low <= high`**: with `<` the last remaining element would not be checked.
- **`mid + 1` and `mid - 1`**: the middle has already been checked. Without this step the loop may stand still forever.
- **Sorted data**: otherwise the result is wrong without any error message.

Watch how the range between `low` and `high` shrinks:

::visualization{id="binary-search"}

## The more useful version: the first suitable place {#first}

Often you do not want to know "where is 7?" but "where does it **begin** to be at least 7?". Imagine a row of answers that first says "no" and from some point on only "yes":

```text
value:      1   3   3   7   7   9
>= 7 ?      no  no  no  yes yes yes
                        ^ this border is what we look for
```

```js title="lower-bound.js" runnable
function firstIndex(length, isSuitable) {
  let low = 0;
  let high = length;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (isSuitable(mid)) high = mid;
    else low = mid + 1;
  }
  return low;
}

const values = [1, 3, 3, 7, 7, 9];
console.log(firstIndex(values.length, (i) => values[i] >= 7)); // 3
console.log(firstIndex(values.length, (i) => values[i] > 7)); // 5
console.log(firstIndex(values.length, (i) => values[i] >= 100)); // 6
```

The first number is the position of the first 7, and the second minus the first is how often 7 occurs. If nothing is suitable, the result is the length. This one function replaces nearly all other variants. If you want to remember only one, take this one.

## Searching without an array {#answer}

The function above does not need an array at all. It needs only a question that flips from "no" to "yes" **once**. This is how you find the smallest sufficient answer:

**A ferry carries groups in a fixed order. How large must it be so that 3 trips are enough?**

A ferry for 10 is perhaps too small. If one for 25 is sufficient, then one for 26 certainly is too. The question flips once, so you can halve: instead of trying out every size, you need about 20 attempts for a million sizes. You solve exactly such a task at the end.

`git bisect` works like this as well: an old commit works, and a new one is broken. Git shows you the one in the middle, and with 1,000 commits you find the culprit after 10 tests.

## Common mistakes {#mistakes}

:::mistake[Searching unsorted data]
The search finds nothing or something random and never reports an error. Sort first. For a single search a simple `indexOf` is cheaper than sorting.
:::

:::mistake[low = mid]
With two remaining elements `mid` equals `low`, and the loop never ends. Use `mid + 1` as soon as `mid` has been ruled out.
:::

:::mistake[Sorting numbers without a comparison function]
`[10, 9, 1].sort()` gives `[1, 10, 9]`, because texts are compared. Afterwards the search is wrong as well.
:::

:::mistake[Inserting with splice and believing it is O(log n)]
Finding is O(log n), but inserting moves everything behind it and remains O(n).
:::

## Practice {#practice}

::exercise{slug="binary-find-index"}

::exercise{slug="binary-predict-steps"}

::exercise{slug="binary-fix-endless"}

::exercise{slug="binary-complete-border"}

::exercise{slug="binary-when-possible"}

::exercise{slug="binary-smallest-speed"}

## Check your knowledge {#check}

::knowledge-check
