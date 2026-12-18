---
title: Array and String Techniques
summary: Four techniques turn many slow solutions with nested loops into a single pass. This lesson shows two pointers, the sliding window, prefix sums and counting, and the signs by which you recognise which one fits.
objectives:
  - Use two pointers on sorted data and for reversing
  - Find contiguous sections with a sliding window
  - Answer questions about ranges in O(1) with prefix sums
  - Choose the fitting technique from the wording of a task
---

## Why a few techniques go a long way {#why}

Many tasks with arrays and texts sound different and are the same inside. "Is this word a palindrome?", "What is the longest streak of active days?" and "How much did we earn between March and June?" all have an obvious solution with nested loops and a better one with a single pass. Whoever knows the four techniques of this lesson does not have to reinvent the better one every time. They are also what is most often asked in interviews, because they show whether somebody can see superfluous work.

:::beginner
**Two pointers**: two people check whether a necklace is symmetrical. One begins on the left, the other on the right, and they walk towards each other and compare bead by bead. When they meet, the matter is decided. Nobody has to go through the necklace twice.

**Sliding window**: you look at a long train through a window that shows exactly three carriages. When the train moves on by one, you do not count everybody in the three carriages again. One carriage disappears, one is added: subtract, add, done.

**Prefix sums**: you write down the kilometre reading every evening. How far did you drive from Tuesday to Friday? Friday's reading minus Monday's. You do not have to add up the single trips.

**Counting**: you want to know whether two bags contain the same sweets. Do not compare sweet by sweet but make a tally list for each bag.

What all four have in common: they **remember something** instead of calculating it again.
:::

:::deep

## Why the window is O(n) {#amortised}

In a window of variable size there is a `while` inside a `for`. That looks like O(n²) but is not. The right edge moves n times in total, and the left one too moves at most n times **in total**, because it never goes back. Together this is at most 2n steps.

## When a window does not work {#limits}

A variable window needs a property that behaves in one direction: if a section is too large, every larger one around it must be too large as well. With sums this is only right if all the numbers are **not negative**. With negative numbers you need prefix sums together with a `Map`.

## Texts and their units {#unicode}

`text[i]` and `text.length` count UTF-16 units. A smiley consists of at least two of them. If you reverse a text with `split("")`, it breaks such signs. `[...text]` divides into code points, and `Intl.Segmenter` into what people regard as one character, for example a letter with an accent placed on it.

## In place or a new array? {#in-place}

Many interview tasks require O(1) additional memory, that is, to change the array itself. In everyday life the new array is nearly always the better choice, because nobody is surprised by a changed input.
:::

## Two pointers {#two-pointers}

**Sign**: the data are sorted, or you compare the beginning with the end.

```js title="two-pointers.js" runnable
function isPalindrome(text) {
  const letters = [...text.toLowerCase()].filter((c) => /[\p{L}\p{N}]/u.test(c));
  let left = 0;
  let right = letters.length - 1;

  while (left < right) {
    if (letters[left] !== letters[right]) return false;
    left += 1;
    right -= 1;
  }
  return true;
}

console.log(isPalindrome("Never odd or even")); // true
console.log(isPalindrome("Tea")); // false
```

On sorted numbers two pointers find a pair with a certain sum **without** additional memory. If the sum is too small, the left one moves on, and if it is too large, the right one moves back. Each step rules out a number for good.

## Sliding window {#sliding-window}

**Sign**: the task asks for a **contiguous** section: the longest, the shortest, the best of k days.

With a fixed size:

```js title="fixed-window.js" runnable
function bestDays(sales, size) {
  let sum = 0;
  for (let i = 0; i < size; i += 1) sum += sales[i];

  let best = sum;
  for (let i = size; i < sales.length; i += 1) {
    sum += sales[i] - sales[i - size];
    best = Math.max(best, sum);
  }
  return best;
}

console.log(bestDays([2, 1, 5, 1, 3, 2], 3)); // 9
```

With a variable size the right edge grows, and the left one follows as soon as a condition is violated:

```js title="variable-window.js" runnable
// The shortest section whose sum reaches the target (positive numbers)
function shortestSection(numbers, target) {
  let left = 0;
  let sum = 0;
  let best = Infinity;

  for (let right = 0; right < numbers.length; right += 1) {
    sum += numbers[right];
    while (sum >= target) {
      best = Math.min(best, right - left + 1);
      sum -= numbers[left];
      left += 1;
    }
  }
  return best === Infinity ? 0 : best;
}

console.log(shortestSection([2, 3, 1, 2, 4, 3], 7)); // 2
```

## Prefix sums {#prefix-sums}

**Sign**: many questions about the sum of a range, and the data do not change.

```js title="prefix.js" runnable
const earnings = [5, 3, 8, 6, 2];

const prefix = [0];
for (const value of earnings) prefix.push(prefix.at(-1) + value);

const sumBetween = (from, to) => prefix[to + 1] - prefix[from];

console.log(prefix.join(" ")); // 0 5 8 16 22 24
console.log(sumBetween(1, 3)); // 17
```

Preparing costs O(n) once, and afterwards each question is O(1). The leading zero saves a special case for ranges from the start.

## Counting {#counting}

**Sign**: the order does not matter, only how often something occurs.

```js title="counting.js" runnable
function countLetters(text) {
  const counts = new Map();
  for (const letter of text) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}

function isAnagram(a, b) {
  if (a.length !== b.length) return false;
  const counts = countLetters(a);
  for (const letter of b) {
    if (!counts.get(letter)) return false;
    counts.set(letter, counts.get(letter) - 1);
  }
  return true;
}

console.log(isAnagram("listen", "silent")); // true
console.log(isAnagram("tea", "tee")); // false
```

## Which technique fits? {#choice}

| In the task stands                                   | Technique       | Instead of O(n²) |
| ---------------------------------------------------- | --------------- | ---------------- |
| "sorted", "pair", "from both ends"                   | Two pointers    | O(n)             |
| "contiguous", "consecutive", "longest section"       | Sliding window  | O(n)             |
| "sum from ... to ...", many questions                | Prefix sums     | O(n) + O(1) each |
| "how often", "the same letters", "most frequent"     | Counting        | O(n)             |
| "have I already seen it?"                            | Set or Map      | O(n)             |

## Common mistakes {#mistakes}

:::mistake[Off by one at the edges]
A section from `left` to `right` inclusive has the length `right - left + 1`. Test with one and with two elements.
:::

:::mistake[Two pointers on unsorted data]
Looking for a pair this way works only if moving a pointer makes the sum reliably larger or smaller. Sort first, or use a Map.
:::

:::mistake[Building a text with slice in the window]
`text.slice(left, right + 1)` at every step makes O(n) into O(n²) again. Remember only the edges, and cut once at the end.
:::

:::mistake[Prefix sums with data that change]
Each change requires calculating everything behind it anew. For this there are other structures, such as Fenwick trees.
:::

## Practice {#practice}

::exercise{slug="techniques-two-pointers"}

::exercise{slug="techniques-predict-window"}

::exercise{slug="techniques-fix-prefix"}

::exercise{slug="techniques-complete-choice"}

::exercise{slug="techniques-which-fits"}

::exercise{slug="techniques-longest-unique"}

## Check your knowledge {#check}

::knowledge-check
