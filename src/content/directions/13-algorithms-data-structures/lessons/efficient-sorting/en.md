---
title: Efficient Sorting
summary: Merge sort and quicksort divide a large problem into smaller ones and thereby sort a million numbers in a fraction of a second. This lesson shows both, explains where the log n comes from, and shows when you can do even better with counting.
objectives:
  - Explain divide and conquer with merge sort
  - Understand how quicksort partitions and when it becomes slow
  - Justify why comparing cannot be faster than O(n log n)
  - Choose the fitting method for the data
---

## Why dividing is worth it {#why}

Insertion sort is simple, but with a million entries it needs in the order of 250 thousand million steps. Merge sort needs about 20 million. Both do the same: they compare and move. The difference is a single thought: **two sorted halves can be put together quickly.** This thought, *divide and conquer*, is not only good for sorting. It is behind binary search, fast multiplication, image processing and the way in which large amounts of data are distributed over many computers.

:::beginner
You have to sort 800 exam papers by name, alone it takes forever. So:

1. You give half of them to one friend and half to another. Each of them does the same: halve and pass on.
2. At the end everybody has **one** sheet. A single sheet is already sorted.
3. Now back: two people put their piles together. Both look only at their **top** sheet, and the smaller one is put down first. That goes quickly, because both piles are already in order.
4. The piles grow: 1, 2, 4, 8 ... up to 800.

This is **merge sort**. How much work is it? In each round every sheet is touched once, that is 800 moves. And there are only about 10 rounds, because 800 can be halved about 10 times. Together 8,000 instead of 160,000.

**Quicksort** does it the other way round: first it sorts roughly. "Everything before M to the left, everything from M to the right." Then the same with each half. At the end nothing has to be put together, because everything already lies in the right place.
:::

:::deep

## Why not faster than n log n? {#lower-bound}

`n` elements have `n!` possible orders. Each comparison has two answers and can therefore at best halve the number of those still possible. To get from `n!` to 1 you need at least `log₂(n!)` comparisons, which is about `n · log₂ n`. This applies to **every** method that only compares. To be faster you must know something else about the data.

## TimSort {#timsort}

The built-in `sort` in V8 and Firefox is based on merge sort and looks for pieces that are **already sorted** (*runs*). Real data often contain such pieces: a sorted list to which three entries have been added costs nearly O(n). Short runs are extended with insertion sort. It is stable, as required by the standard since 2019.

## Quicksort's weakness {#worst-case}

If the first element is chosen as the **pivot** and the data are already sorted, one half is always empty. From O(n log n) comes O(n²), and the recursion becomes n levels deep. Remedies: a random pivot, or the middle one of three values. *Introsort* in C++ switches to heapsort if the recursion becomes too deep.

## Sorting that does not fit into memory {#external}

Merge sort needs only the beginning of each pile. Therefore it also works with files: sort parts that fit, write them to the disk, and then merge them all in one go. Databases do this with `ORDER BY` on large tables.
:::

## Merge sort {#merge-sort}

You already know merging from the lesson on array techniques. Around it there are only three lines:

```js title="merge-sort.js" runnable
function merge(a, b) {
  const result = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    result.push(a[i] <= b[j] ? a[i++] : b[j++]);
  }
  return [...result, ...a.slice(i), ...b.slice(j)];
}

function mergeSort(values) {
  if (values.length < 2) return values;
  const mid = Math.floor(values.length / 2);
  return merge(mergeSort(values.slice(0, mid)), mergeSort(values.slice(mid)));
}

console.log(mergeSort([5, 2, 9, 1, 7, 3])); // [1,2,3,5,7,9]
```

This is how the halves are divided and put together again:

```text
5 2 9 1 7 3
5 2 9   |   1 7 3
5 | 2 9 |   1 | 7 3
5 | 2 | 9 | 1 | 7 | 3      log n levels
5 | 2 9 |   1 | 3 7
2 5 9   |   1 3 7          each level touches all n elements
1 2 3 5 7 9
```

`a[i] <= b[j]` with the equals sign makes it **stable**: with equal values the one that was further to the left comes first.

## Quicksort {#quicksort}

Choose an element, the pivot, and divide the others into smaller and larger ones:

```js title="quicksort.js" runnable
function quickSort(values) {
  if (values.length < 2) return values;
  const pivot = values[Math.floor(values.length / 2)];
  const smaller = values.filter((v) => v < pivot);
  const equal = values.filter((v) => v === pivot);
  const larger = values.filter((v) => v > pivot);
  return [...quickSort(smaller), ...equal, ...quickSort(larger)];
}

console.log(quickSort([5, 2, 9, 1, 7, 3, 5])); // [1,2,3,5,5,7,9]
```

This version is good for understanding. The real strength of quicksort is to work **within the array**, without new lists:

```js title="partition.js" runnable
function partition(a, low, high) {
  const pivot = a[high];
  let border = low;
  for (let i = low; i < high; i += 1) {
    if (a[i] < pivot) {
      [a[i], a[border]] = [a[border], a[i]];
      border += 1;
    }
  }
  [a[border], a[high]] = [a[high], a[border]];
  return border;
}

const a = [5, 2, 9, 1, 4];
const border = partition(a, 0, a.length - 1);
console.log(border, a.join(" ")); // 2 2 1 4 5 9
```

After a single pass the 4 is in its **final** place: everything to the left is smaller, and everything to the right is larger.

## Counting instead of comparing {#counting}

If the values are whole numbers from a small range, such as ages, marks or letters, you do not have to compare at all. Count how often each one occurs, and write them out in order. This is **O(n + k)** with `k` possible values. With a million people between 0 and 120 this is unbeatable. With a million arbitrary numbers up to a thousand million the list of counters would be larger than the data.

## Which method? {#choice}

| Method         | Average      | Worst case   | Memory   | Stable | Good for                              |
| -------------- | ------------ | ------------ | -------- | ------ | ------------------------------------- |
| Insertion sort | O(n²)        | O(n²)        | O(1)     | Yes    | Small or nearly sorted data           |
| Merge sort     | O(n log n)   | O(n log n)   | O(n)     | Yes    | Guaranteed time, lists, files         |
| Quicksort      | O(n log n)   | O(n²)        | O(log n) | No     | Numbers within an array               |
| Counting sort  | O(n + k)     | O(n + k)     | O(n + k) | Yes    | Whole numbers from a small range      |
| `toSorted()`   | O(n log n)   | O(n log n)   | O(n)     | Yes    | **Everyday life**                     |

In your programs, take the built-in one. You learn the others so that you understand it, and because dividing helps with many other tasks.

## Common mistakes {#mistakes}

:::mistake[Writing your own sort for production]
The built-in one is tested, stable and faster. Think only about the comparison function.
:::

:::mistake[Forgetting equal elements with quicksort]
With `<` and `>` and without `equal`, duplicates disappear. With `<=` on one side and many equal values the recursion may never end.
:::

:::mistake[Sorting again and again in a loop]
One sort is O(n log n), and one per step is O(n² log n). Sort once, or use a heap.
:::

:::mistake[Relying on stability that is not there]
A quicksort of your own mixes equal elements. If you sort first by date and then by name, the date is lost.
:::

## Practice {#practice}

::exercise{slug="sorting-merge-sort"}

::exercise{slug="sorting-predict-partition"}

::exercise{slug="sorting-fix-quicksort"}

::exercise{slug="sorting-complete-costs"}

::exercise{slug="sorting-choose-method"}

::exercise{slug="sorting-counting-sort"}

## Check your knowledge {#check}

::knowledge-check
