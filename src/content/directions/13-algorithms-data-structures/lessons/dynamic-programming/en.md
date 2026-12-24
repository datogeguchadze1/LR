---
title: Dynamic Programming
summary: Many problems consist of smaller ones that occur again and again. Dynamic programming solves each of them only once and remembers the result. This lesson shows how to recognise such problems, how to find the rule, and how to turn hours of calculation into milliseconds.
objectives:
  - Recognise overlapping subproblems
  - Speed up a recursive solution with memoization
  - Fill a table from the smallest case upwards
  - Reconstruct the solution itself, not only its value
---

## Never calculate the same thing twice {#why}

How many coins do you need at least to pay 6 if there are coins of 1, 3 and 4? How similar are two words? Which jobs fit best into one working day? Trying out all the possibilities takes for ever, because their number explodes. But on the way the same small questions come up thousands of times. Whoever writes down the answers needs to solve each one only once. That is the whole idea, and it has an unnecessarily impressive name: **dynamic programming**, DP for short. It is behind `git diff`, spelling correction and the comparison of DNA.

:::beginner
What is 1 + 1 + 1 + 1 + 1? You count: 5. And if you add one more `+ 1`? You say **6** at once. You did not start again from the beginning, because you **remembered** the previous result.

Now imagine a staircase with 10 steps. You can climb one step or two at a time. In how many different ways do you get to the top?

Do not think about the whole staircase, but only about the **last move**. You came either from step 9 or from step 8. So:

```text
ways(10) = ways(9) + ways(8)
```

The same holds for 9, for 8 and so on, down to the smallest cases, which you know: there is one way to step 1, and two ways to step 2.

| Step | 1 | 2 | 3 | 4 | 5 | 6  | 7  | 8  | 9  | 10 |
| ---- | - | - | - | - | - | -- | -- | -- | -- | -- |
| Ways | 1 | 2 | 3 | 5 | 8 | 13 | 21 | 34 | 55 | 89 |

You fill the table from left to right, and each cell needs only one addition. All DP solutions work like this: **a small question, a rule, and a table.**
:::

:::deep

## The two conditions {#conditions}

DP needs two properties. **Overlapping subproblems**: the same small questions come up repeatedly. Merge sort also divides the problem, but its halves never overlap, so there is nothing to remember. **Optimal substructure**: the best solution consists of the best solutions of its parts. The shortest way has this property, the longest way without repeated nodes does not.

## The cost {#cost}

The effort is the number of states times the work per state. The coin problem has `amount` states with `coins` attempts each, so O(amount × coins). Be careful: this depends on the **value** of the amount and not on the length of the input. Such an effort is called **pseudo-polynomial**. With an amount of 10¹² the table no longer fits into memory.

## Saving memory {#memory}

Often a row of the table needs only the one before it. Then two rows are enough, or even a single one if you go through it in the right direction. The price: without the whole table you can no longer reconstruct the way to the solution so easily.

## From above or from below? {#direction}

**Memoization** (from above) calculates only the states that are really needed, but it uses the call stack and overflows with depths of about ten thousand. **The table** (from below) has no recursion and is usually faster, but it needs the right order: everything a cell depends on must be finished first. This order is nothing other than a topological order of the states.
:::

## From above: memoization {#memoization}

Take the Fibonacci numbers, where each is the sum of the two before it. The direct recursion is correct but repeats itself endlessly:

```js title="fibonacci.js" runnable
let calls = 0;

function slow(n) {
  calls += 1;
  return n < 2 ? n : slow(n - 1) + slow(n - 2);
}

function fast(n, memo = new Map()) {
  calls += 1;
  if (n < 2) return n;
  if (memo.has(n)) return memo.get(n);
  const result = fast(n - 1, memo) + fast(n - 2, memo);
  memo.set(n, result);
  return result;
}

slow(25);
console.log(calls); // 242785
calls = 0;
fast(25);
console.log(calls); // 49
```

Three extra lines, and 242,785 calls become 49. For n = 50 the slow version would need more than 40 billion calls.

## From below: the table {#table}

Back to the coins of 1, 3 and 4. For each amount ask: **which coin was the last one?** If it was the 4, then before it you had to pay `amount - 4`, and in the best possible way. You know that answer already.

```js title="coins.js" runnable
function fewestCoins(coins, amount) {
  const fewest = new Array(amount + 1).fill(Infinity);
  fewest[0] = 0;

  for (let sum = 1; sum <= amount; sum += 1) {
    for (const coin of coins) {
      if (coin <= sum) fewest[sum] = Math.min(fewest[sum], fewest[sum - coin] + 1);
    }
  }
  return fewest;
}

console.log(fewestCoins([1, 3, 4], 6).join(" ")); // 0 1 2 1 1 2 2
```

For 6 the result is 2 coins (3 + 3). Whoever always takes the largest coin first pays 4 + 1 + 1 and needs three. `Infinity` means "not possible so far" and works with `Math.min` without any special case.

Watch how each cell is filled from the cells before it:

::visualization{id="dynamic-programming"}

## A recipe {#recipe}

1. **State.** What does a cell mean? Say it in one sentence: "`fewest[s]` is the smallest number of coins for exactly `s`."
2. **Rule.** What was the last decision, and which smaller states does it lead to?
3. **Start.** Which cases do you know without calculating?
4. **Order.** Is everything a cell needs finished before it?
5. **Answer.** In which cell is the result?

If the sentence in step 1 is difficult, the state is usually still missing some information.

## Two dimensions {#two-dimensions}

When comparing two texts, the state has two parts: how much of the first and how much of the second you have looked at. This finds the longest common subsequence, the core of `diff`:

```js title="common.js" runnable
function commonLength(a, b) {
  const table = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));

  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      table[i][j] =
        a[i - 1] === b[j - 1]
          ? table[i - 1][j - 1] + 1
          : Math.max(table[i - 1][j], table[i][j - 1]);
    }
  }
  return table[a.length][b.length];
}

console.log(commonLength("planet", "pants")); // 4
```

Row 0 and column 0 stand for the empty text. They save you the special cases at the edge.

## Which coins were they? {#reconstruct}

The table gives only the number. If you want the solution itself, remember **the decision** for each cell and go back from the end:

```js title="which-coins.js" runnable
function chooseCoins(coins, amount) {
  const fewest = [0];
  const last = [];

  for (let sum = 1; sum <= amount; sum += 1) {
    fewest[sum] = Infinity;
    for (const coin of coins) {
      if (coin <= sum && fewest[sum - coin] + 1 < fewest[sum]) {
        fewest[sum] = fewest[sum - coin] + 1;
        last[sum] = coin;
      }
    }
  }
  if (fewest[amount] === Infinity) return null;

  const chosen = [];
  for (let rest = amount; rest > 0; rest -= last[rest]) chosen.push(last[rest]);
  return chosen;
}

console.log(chooseCoins([1, 3, 4], 10).join(" + ")); // 3 + 3 + 4
console.log(chooseCoins([5], 3)); // null
```

You know this trick from the last lesson: BFS finds the way itself in the same manner, by remembering for each node where it came from.

## Common mistakes {#mistakes}

:::mistake[Checking the memo for truthiness]
`if (memo[n])` ignores a stored `0` or `false` and calculates it again every time. Ask with `has`.
:::

:::mistake[An ambiguous key]
With `${row}${col}` the cells (1, 11) and (11, 1) share the key "111". Use a separator.
:::

:::mistake[fill with an array]
`new Array(3).fill([])` puts the **same** array into all the rows. Use `Array.from` with a function.
:::

:::mistake[Beginning with the table]
Write the simple recursion first. If it is correct, the memo is only three lines away, and the table follows from it.
:::

## Practice {#practice}

::exercise{slug="dp-fewest-coins"}

::exercise{slug="dp-predict-stairs"}

::exercise{slug="dp-fix-memo"}

::exercise{slug="dp-complete-knapsack"}

::exercise{slug="dp-when-useful"}

::exercise{slug="dp-edit-distance"}

## Check your knowledge {#check}

::knowledge-check
