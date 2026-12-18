---
title: Arrays
summary: An array keeps many values in order under one name. This lesson covers reading and changing arrays, the methods that replace most loops, and the difference between changing an array and creating a new one.
objectives:
  - Create arrays, read their elements and add or remove values
  - Use map, filter, find and reduce instead of writing every loop by hand
  - Tell which methods change the original array and which return a new one
  - Copy arrays and sort numbers correctly
---

## Why arrays matter {#why}

Programs rarely work with a single value. A cart holds products, a chat holds messages, and a search returns results. An **array** is an ordered list that stores any number of values under one name, so that the same code works for three items or three thousand.

:::beginner
You write an array with square brackets and separate the values with commas. Each value is called an **element**. Every element has a position, the **index**, and counting starts at 0.

```js title="shopping.js" runnable
const list = ["bread", "milk", "tea"];

console.log(list[0]); // bread
console.log(list[2]); // tea
console.log(list.length); // 3
```

The first element is at index 0, so the last one is at `length - 1`. Reading an index that does not exist gives `undefined`, not an error.

Use `push` to add an element at the end, and `pop` to remove the last one:

```js runnable
const queue = ["Nino"];
queue.push("Giorgi");
queue.push("Ana");
console.log(queue.length); // 3

const last = queue.pop();
console.log(last); // Ana
console.log(queue.length); // 2
```

The array was declared with `const` and still changed. `const` protects the name `queue`, not the contents of the array.
:::

:::deep

## Arrays are objects {#objects}

An array is an object whose property keys are indexes, plus a special `length` property that is always greater than the highest index. A variable holds a reference to that object. Assigning an array to another variable copies the reference, not the elements.

```js runnable
const original = [1, 2, 3];
const same = original;
const copy = [...original];

same.push(4);

console.log(original.length); // 4
console.log(copy.length); // 3
console.log(original === same); // true
console.log([1] === [1]); // false
```

The spread syntax `[...original]` creates a **shallow** copy. The elements are copied, but if an element is itself an object, both arrays refer to the same object. `structuredClone(original)` makes a deep copy of plain data.

## The cost of common operations {#cost}

Adding and removing at the end (`push`, `pop`) does not depend on the size of the array. Adding and removing at the start (`unshift`, `shift`) moves all other elements to new positions, so it takes longer the larger the array is. `includes` and `indexOf` check one element after another. If you search the same large collection many times, a `Set` is a better choice.

## Holes {#holes}

Writing far beyond the end creates empty positions. Methods such as `forEach` and `map` skip them, while `for...of` reads them as `undefined`. Avoid creating them.

```js runnable
const sparse = ["a"];
sparse[3] = "d";

console.log(sparse.length); // 4
console.log(1 in sparse); // false
console.log(sparse.filter(() => true).length); // 2
```
:::

## Reading and searching {#reading}

| Code                     | Result                                              |
| ------------------------ | --------------------------------------------------- |
| `list[i]`                | The element at index `i`                            |
| `list.at(-1)`            | The last element                                    |
| `list.includes(value)`   | `true` if the value is in the array                 |
| `list.indexOf(value)`    | The index of the value, or `-1`                     |
| `list.find(test)`        | The first element that passes the test, or `undefined` |
| `list.some(test)`        | `true` if at least one element passes               |
| `list.every(test)`       | `true` if all elements pass                         |
| `list.slice(start, end)` | A new array with a part of the original             |
| `list.join(text)`        | One string with the text between the elements       |

## Methods that take a function {#callbacks}

Many array methods receive a small function and call it once for every element. The short form with an arrow is the usual way to write it: `(n) => n * 2` means "take `n` and return `n * 2`".

`map` creates a new array of the same length by transforming every element. `filter` creates a new array with only the elements that pass a test.

```js runnable
const prices = [10, 25, 40];

const withDelivery = prices.map((price) => price + 5);
const cheap = prices.filter((price) => price < 30);

console.log(withDelivery.join(", ")); // 15, 30, 45
console.log(cheap.join(", ")); // 10, 25
console.log(prices.length); // 3
```

They can be chained, because each one returns an array:

```js runnable
const people = [
  { name: "Ana", age: 17 },
  { name: "Luka", age: 24 },
  { name: "Mariam", age: 31 },
];

const adults = people.filter((person) => person.age >= 18).map((person) => person.name);

console.log(adults.join(", ")); // Luka, Mariam
```

`reduce` combines all elements into one value. Its function receives the result so far and the next element. The second argument of `reduce`, here `0`, is the starting value.

```js runnable
const amounts = [12, 30, 8];
const total = amounts.reduce((sum, amount) => sum + amount, 0);

console.log(total); // 50
```

Always pass the starting value. Without it, `reduce` throws a `TypeError` for an empty array.

## Changing or creating {#mutation}

Some methods change the array they are called on. Others leave it alone and return a new one. Mixing them up is one of the most common sources of bugs.

| Changes the original              | Returns a new array                       |
| --------------------------------- | ----------------------------------------- |
| `push`, `pop`, `shift`, `unshift` | `concat`, `slice`, `[...list, value]`     |
| `splice`                          | `filter`, `toSpliced`                     |
| `sort`, `reverse`                 | `toSorted`, `toReversed`                  |
| `list[i] = value`                 | `map`, `with(i, value)`                   |

If a function receives an array from someone else, do not change it. Return a new array, so that the caller is not surprised.

## Sorting {#sorting}

Without an argument, `sort` converts the elements to text and compares them letter by letter. For numbers that gives a wrong order. Pass a function that returns a negative number when `a` comes first and a positive one when `b` comes first.

```js runnable
const numbers = [10, 9, 1];

console.log([...numbers].sort().join(", ")); // 1, 10, 9
console.log([...numbers].sort((a, b) => a - b).join(", ")); // 1, 9, 10
console.log(numbers.join(", ")); // 10, 9, 1
```

`sort` changes the array, so the example sorts copies and `numbers` keeps its order.

## Real-world use {#uses}

```js title="search.js" runnable
const products = [
  { name: "Green tea", price: 12, inStock: true },
  { name: "Black tea", price: 9, inStock: true },
  { name: "Tea pot", price: 45, inStock: false },
  { name: "Coffee", price: 18, inStock: true },
];

const results = products
  .filter((product) => product.inStock)
  .filter((product) => product.name.toLowerCase().includes("tea"))
  .sort((a, b) => a.price - b.price)
  .map((product) => `${product.name} (${product.price})`);

console.log(results.join(", ")); // Black tea (9), Green tea (12)
```

Each step has one task and can be read like a sentence. Calling `sort` is safe here, because `filter` has already created a new array.

## Common mistakes {#mistakes}

:::mistake[Expecting an assignment to copy]
After `const backup = list;` there is still only one array with two names. Use `const backup = [...list];`.
:::

:::mistake[Forgetting return in a function with braces]
`list.map((n) => { n * 2 })` returns an array full of `undefined`. With braces you must write `return`. Without them the value is returned automatically.
:::

:::mistake[Using map only to run code]
`map` builds a new array from the returned values. If you do not need that array, use `for...of` or `forEach`.
:::

:::mistake[Storing the result of push]
`push` returns the new length, not the array. `const list2 = list.push(5)` puts a number into `list2`.
:::

:::mistake[Checking an array with if (list)]
An empty array is truthy. Write `list.length > 0` to find out whether it contains anything.
:::

## Practice {#practice}

::exercise{slug="arrays-affordable-names"}

::exercise{slug="arrays-predict-output"}

::exercise{slug="arrays-fix-mutation"}

::exercise{slug="arrays-complete-chain"}

::exercise{slug="arrays-which-mutate"}

::exercise{slug="arrays-average"}

## Check your knowledge {#check}

::knowledge-check
