---
title: Recursion
summary: A recursive function solves a problem by calling itself with a smaller version of it. This lesson shows how to design such functions safely, why they fit nested data so well, and when a loop is the better choice.
objectives:
  - Identify the base case and the recursive step of a problem
  - Follow the calls of a recursive function down and back up
  - Process nested data such as folders, menus and comments
  - Avoid endless recursion and repeated work
---

## Why recursion matters {#why}

Some data contains itself. A folder contains folders, a comment has replies that have replies, a menu has submenus. You do not know in advance how deep it goes, so you cannot write the right number of nested loops. A function that calls itself adapts to any depth, often with surprisingly few lines.

:::beginner
Imagine you are standing in a queue and want to know your position. You ask the person in front of you. They do not know either, so they ask the next person. The question travels to the front, where somebody says "I am number 1". The answer comes back, and each person adds one.

Recursion works in the same way. A function passes on a slightly smaller problem, until the problem is so small that the answer is obvious:

```js runnable
function countdown(n) {
  if (n === 0) {
    console.log("Go"); // Go
    return;
  }
  countdown(n - 1);
}

countdown(3);
```

Every recursive function has two parts:

- The **base case** is the smallest problem, which is answered directly. Here it is `n === 0`.
- The **recursive step** makes the problem smaller and calls the function again. Here it is `countdown(n - 1)`.

Without a base case the function would call itself forever. Without a smaller problem it would never reach the base case.
:::

:::deep

## Every call has its own variables {#frames}

Each call creates a new execution context with its own parameters. The calls wait on the stack until the base case returns, and then finish in reverse order. Code before the recursive call runs on the way down, and code after it on the way back up:

```js runnable
const steps = [];

function visit(n) {
  if (n === 0) return;
  steps.push(`down ${n}`);
  visit(n - 1);
  steps.push(`up ${n}`);
}

visit(2);
console.log(steps.join(", ")); // down 2, down 1, up 1, up 2
```

## Depth and the stack {#depth}

The depth of the recursion is limited by the stack, usually to somewhere around ten thousand simple calls. For a tree with a few dozen levels that is no concern. For a list with a hundred thousand elements, recursion element by element fails. You can replace the call stack with an array of your own, which lives on the heap:

```js runnable
function sumTree(root) {
  const open = [root];
  let sum = 0;
  while (open.length > 0) {
    const node = open.pop();
    sum += node.value;
    open.push(...(node.children ?? []));
  }
  return sum;
}

const tree = { value: 1, children: [{ value: 2 }, { value: 3, children: [{ value: 4 }] }] };
console.log(sumTree(tree)); // 10
```

## Repeated work {#memoization}

A function that calls itself twice can solve the same small problem many times. The well-known example is the Fibonacci sequence. Storing finished results, called **memoization**, changes the effort from exponential to linear:

```js runnable
let calls = 0;

function slow(n) {
  calls++;
  return n < 2 ? n : slow(n - 1) + slow(n - 2);
}

console.log(slow(20)); // 6765
console.log(calls); // 21891

const known = new Map();
function fast(n) {
  if (n < 2) return n;
  if (!known.has(n)) known.set(n, fast(n - 1) + fast(n - 2));
  return known.get(n);
}

console.log(fast(80)); // 23416728348467684
```

The last value is already larger than `Number.MAX_SAFE_INTEGER`, so it is only the nearest number that can be represented. Exact results of this size need `BigInt`.
:::

Here you can see both ways, down to the base case and back up with the results:

::visualization{id="recursion"}

## A recipe {#recipe}

Answer three questions before you write any code:

1. **What is the smallest case**, and what is its answer?
2. **How does the problem get smaller?** Each call must come closer to the smallest case.
3. **If the smaller problem were already solved**, how would you get the full answer from it?

The third question is the important one. Trust that the function works for the smaller problem, and only think about one step. For the sum of a list:

```js runnable
function sum(list) {
  if (list.length === 0) return 0; // 1. smallest case
  const [first, ...rest] = list; // 2. the rest is smaller
  return first + sum(rest); // 3. combine
}

console.log(sum([4, 7, 1])); // 12
```

The calls unfold like this:

```text
sum([4, 7, 1])
4 + sum([7, 1])
4 + (7 + sum([1]))
4 + (7 + (1 + sum([])))
4 + (7 + (1 + 0))
12
```

For a flat list like this a loop would be better. The example only shows the pattern.

## Nested data {#nested}

This is where recursion is at home. A folder contains files and other folders:

```js title="files.js" runnable
const folder = {
  name: "project",
  items: [
    { name: "index.js", size: 10 },
    { name: "images", items: [{ name: "logo.svg", size: 4 }, { name: "icons", items: [] }] },
    { name: "style.css", size: 6 },
  ],
};

function listFiles(node) {
  if (!node.items) return [node.name];
  return node.items.flatMap((item) => listFiles(item));
}

console.log(listFiles(folder).join(", ")); // index.js, logo.svg, style.css
```

The function does not mention how deep the structure is. A file is the base case. For a folder it asks itself about every item and joins the answers.

## Recursion or loop? {#choice}

| Situation                                        | Usually better |
| ------------------------------------------------ | -------------- |
| Going through a flat list, counting, adding up   | Loop           |
| Trees, nested objects, the DOM                   | Recursion      |
| Trying out all possibilities                     | Recursion      |
| Very deep structures, over several thousand levels | Loop with your own stack |

Everything that can be written recursively can also be written with a loop, and the other way round. Choose the version that a reader understands faster.

## Real-world use {#uses}

```js title="comments.js" runnable
const comments = [
  { text: "Great article", replies: [{ text: "I agree", replies: [{ text: "Me too", replies: [] }] }] },
  { text: "Question", replies: [] },
];

function render(list, depth = 0) {
  return list.flatMap((comment) => [
    "-".repeat(depth) + comment.text,
    ...render(comment.replies, depth + 1),
  ]);
}

console.log(render(comments).join(" | ")); // Great article | -I agree | --Me too | Question
```

The additional parameter `depth` carries information downwards. Its default value keeps the first call simple.

## Common mistakes {#mistakes}

:::mistake[Missing or unreachable base case]
`n === 0` is never true if you start with `2.5` or `-1` and subtract 1. Use `n <= 0` if such values are possible.
:::

:::mistake[Forgetting to return the result of the inner call]
Writing `find(child)` instead of `return find(child)` calculates the answer and drops it. The outer call then returns `undefined`.
:::

:::mistake[Changing shared data on the way]
If all calls push into one array outside the function, a second run begins with the old contents. Return results, or create the array in the first call.
:::

:::mistake[Circular data]
If an object refers back to one of its parents, the recursion never ends. Remember the visited objects in a `Set`.
:::

## Practice {#practice}

::exercise{slug="recursion-total-size"}

::exercise{slug="recursion-predict-order"}

::exercise{slug="recursion-fix-search"}

::exercise{slug="recursion-complete-power"}

::exercise{slug="recursion-when-useful"}

::exercise{slug="recursion-flatten"}

## Check your knowledge {#check}

::knowledge-check
