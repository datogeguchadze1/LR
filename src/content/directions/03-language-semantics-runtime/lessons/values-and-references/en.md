---
title: Values and References
summary: Copying a number gives you a second number. Copying an object variable gives you a second name for the same object. This lesson explains the difference, and how to copy, compare and update data without changing it by accident.
objectives:
  - Explain what is copied when you assign or pass a primitive and an object
  - Tell a shallow copy from a deep copy and choose the right one
  - Compare objects by identity and by contents
  - Update nested data without changing the original
---

## Why this matters {#why}

You change a setting in one place, and something changes in a completely different part of the program. You compare two objects that look the same, and JavaScript says they are different. Both surprises have the same cause: a variable does not contain an object, it only refers to one. User interface libraries such as React depend on this difference to decide what to redraw.

:::beginner
Numbers, strings and booleans are simple values. When you assign one to another variable, the new variable gets its own copy:

```js runnable
let a = 5;
let b = a;
b = 10;

console.log(a); // 5
console.log(b); // 10
```

Objects and arrays work differently. Imagine a house and a piece of paper with its address. The variable holds the paper, not the house. When you assign the variable, you copy the address, and both papers lead to the same house:

```js runnable
const first = { color: "white" };
const second = first;
second.color = "green";

console.log(first.color); // green
console.log(first === second); // true
```

There is only one object here. Painting the house through `second` is visible through `first`.

If you want a separate object, create a new one and copy the properties into it. The three dots do exactly that:

```js runnable
const original = { color: "white", rooms: 3 };
const copy = { ...original };
copy.color = "green";

console.log(original.color); // white
console.log(copy.rooms); // 3
```
:::

:::deep

## Everything is passed by value {#by-value}

JavaScript always copies the value of a variable. For objects, that value is a reference. A function therefore receives a copy of the reference. It can change the object, but it cannot make the caller's variable refer to something else.

```js runnable
function rename(user) {
  user.name = "Changed";
}

function replace(user) {
  user = { name: "Replaced" };
  return user;
}

const person = { name: "Ana" };
rename(person);
console.log(person.name); // Changed

replace(person);
console.log(person.name); // Changed
```

Languages with true pass-by-reference would print `Replaced` at the end. The accurate name for the behaviour in JavaScript is **call by sharing**.

## Identity {#identity}

`===` on objects compares references, so it answers one question: are these the same object? The same rule applies in `includes`, `indexOf`, and for the keys of `Map` and `Set`.

```js runnable
const tag = { id: 1 };
const tags = [tag, { id: 2 }];

console.log(tags.includes(tag)); // true
console.log(tags.includes({ id: 2 })); // false
console.log(tags.some((t) => t.id === 2)); // true
console.log(new Set([{ id: 1 }, { id: 1 }]).size); // 2
```

Strings are primitives and are compared by their contents, no matter how they were created.

## What structuredClone can copy {#structured-clone}

`structuredClone` copies nested data, including `Date`, `Map`, `Set`, typed arrays and circular references. It cannot copy functions or DOM nodes and throws a `DataCloneError` for them. Instances of your own classes come back as plain objects without their methods.

```js runnable
const event = { title: "Meeting", date: new Date(0), tags: new Set(["work"]) };
const viaJson = JSON.parse(JSON.stringify(event));
const cloned = structuredClone(event);

console.log(typeof viaJson.date); // string
console.log(cloned.date instanceof Date); // true
console.log(cloned.tags.has("work")); // true
```

The older trick with JSON turns the date into text and the set into an empty object.
:::

This picture shows what the variables really contain:

::visualization{id="heap-stack"}

## Shallow and deep copies {#copies}

Spread and `slice` copy only the first level. This is called a **shallow copy**. Nested objects are still shared:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi" } };
const shallow = { ...user };

shallow.name = "Nino";
shallow.address.city = "Batumi";

console.log(user.name); // Ana
console.log(user.address.city); // Batumi
```

The name is independent, but the address is the same object in both. A **deep copy** duplicates every level:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi" } };
const deep = structuredClone(user);

deep.address.city = "Batumi";

console.log(user.address.city); // Tbilisi
```

| You need                                | Use                          |
| --------------------------------------- | ---------------------------- |
| A new array or object, one level        | `[...list]`, `{ ...object }` |
| A completely independent copy of data   | `structuredClone(value)`     |
| To change one part and keep the rest    | A copy along the path        |

## Updating without changing the original {#immutable-updates}

Often you want a new version of some data while the old one stays as it was. Copy every level on the way to the change, and reuse the rest:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi", zip: "0105" } };

const moved = {
  ...user,
  address: { ...user.address, city: "Batumi" },
};

console.log(user.address.city); // Tbilisi
console.log(moved.address.city); // Batumi
console.log(moved.address.zip); // 0105
```

The order matters. Properties written after the spread replace the copied ones.

For arrays, `map` replaces one element and `filter` removes one, and both return a new array.

## Real-world use {#uses}

```js title="cart.js" runnable
const cart = [
  { id: 1, name: "Tea", quantity: 1 },
  { id: 2, name: "Mug", quantity: 2 },
];

function setQuantity(items, id, quantity) {
  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
}

const updated = setQuantity(cart, 2, 5);

console.log(cart[1].quantity); // 2
console.log(updated[1].quantity); // 5
console.log(updated[0] === cart[0]); // true
```

The unchanged item is reused, so a program can compare `updated[0] === cart[0]` and know immediately that nothing has to be redrawn there.

## Common mistakes {#mistakes}

:::mistake[Comparing objects with ===]
`{ a: 1 } === { a: 1 }` is `false`, because there are two objects. Compare the properties that matter, for example `x.id === y.id`.
:::

:::mistake[Trusting spread with nested data]
After `{ ...user }` the nested address is still shared. Copy it as well, or use `structuredClone`.
:::

:::mistake[Filling an array with one object]
`Array(3).fill({ done: false })` contains the same object three times. Use `Array.from({ length: 3 }, () => ({ done: false }))`.
:::

:::mistake[Believing that freeze works in depth]
`Object.freeze(config)` protects only the first level. `config.server.port = 1` still works if `server` is an object of its own.
:::

## Practice {#practice}

::exercise{slug="references-update-item"}

::exercise{slug="references-predict-copy"}

::exercise{slug="references-fix-defaults"}

::exercise{slug="references-complete-update"}

::exercise{slug="references-independent-copy"}

::exercise{slug="references-same-contents"}

## Check your knowledge {#check}

::knowledge-check
