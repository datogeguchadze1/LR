---
title: Map and Set
summary: A Map connects any kind of key with a value. A Set holds each value only once. This lesson shows what they do better than objects and arrays, and how they make searching, counting and grouping fast and simple.
objectives:
  - Store and read data with Map, using any type of key
  - Remove duplicates and test membership with Set
  - Choose between object, Map, array and Set
  - Use collections to avoid slow nested loops
---

## Why this matters {#why}

Objects and arrays can do almost everything, but not everything equally well. An object turns every key into text and inherits names you never added. An array has to look through its elements one by one to find something. `Map` and `Set` were made for exactly these tasks: looking things up, and remembering what you have already seen.

:::beginner
A **Set** is a bag in which every item can exist only once. If you put the same thing in again, nothing happens:

```js runnable
const visitors = new Set();
visitors.add("Ana");
visitors.add("Luka");
visitors.add("Ana");

console.log(visitors.size); // 2
console.log(visitors.has("Luka")); // true
```

That makes removing duplicates from an array very short:

```js runnable
const numbers = [3, 1, 3, 2, 1];
const unique = [...new Set(numbers)];

console.log(unique.join(", ")); // 3, 1, 2
```

A **Map** is a table with two columns. On the left is the key, on the right the value:

```js runnable
const stock = new Map();
stock.set("tea", 12);
stock.set("coffee", 5);
stock.set("tea", 11);

console.log(stock.get("tea")); // 11
console.log(stock.has("milk")); // false
console.log(stock.size); // 2
```

You write with `set`, read with `get` and ask with `has`. A key occurs only once, so the second `set("tea", ...)` replaces the first value.
:::

:::deep

## How keys are compared {#same-value-zero}

`Map` and `Set` use an algorithm called **SameValueZero**. It works like `===`, with one exception: `NaN` is equal to itself. Objects are compared by identity, so two objects with the same contents are two different keys.

```js runnable
const set = new Set([NaN, NaN, 0, -0]);
console.log(set.size); // 2

const map = new Map();
map.set({ id: 1 }, "first");
console.log(map.get({ id: 1 })); // undefined

const key = { id: 1 };
map.set(key, "second");
console.log(map.get(key)); // second
```

For composite keys people often build a text, such as `${x},${y}`. Make sure that the separator cannot occur in the parts.

## The cost of a lookup {#cost}

The specification demands that access takes, on average, less than linear time. Engines use hash tables, so `has`, `get`, `set` and `delete` take about the same time for ten entries as for a million. `array.includes` has to compare the elements one after another. In a loop this difference multiplies: searching an array of length n for m values takes n times m steps, while with a `Set` it is n plus m.

## Changes during iteration {#live-iteration}

The iterators of `Map` and `Set` are live. Entries that are added during the loop are visited too, and deleted ones are skipped. Deleting the current entry is safe. Adding a new entry in every pass produces an endless loop.

```js runnable
const queue = new Set([1]);
const visited = [];

for (const n of queue) {
  visited.push(n);
  if (n < 4) queue.add(n + 1);
}

console.log(visited.join(" ")); // 1 2 3 4
```
:::

## Working with a Map {#map}

You can create a `Map` from a list of pairs and go through it directly with `for...of`:

```js runnable
const prices = new Map([
  ["tea", 4],
  ["coffee", 6],
]);

for (const [name, price] of prices) {
  console.log(`${name} costs ${price}`); // tea costs 4, then coffee costs 6
}

console.log([...prices.keys()].join(", ")); // tea, coffee
prices.delete("tea");
console.log(prices.size); // 1
```

A `Map` keeps the order in which the keys were added. Its keys can be of any type, including numbers and objects.

## Object or Map? {#object-or-map}

| Property                         | Object                                | `Map`                        |
| -------------------------------- | ------------------------------------- | ---------------------------- |
| Types of keys                    | Text and symbols                      | Everything                   |
| Number of entries                | `Object.keys(o).length`               | `map.size`                   |
| Order                            | Numeric keys first                    | Always the order of insertion |
| Names that already exist         | `toString` and others by inheritance  | None                         |
| `JSON.stringify`                 | Works directly                        | Needs a conversion           |
| Best for                         | Records with known fields             | Tables with changing keys    |

A rule of thumb: if you write the names of the keys in your code, use an object. If the keys come from data, use a `Map`.

```js runnable
const map = new Map([["a", 1]]);

const object = Object.fromEntries(map);
console.log(JSON.stringify(object)); // {"a":1}
console.log(new Map(Object.entries(object)).get("a")); // 1
```

## Working with a Set {#set}

Combinations of two sets used to need a `filter`. Current environments have methods for this:

```js runnable
const frontend = new Set(["Ana", "Luka"]);
const backend = new Set(["Luka", "Nino"]);

const both = [...frontend].filter((name) => backend.has(name));
const all = new Set([...frontend, ...backend]);

console.log(both.join(", ")); // Luka
console.log(all.size); // 3
```

The newer form is `frontend.intersection(backend)` and `frontend.union(backend)`. There is also `difference`, `isSubsetOf` and others.

## Avoiding slow loops {#performance}

Suppose you want to add the customer's name to every order. With `customers.find(...)` inside the loop, the whole list of customers is searched for each order. With a `Map` you build the table once and then look up directly:

```js title="join.js" runnable
const customers = [
  { id: 7, name: "Ana" },
  { id: 9, name: "Luka" },
];
const orders = [
  { customerId: 9, total: 20 },
  { customerId: 7, total: 35 },
];

const byId = new Map(customers.map((customer) => [customer.id, customer]));

const lines = orders.map((order) => `${byId.get(order.customerId).name}: ${order.total}`);
console.log(lines.join(" | ")); // Luka: 20 | Ana: 35
```

With 10,000 orders and 10,000 customers, this replaces up to 100 million comparisons by about 20,000 steps.

## Real-world use {#uses}

Counting and grouping are the classic tasks for a `Map`:

```js title="grouping.js" runnable
const words = ["tea", "milk", "tea", "sugar", "milk", "tea"];

const counts = new Map();
for (const word of words) {
  counts.set(word, (counts.get(word) ?? 0) + 1);
}

const ranking = [...counts].sort((a, b) => b[1] - a[1]);
console.log(ranking[0].join(": ")); // tea: 3
```

## Common mistakes {#mistakes}

:::mistake[Writing to a Map like an object]
`map["tea"] = 4` creates an ordinary property on the object and no entry. `map.get("tea")` stays `undefined`. Always use `set` and `get`.
:::

:::mistake[Using an equal-looking object as a key]
`map.get({ id: 1 })` never finds anything, because the object in the parentheses is new. Use `id` as the key.
:::

:::mistake[Converting a Map directly to JSON]
`JSON.stringify(new Map([["a", 1]]))` gives `{}`. Convert it first with `Object.fromEntries(map)` or `[...map]`.
:::

:::mistake[Removing duplicate objects with a Set]
`new Set(users)` only removes references to the same object. For equal contents use a `Map` with the `id` as the key.
:::

## Practice {#practice}

::exercise{slug="maps-group-by"}

::exercise{slug="maps-predict-keys"}

::exercise{slug="maps-fix-duplicates"}

::exercise{slug="maps-complete-count"}

::exercise{slug="maps-choose-structure"}

::exercise{slug="maps-tag-index"}

## Check your knowledge {#check}

::knowledge-check
