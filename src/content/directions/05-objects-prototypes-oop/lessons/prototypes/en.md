---
title: Prototypes
summary: Every object can have a link to another object, its prototype. If a property is missing, JavaScript looks for it there. This lesson explains that search, how objects share methods, and what new really does.
objectives:
  - Explain how a property is found along the prototype chain
  - Create objects with a chosen prototype
  - Describe the four steps of the new operator
  - Tell own properties from inherited ones
---

## Why prototypes matter {#why}

You create an array and immediately have `map`, `filter` and `push`, although you never wrote them. You call `toString` on an object that contains no such function. Where do these methods come from? They belong to another object to which yours is linked. This mechanism carries the whole language, and classes are built on top of it.

:::beginner
Imagine a new colleague who is asked a question. If they know the answer, they give it. If not, they ask their mentor, who may ask their own mentor in turn. For the person asking it looks as if the colleague knew.

Objects do the same. Each has a link to another object, its **prototype**. If you ask for a property that the object does not have, JavaScript asks the prototype:

```js runnable
const animal = {
  describe() {
    return `I am ${this.name}`;
  },
};

const cat = Object.create(animal);
cat.name = "Tom";

console.log(cat.name); // Tom
console.log(cat.describe()); // I am Tom
```

`Object.create(animal)` creates a new, empty object whose prototype is `animal`. `cat` has no `describe` of its own, so the one from `animal` is used. `this` is still `cat`, because `cat` stands before the dot.

Many objects can have the same prototype. The method then exists only once and works for all of them.
:::

:::deep

## The internal slot {#slot}

The link is stored in the internal slot `[[Prototype]]`. You read it with `Object.getPrototypeOf(object)`. Do not confuse it with the property `prototype`, which only functions have. `Dog.prototype` is not the prototype of `Dog`. It is the object that becomes the prototype of everything created with `new Dog()`.

```js runnable
function Dog(name) {
  this.name = name;
}

const rex = new Dog("Rex");

console.log(Object.getPrototypeOf(rex) === Dog.prototype); // true
console.log(Object.getPrototypeOf(Dog) === Function.prototype); // true
console.log(Dog.prototype.constructor === Dog); // true
```

## Reading and writing are different {#read-write}

Reading walks up the chain. Writing normally creates a property on the object itself and **shadows** the inherited one:

```js runnable
const base = { color: "white", tags: [] };
const item = Object.create(base);

item.color = "red";
item.tags.push("new");

console.log(base.color); // white
console.log(base.tags.length); // 1
console.log(Object.hasOwn(item, "color")); // true
console.log(Object.hasOwn(item, "tags")); // false
```

`item.tags.push(...)` does not write to `item`. It reads the inherited array and changes it, so every object with this prototype sees the new element. Keep changeable data on the objects themselves, and only methods and constants on the prototype.

There are two exceptions for writing. If the chain contains a setter, the setter is called. If the inherited property is read-only, the assignment fails, with a `TypeError` in strict mode.

## Changing a prototype later {#set-prototype}

`Object.setPrototypeOf` can replace the link of an existing object. Engines optimise for stable prototypes, so this makes later accesses slower. Choose the prototype when you create the object.
:::

## The prototype chain {#chain}

A prototype is an object too, and can have a prototype of its own. This gives a chain that ends with `null`:

```js runnable
const list = [1, 2, 3];

console.log(Object.getPrototypeOf(list) === Array.prototype); // true
console.log(Object.getPrototypeOf(Array.prototype) === Object.prototype); // true
console.log(Object.getPrototypeOf(Object.prototype)); // null
```

| Access              | Found in                                             |
| ------------------- | ---------------------------------------------------- |
| `list[0]`           | The array itself                                     |
| `list.map`          | `Array.prototype`                                    |
| `list.hasOwnProperty` | `Object.prototype`                                 |
| `list.missing`      | Nowhere, the result is `undefined`                   |

The first match wins. If an object has its own `toString`, the one from `Object.prototype` is never reached.

Watch how far JavaScript has to search for each property:

::visualization{id="prototype-chain"}

## Constructor functions and new {#constructors}

Before classes existed, objects of one kind were created with a **constructor function**. You will still see this in older code:

```js title="account.js" runnable
function Account(owner, balance) {
  this.owner = owner;
  this.balance = balance;
}

Account.prototype.deposit = function (amount) {
  this.balance += amount;
  return this.balance;
};

const ana = new Account("Ana", 100);
const luka = new Account("Luka", 50);

console.log(ana.deposit(20)); // 120
console.log(luka.balance); // 50
console.log(ana.deposit === luka.deposit); // true
```

`new Account("Ana", 100)` does four things:

1. It creates a new, empty object.
2. It sets the prototype of this object to `Account.prototype`.
3. It runs `Account` with `this` as the new object.
4. It returns the new object, unless the function itself returns an object.

The last line of the example shows the benefit. There is one `deposit` function for all accounts.

## Own or inherited? {#own}

| Question                                   | Code                               |
| ------------------------------------------ | ---------------------------------- |
| Does the object itself have the property?  | `Object.hasOwn(object, "x")`       |
| Is it found anywhere in the chain?         | `"x" in object`                    |
| Is an object part of the chain?            | `base.isPrototypeOf(object)`       |
| Was it created by this constructor?        | `object instanceof Account`        |

`instanceof` checks whether `Account.prototype` occurs somewhere in the chain. `Object.keys` and spread only consider own properties, `for...in` also lists inherited ones.

## Objects without a prototype {#null-prototype}

```js runnable
const ordinary = {};
const dictionary = Object.create(null);

console.log("toString" in ordinary); // true
console.log("toString" in dictionary); // false
```

An object with `null` as its prototype contains nothing but what you put in. That makes it a safe dictionary for keys that come from users. A `Map` is usually the more convenient solution.

## Real-world use {#uses}

You rarely write prototypes by hand today, because `class` does it for you. The knowledge helps when reading error messages and older code, in the debugger, where you see `[[Prototype]]` below every object, and when documentation speaks of `Array.prototype.map`. That simply means "the method `map`, which every array inherits".

## Common mistakes {#mistakes}

:::mistake[Putting an array or object on the prototype]
`Cart.prototype.items = []` gives all carts the same array. Create it in the constructor: `this.items = []`.
:::

:::mistake[Forgetting new]
`const a = Account("Ana", 100)` runs the function without a new object. In strict mode `this` is `undefined` and you get a `TypeError`. Classes refuse to be called without `new`.
:::

:::mistake[Writing a prototype method as an arrow function]
An arrow function has no `this` of its own, so `this.balance` would not refer to the account.
:::

:::mistake[Extending built-in prototypes]
`Array.prototype.last = ...` affects every array in the program, including those of libraries, and may collide with a future method of the language. Write a function `last(list)` instead.
:::

## Practice {#practice}

::exercise{slug="prototypes-chain"}

::exercise{slug="prototypes-predict-lookup"}

::exercise{slug="prototypes-fix-shared"}

::exercise{slug="prototypes-complete-link"}

::exercise{slug="prototypes-own-or-inherited"}

::exercise{slug="prototypes-own-new"}

## Check your knowledge {#check}

::knowledge-check
