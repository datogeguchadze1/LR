---
title: Elementary Sorting Algorithms
summary: Bubble, selection and insertion sort are simple enough to write from memory and teach the core ideas behind every sorting algorithm - comparisons, swaps, invariants, stability and cost. You will also learn how JavaScript's built-in sort behaves and how to write correct comparators.
objectives:
  - Implement insertion sort and explain the invariant that makes it correct
  - Compare bubble, selection and insertion sort by comparisons, writes, stability and best case
  - Analyse time and space complexity with Big O notation
  - Use Array.prototype.sort and toSorted correctly with numeric and multi-key comparators
---

## Why study simple sorts {#why}

You will rarely hand-write a sort in production code, because the engine's built-in sort is fast and well tested. Elementary sorts are still worth learning: they are the clearest way to understand **invariants**, **stability** and **complexity**, and insertion sort is genuinely used inside fast hybrid algorithms for small ranges.

:::beginner
Sorting means putting items in order. Each algorithm below repeats two actions: **compare** two values and **move** values.

- **Bubble sort** walks through the array comparing neighbours and swapping them when they are in the wrong order. After each pass the largest remaining value has "bubbled" to the end.
- **Selection sort** finds the smallest remaining value and swaps it into the next position.
- **Insertion sort** builds a sorted part on the left, one element at a time, like sorting playing cards in your hand.

::visualization{id="sorting" scenario="insertion"}

```js title="insertion-sort.js" runnable
function insertionSort(values) {
  const a = [...values];
  for (let i = 1; i < a.length; i++) {
    const current = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > current) {
      a[j + 1] = a[j]; // shift larger values right
      j--;
    }
    a[j + 1] = current;
  }
  return a;
}

console.log(insertionSort([7, 3, 9, 1, 6]));
```

Notice that the function copies its input. Changing the caller's array without asking is a common source of bugs.
:::

:::deep
## The invariant {#invariant}

An **invariant** is a statement that is true before and after every iteration. For insertion sort: *at the start of iteration `i`, the slice `a[0..i-1]` contains the original first `i` elements in sorted order.* The inner loop shifts every element greater than `current` one place right and drops `current` into the gap, which extends the sorted slice by one. When `i` reaches `a.length`, the invariant says the whole array is sorted. Arguing correctness from an invariant is how you convince yourself (and reviewers) that a loop is right.

## Cost {#cost}

| Algorithm | Comparisons (worst) | Best case | Writes | Stable | Extra space |
| --- | --- | --- | --- | --- | --- |
| Bubble sort | n(n-1)/2, O(n^2) | O(n) with early exit | O(n^2) swaps | Yes | O(1) |
| Selection sort | n(n-1)/2, O(n^2) | O(n^2) | O(n) swaps | No | O(1) |
| Insertion sort | n(n-1)/2, O(n^2) | O(n) on sorted input | O(n^2) shifts | Yes | O(1) |

Selection sort always does the same number of comparisons, but very few writes, which matters when writes are expensive. Insertion sort is **adaptive**: the work is proportional to the number of inversions (pairs in the wrong order), so nearly sorted data is sorted in close to linear time. This is why TimSort, the algorithm V8 uses for `Array.prototype.sort`, runs insertion sort on short runs before merging them.

::visualization{id="sorting" scenario="selection"}

## Stability {#stability}

A sort is **stable** if equal keys keep their original relative order. Stability lets you sort by several keys in steps: sort by name, then stable-sort by department, and people within a department stay in name order. Since ES2019 the specification requires `Array.prototype.sort` to be stable. Selection sort is not stable because a long-distance swap can jump an element over an equal one.

## The built-in sort and comparators {#builtin}

Without a comparator, `sort` converts elements to strings and compares UTF-16 code units, so `[10, 9, 1].sort()` gives `[1, 10, 9]`. A comparator must return a **negative number, zero or a positive number**, and it must be consistent (if `a < b` and `b < c`, then `a < c`).

```js runnable
const people = [
  { name: "Nino", age: 31 },
  { name: "Ana", age: 25 },
  { name: "Luka", age: 31 },
];

// Numeric, then by name for equal ages. toSorted (ES2023) leaves the original untouched.
const byAgeThenName = people.toSorted((a, b) => a.age - b.age || a.name.localeCompare(b.name));

console.log(byAgeThenName.map((p) => p.name));
console.log([10, 9, 1].sort()); // string comparison
console.log([10, 9, 1].sort((a, b) => a - b));
```

`sort` sorts **in place** and returns the same array; `toSorted` returns a new array. Use `localeCompare` or `Intl.Collator` for human-readable text: plain `<` puts "Zebra" before "apple" and handles Georgian or accented letters by code unit rather than by language rules.
:::

## Choosing an approach {#choosing}

| Need | Use |
| --- | --- |
| Sort application data | `toSorted` or `sort` with a correct comparator |
| Keep the original array | `toSorted` or sort a copy |
| Sort text for people | `Intl.Collator` or `localeCompare` |
| Nearly sorted, tiny input inside your own algorithm | Insertion sort |
| Understand an interview or exam question | Reason about invariants and cost, not memorised code |

## Common mistakes {#mistakes}

:::mistake[Calling sort() on numbers without a comparator]
Elements are compared as strings, so 10 comes before 9.
:::

:::mistake[Returning a boolean from a comparator]
`(a, b) => a > b` returns `true` or `false`, which become 1 and 0. Zero for "less than" breaks the ordering in subtle, engine-dependent ways. Return `a - b` or explicit -1, 0, 1.
:::

:::mistake[Mutating arrays you do not own]
`sort` changes the array in place, including props or state in UI frameworks. Copy first or use `toSorted`.
:::

## Practice {#practice}

::exercise{slug="sorting-insertion-sort"}

::exercise{slug="sorting-fix-comparator"}

::exercise{slug="sorting-stable-choice"}

## Check your understanding {#check}

::knowledge-check
