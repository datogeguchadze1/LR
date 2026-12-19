---
title: Greedy Algorithms
summary: A greedy algorithm always takes what looks best right now and never changes its mind. This is fast and short, and sometimes wrong. This lesson shows typical greedy solutions, how to check whether the rule is right, and when you need dynamic programming instead.
objectives:
  - Explain how a greedy algorithm makes its decisions
  - Choose the right criterion for sorting
  - Find a counterexample to a wrong rule
  - Decide between a greedy algorithm and dynamic programming
---

## Decide and never look back {#why}

One meeting room, and twenty teams that want to book it. Which requests do you accept so that as many meetings as possible take place? You could try all the combinations, more than a million of them. Or you find a simple rule, sort once, and go through the list a single time. A **greedy** algorithm does the second: at every step it takes what is best at the moment and never takes a decision back. If the rule is right, hardly anything is faster. If it is wrong, you get an answer that looks plausible and is not the best one. The real work is therefore telling the two apart.

:::beginner
You have to pay 68 with as few notes and coins as possible. Without thinking you take the 50, then a 10, a 5, a 2 and a 1. At each step the **largest that still fits**. That is a greedy algorithm, and you have been using it for years.

It works because our money was designed for it. Now imagine a country with coins of 1, 3 and 4, and you have to pay 6.

| Rule                  | Coins     | Number |
| --------------------- | --------- | ------ |
| Always the largest    | 4 + 1 + 1 | 3      |
| Really the best       | 3 + 3     | 2      |

The 4 looked good but led to a bad position. The greedy algorithm does not notice, because it **never looks back**.

Compare it with a walk to the highest mountain in fog. The rule "always go uphill" certainly leads you to a summit. Whether it is the highest one depends on the landscape.
:::

:::deep

## Why does the rule hold? The exchange {#exchange}

A proof for greedy algorithms usually runs like this. Take **any** best solution. If it begins differently from the greedy one, exchange its first decision for the greedy one. Show that the solution does not get worse by this. Repeat until both are equal.

For the meetings: let the best solution begin with meeting X, and let G be the meeting that ends earliest. G ends no later than X, so everything that came after X also fits after G. The exchange costs nothing, so a best solution beginning with G exists.

## Greedy algorithms you already know {#known}

**Dijkstra** is greedy: it finally settles the nearest open node. The proof needs weights that are not negative, and that is exactly why it fails with negative ones. **Huffman coding**, part of ZIP and JPEG, repeatedly joins the two rarest symbols. **Kruskal's algorithm** connects all the places with the shortest total length of cable by always taking the shortest cable that does not close a circle.

## Good enough {#approximation}

For some problems no fast exact algorithm is known. There a greedy rule often gives a useful approximation. If you pack parcels into boxes by placing the largest first into the first box with enough space, you never need more than about 22 % more boxes than the optimum, plus one. Say clearly in the code that it is an approximation.
:::

## Example: one room, many meetings {#meetings}

The goal is the largest **number** of meetings that do not overlap. Which rule is right?

| Rule                        | Why it fails                                             |
| --------------------------- | -------------------------------------------------------- |
| The one that starts first   | It may last the whole day                                |
| The shortest one            | It may lie across the border of two others               |
| The one that **ends first** | Right: it leaves the most time for the rest              |

```js title="meetings.js" runnable
function chooseMeetings(meetings) {
  const chosen = [];
  let free = -Infinity;

  for (const meeting of meetings.toSorted((a, b) => a.end - b.end)) {
    if (meeting.start >= free) {
      chosen.push(meeting.name);
      free = meeting.end;
    }
  }
  return chosen;
}

const requests = [
  { name: "Workshop", start: 9, end: 17 },
  { name: "Standup", start: 9, end: 10 },
  { name: "Review", start: 10, end: 12 },
  { name: "Interview", start: 11, end: 13 },
  { name: "Planning", start: 13, end: 15 },
];

console.log(chooseMeetings(requests).join(", ")); // Standup, Review, Planning
```

Almost all greedy algorithms look like this: **sort by the right criterion, then one pass.** The sorting determines the cost, O(n log n).

## Example: refuel as late as possible {#refuel}

A car gets 400 km on one tank. At which stations should it stop so that it stops as rarely as possible? The rule: drive to the **last station you can still reach**.

```js title="refuel.js" runnable
function refuelStops(stations, range, goal) {
  const points = [...stations, goal];
  const stops = [];
  let lastFull = 0;

  for (let i = 0; i < points.length; i += 1) {
    if (points[i] - lastFull <= range) continue;
    const previous = points[i - 1] ?? 0;
    if (points[i] - previous > range) return null;
    stops.push(previous);
    lastFull = previous;
  }
  return stops;
}

console.log(refuelStops([150, 300, 420, 600], 400, 900).join(", ")); // 300, 600
console.log(refuelStops([100], 400, 900)); // null
```

Stopping earlier is never an advantage, because from a later station you always get at least as far.

## Looking for a counterexample {#counterexample}

Before you trust a rule, try to break it. Small cases are enough, and the computer can look for them: compare the greedy solution with a slow but certain one.

```js title="compare.js" runnable
function greedy(coins, amount) {
  let count = 0;
  for (const coin of coins.toSorted((a, b) => b - a)) {
    count += Math.floor(amount / coin);
    amount %= coin;
  }
  return count;
}

function certain(coins, amount) {
  const fewest = [0];
  for (let sum = 1; sum <= amount; sum += 1) {
    const options = coins.filter((c) => c <= sum).map((c) => fewest[sum - c] + 1);
    fewest[sum] = Math.min(...options);
  }
  return fewest[amount];
}

function firstMistake(coins) {
  for (let amount = 1; amount <= 200; amount += 1) {
    if (greedy(coins, amount) !== certain(coins, amount)) return amount;
  }
  return "none";
}

console.log(firstMistake([1, 2, 5, 10, 20, 50])); // none
console.log(firstMistake([1, 3, 4])); // 6
console.log(firstMistake([1, 10, 25])); // 30
```

If no counterexample turns up, the rule is not yet proved. But if there is one, you have saved yourself the proof.

## Greedy or dynamic programming? {#compare}

|                  | Greedy                           | Dynamic programming               |
| ---------------- | -------------------------------- | --------------------------------- |
| Decision         | Immediately and finally          | After comparing all the options   |
| Remembers        | Almost nothing                   | The results of all subproblems    |
| Cost             | Usually O(n log n)               | Number of states times options    |
| Always right?    | Only if the rule can be proved   | Yes, if the rule covers all cases |

A good example of the border is the knapsack. If you may take **parts** of an item, such as flour or sand, greedy is right: take the most valuable per kilogram first. If you may only take **whole** items, it can fail, and you need DP.

## Common mistakes {#mistakes}

:::mistake[Trusting the first plausible rule]
"The shortest meeting first" sounds sensible and is wrong. Look for a counterexample before you write the code.
:::

:::mistake[Sorting by the wrong criterion]
The algorithm is often right, and only `a.start` stands where `a.end` should be. The tests with three meetings still pass.
:::

:::mistake[sort without a comparison function]
`[10, 9, 2].sort()` gives `[10, 2, 9]`, because the numbers are compared as text.
:::

:::mistake[Selling an approximation as the optimum]
A greedy approximation can be the right choice. But whoever calls the function must know about it.
:::

## Practice {#practice}

::exercise{slug="greedy-most-meetings"}

::exercise{slug="greedy-predict-change"}

::exercise{slug="greedy-fix-boats"}

::exercise{slug="greedy-complete-selection"}

::exercise{slug="greedy-when-right"}

::exercise{slug="greedy-fewest-rooms"}

## Check your knowledge {#check}

::knowledge-check
