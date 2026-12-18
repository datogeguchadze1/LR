---
title: Objects
summary: An object groups values that belong together and gives each of them a name. This lesson covers creating, reading and changing objects, going through their properties, and the rules that decide what a property may do.
objectives:
  - Create objects and read, change, add and delete properties
  - Choose between dot and bracket notation
  - Go through an object with keys, values and entries
  - Check whether a property exists and handle missing data safely
---

## Why objects matter {#why}

A user has a name, an email address and an age. You could store these in three variables, but for a hundred users that becomes three hundred variables. An object keeps the related values together, so that you can pass them around as one thing. Almost all data that a JavaScript program exchanges with a server has this form.

:::beginner
You write an object in braces. Each entry consists of a name, a colon and a value. The name is called the **key**, and key and value together form a **property**.

```js title="user.js" runnable
const user = {
  name: "Ana",
  age: 24,
  isActive: true,
};

console.log(user.name); // Ana
console.log(user.age); // 24
```

With a dot and the name you read a property. With `=` you change it, or add a new one:

```js runnable
const user = { name: "Ana", age: 24 };

user.age = 25;
user.city = "Tbilisi";

console.log(user.age); // 25
console.log(user.city); // Tbilisi
console.log(user.email); // undefined
```

Reading a property that does not exist gives `undefined`, not an error.

An array is a list, in which the order counts. An object is a description, in which the name counts. Use an array for "many of the same", and an object for "one thing with several characteristics". Both are often combined: an array of users, each of which is an object.
:::

:::deep

## Property descriptors {#descriptors}

A property consists of more than a value. It has three further attributes:

- `writable`: may the value be changed?
- `enumerable`: does it appear in `Object.keys`, in spread and in `for...in`?
- `configurable`: may the property be deleted or its attributes changed?

Properties created in the usual way have `true` for all three. `Object.defineProperty` uses `false` unless you say otherwise.

```js runnable
const product = { price: 20 };
Object.defineProperty(product, "id", { value: 7 });

console.log(product.id); // 7
console.log(Object.keys(product).join()); // price
console.log(Object.getOwnPropertyDescriptor(product, "id").writable); // false
```

`Object.freeze` makes all existing properties read-only and prevents new ones. `Object.seal` prevents adding and deleting, but still allows changes.

## Getters and setters {#accessors}

An **accessor property** has functions instead of a stored value. From outside it looks like an ordinary property:

```js runnable
const rectangle = {
  width: 4,
  height: 3,
  get area() {
    return this.width * this.height;
  },
};

rectangle.width = 10;
console.log(rectangle.area); // 30
```

Because the value is calculated on every access, it can never be out of date.

## The order of keys {#order}

The order in which an object lists its keys is defined: first whole numbers in ascending order, then strings in the order in which they were added, then symbols.

```js runnable
const mixed = { b: 1, 2: 1, a: 1, 1: 1 };
console.log(Object.keys(mixed).join(" ")); // 1 2 b a
```

If you need the insertion order for numeric keys, use a `Map`.
:::

## Dot or brackets {#notation}

The dot needs a fixed name that you know while writing. Brackets accept any expression, for example a variable:

```js runnable
const prices = { tea: 4, coffee: 6, "green tea": 5 };
const choice = "coffee";

console.log(prices.tea); // 4
console.log(prices[choice]); // 6
console.log(prices["green tea"]); // 5
console.log(prices.choice); // undefined
```

`prices.choice` looks for a property with the name "choice". `prices[choice]` first replaces the variable by its value. Names with spaces or hyphens always need brackets.

## Short forms when creating {#short-forms}

```js runnable
const name = "Mug";
const price = 12;
const field = "color";

const product = {
  name, // the same as name: name
  price,
  [field]: "blue", // the key comes from a variable
  describe() {
    return `${this.name}, ${this.color}`;
  },
};

console.log(product.describe()); // Mug, blue
```

## Going through an object {#iterating}

Three functions turn an object into an array:

| Call                     | Result for `{ tea: 4, coffee: 6 }`  |
| ------------------------ | ----------------------------------- |
| `Object.keys(object)`    | `["tea", "coffee"]`                 |
| `Object.values(object)`  | `[4, 6]`                            |
| `Object.entries(object)` | `[["tea", 4], ["coffee", 6]]`       |

```js runnable
const prices = { tea: 4, coffee: 6 };

for (const [name, price] of Object.entries(prices)) {
  console.log(`${name}: ${price}`); // tea: 4, then coffee: 6
}

const doubled = Object.fromEntries(
  Object.entries(prices).map(([name, price]) => [name, price * 2]),
);
console.log(doubled.coffee); // 12
```

`Object.fromEntries` is the way back. The combination of the two works like `map` for objects.

## Does the property exist? {#existence}

| Question                                              | Code                       |
| ----------------------------------------------------- | -------------------------- |
| Does the object itself have this property?            | `Object.hasOwn(user, "age")` |
| Is it available at all, even if inherited?            | `"age" in user`            |
| Is the value something other than `null` or `undefined`? | `user.age != null`      |

For nested data use `?.` for reading and `??` for a replacement value:

```js runnable
const order = { customer: { name: "Luka" } };

console.log(order.customer?.address?.city ?? "unknown"); // unknown
console.log(order.customer?.name ?? "unknown"); // Luka
```

## Removing a property {#removing}

`delete user.age` removes a property from the object. To get a copy without it and leave the original alone, use destructuring:

```js runnable
const user = { name: "Ana", password: "secret", age: 24 };
const { password, ...publicUser } = user;

console.log(Object.keys(publicUser).join(", ")); // name, age
console.log(Object.keys(user).length); // 3
```

## Real-world use {#uses}

An object is often used as a table in which you look things up. It replaces long chains of `if` and collects results while counting:

```js title="statistics.js" runnable
const orders = [
  { status: "paid", total: 20 },
  { status: "open", total: 35 },
  { status: "paid", total: 10 },
];

const totals = {};
for (const { status, total } of orders) {
  totals[status] = (totals[status] ?? 0) + total;
}

console.log(totals.paid); // 30
console.log(totals.open); // 35
```

On the first occurrence of a status its entry is `undefined`, so `?? 0` supplies the starting value.

If the keys come from users, a `Map` is safer than an object. Names such as `constructor` already exist on every ordinary object through inheritance.

## Common mistakes {#mistakes}

:::mistake[Using the dot with a variable]
`object.key` looks for the property "key". If `key` is a variable, write `object[key]`.
:::

:::mistake[Looping over an object with for...of]
`for (const x of user)` throws a `TypeError`, because ordinary objects are not iterable. Loop over `Object.entries(user)`.
:::

:::mistake[Printing an object as text]
`"User: " + user` gives `User: [object Object]`. Use `console.log("User:", user)` or `JSON.stringify(user)`.
:::

:::mistake[Checking existence by truthiness]
`if (product.stock)` is also false when the stock is `0`. Ask for what you mean: `Object.hasOwn(product, "stock")` or `product.stock > 0`.
:::

## Practice {#practice}

::exercise{slug="objects-count-words"}

::exercise{slug="objects-predict-access"}

::exercise{slug="objects-fix-dynamic-key"}

::exercise{slug="objects-complete-entries"}

::exercise{slug="objects-missing-data"}

::exercise{slug="objects-pick"}

## Check your knowledge {#check}

::knowledge-check
