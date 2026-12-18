---
title: Classes
summary: A class is a blueprint for objects that share the same structure and behaviour. This lesson covers constructors, methods, private fields, getters and static members, and shows how classes relate to prototypes.
objectives:
  - Write a class with a constructor, fields and methods
  - Protect internal data with private fields
  - Use getters, setters and static members where they fit
  - Explain what a class is made of underneath
---

## Why classes matter {#why}

When a program works with many similar things, such as accounts, players or orders, each needs the same data and the same operations. A class describes both in one place. It also guards the rules: an account whose balance can only change through `deposit` and `withdraw` can never end up in an impossible state.

:::beginner
A class is like a form for baking. The form is not a cake, but you can make as many cakes with it as you like, and they all have the same shape. The objects made with a class are called **instances**.

```js title="user.js" runnable
class User {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }

  greet() {
    return `Hello, I am ${this.name}`;
  }
}

const ana = new User("Ana", 24);
const luka = new User("Luka", 31);

console.log(ana.greet()); // Hello, I am Ana
console.log(luka.age); // 31
```

- `class User { ... }` describes the form. By convention the name starts with a capital letter.
- `constructor` runs automatically for every new object and fills it with its first values.
- `greet` is a method that every user has.
- `new User("Ana", 24)` creates an instance.

Inside the class, `this` means the instance you are working with at the moment.
:::

:::deep

## What is behind a class {#underneath}

A class is a function with a `prototype` object. Methods are placed on that prototype, and fields are created on each instance:

```js runnable
class Box {
  size = 1;
  grow() {
    this.size++;
  }
}

const box = new Box();

console.log(typeof Box); // function
console.log(Object.hasOwn(box, "size")); // true
console.log(Object.hasOwn(box, "grow")); // false
console.log(Object.hasOwn(Box.prototype, "grow")); // true
```

There are differences from a constructor function. A class cannot be called without `new`, its body is always strict, its methods are not enumerable, and it has a temporal dead zone like `let`.

## Private names are not properties {#private-names}

`#balance` is not a property with an unusual name. It is stored separately, and only code inside the class body may use it. Access from outside is a `SyntaxError`. It does not appear in `Object.keys` or `JSON.stringify`, and a `Proxy` around the object cannot read it.

Because access fails if an object does not have the private field, you can use it to recognise real instances:

```js runnable
class Token {
  #secret = 42;
  static isToken(value) {
    return typeof value === "object" && value !== null && #secret in value;
  }
}

console.log(Token.isToken(new Token())); // true
console.log(Token.isToken({})); // false
```

## The order of initialisation {#initialisation}

For a class without a parent, the fields are created in their written order, and then the body of the constructor runs. The expression of a field is evaluated anew for every instance, so `items = []` gives each object its own array. An arrow function as a field captures the `this` of the instance. It keeps working as a callback but exists once per object instead of once on the prototype.
:::

## Fields {#fields}

Values that do not depend on the arguments can be written directly in the class:

```js runnable
class Counter {
  count = 0;

  increment() {
    this.count++;
    return this;
  }
}

const counter = new Counter();
counter.increment().increment();
console.log(counter.count); // 2
```

Since `increment` returns `this`, the calls can be chained.

## Private fields {#private}

A name with `#` in front is only accessible inside the class. From outside, the object can be used only through its methods:

```js title="account.js" runnable
class Account {
  #balance = 0;

  deposit(amount) {
    if (amount <= 0) throw new RangeError("Amount must be positive");
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}

const account = new Account();
account.deposit(50);

console.log(account.balance); // 50
console.log(Object.keys(account).length); // 0
```

Nobody can write `account.#balance = 1000000`. That gives a `SyntaxError` before the program starts. This is called **encapsulation**: the class alone is responsible for its data.

## Getters and setters {#accessors}

A **getter** looks like a property when reading, but runs a function. A **setter** does the same when writing and can check the new value:

```js runnable
class Circle {
  #radius;

  constructor(radius) {
    this.radius = radius; // uses the setter
  }

  get radius() {
    return this.#radius;
  }

  set radius(value) {
    if (value <= 0) throw new RangeError("Radius must be positive");
    this.#radius = value;
  }

  get diameter() {
    return this.#radius * 2;
  }
}

const circle = new Circle(5);
circle.radius = 10;
console.log(circle.diameter); // 20
```

A property without a setter, such as `diameter`, can only be read. In strict mode an assignment to it throws a `TypeError`.

## Static members {#static}

Some functions belong to the class as a whole and not to a single instance. They are marked with `static` and called on the class:

```js runnable
class Color {
  static #pattern = /^#[0-9a-f]{6}$/i;

  constructor(hex) {
    this.hex = hex;
  }

  static isValid(text) {
    return Color.#pattern.test(text);
  }

  static fromRgb(r, g, b) {
    const hex = [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
    return new Color(`#${hex}`);
  }
}

console.log(Color.isValid("#1d6ae5")); // true
console.log(Color.fromRgb(255, 0, 0).hex); // #ff0000
```

`Color.fromRgb` is a **factory method**, a second way to create an object. You already know similar ones: `Object.keys`, `Array.from` and `Number.isInteger` are static methods.

## Class, object or function? {#choice}

| You need                                          | Choose                       |
| ------------------------------------------------- | ---------------------------- |
| A group of values without behaviour               | An object literal            |
| A single calculation                              | A function                   |
| Many objects with the same data, rules and methods | A class                     |
| A little private state for one or two functions   | A closure                    |

A class with only static methods is usually a sign that plain functions in a module would be enough.

## Common mistakes {#mistakes}

:::mistake[Writing commas or the word function in a class]
Methods in a class body follow each other without commas and without `function`. Both would be a `SyntaxError`.
:::

:::mistake[Forgetting this]
Inside a method, `name` refers to a variable, and `this.name` to the property. Without `this` you usually get a `ReferenceError`.
:::

:::mistake[Losing this in a callback]
`setTimeout(player.jump, 100)` passes the method without its object. Use `() => player.jump()`.
:::

:::mistake[A setter that calls itself]
`set name(value) { this.name = value; }` calls itself until the stack overflows. Store the value in a private field: `this.#name = value`.
:::

## Practice {#practice}

::exercise{slug="classes-bank-account"}

::exercise{slug="classes-predict-static"}

::exercise{slug="classes-fix-setter"}

::exercise{slug="classes-complete-private"}

::exercise{slug="classes-where-stored"}

::exercise{slug="classes-temperature"}

## Check your knowledge {#check}

::knowledge-check
