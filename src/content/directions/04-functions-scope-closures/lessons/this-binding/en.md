---
title: "this and How It Is Bound"
summary: The value of this is not decided where a function is written but how it is called. This lesson gives you four rules that cover every case, explains why arrow functions are different, and shows how to keep this from getting lost.
objectives:
  - Find the value of this by looking at the call
  - Use call, apply and bind to set this explicitly
  - Explain why arrow functions have no this of their own
  - Repair a method that loses its object when it is used as a callback
---

## Why this matters {#why}

A method works perfectly when you call it yourself, and fails as soon as a button or a timer calls it. `Cannot read properties of undefined` is the usual message. The cause is almost always `this`. With a few rules you can tell in advance what `this` will be, instead of trying out variations until something works.

:::beginner
An object can contain functions. Such a function is called a **method**. Inside a method, the word `this` means "the object I was called on":

```js runnable
const user = {
  name: "Ana",
  greet() {
    return `Hello, I am ${this.name}`;
  },
};

console.log(user.greet()); // Hello, I am Ana
```

Look at the call `user.greet()`. The object to the left of the dot is `user`, so `this` is `user`.

The same function can belong to several objects. Then `this` changes with the call:

```js runnable
function greet() {
  return `I am ${this.name}`;
}

const ana = { name: "Ana", greet };
const luka = { name: "Luka", greet };

console.log(ana.greet()); // I am Ana
console.log(luka.greet()); // I am Luka
```

So do not ask "where is this function written?" but "what stands to the left of the dot when it is called?".
:::

:::deep

## Where this comes from {#references}

Every call passes a `this` value along with the arguments. For `user.greet()`, the expression `user.greet` evaluates to a **Reference Record**, which remembers both the function and its base object `user`. The call uses the base as `this`. As soon as you store the function in a variable, only the function remains, and the base is gone.

```js runnable
const user = {
  name: "Ana",
  getThis() {
    "use strict";
    return this;
  },
};

const detached = user.getThis;

console.log(user.getThis() === user); // true
console.log(detached()); // undefined
console.log((0, user.getThis)()); // undefined
```

In the last line the comma operator returns the plain function, so the base is lost there too.

## Strict and non-strict functions {#strictness}

A strict function receives exactly the `this` that was passed, including `undefined`. A non-strict function replaces `undefined` and `null` by the global object and wraps primitives in objects. Modules and classes are always strict, so in modern code a lost `this` is `undefined`.

## Arrow functions resolve this like a variable {#arrows-deep}

The Environment Record of an ordinary function contains a binding for `this`. That of an arrow function does not. When `this` is used inside an arrow function, the search moves to the surrounding function, exactly like the search for a variable. For this reason `call`, `apply` and `bind` cannot change the `this` of an arrow function. The same is true for `arguments`, `super` and `new.target`.

```js runnable
function Outer() {
  this.id = 7;
  this.arrow = () => this.id;
}

const outer = new Outer();
console.log(outer.arrow.call({ id: 99 })); // 7
```
:::

## The four rules {#rules}

Look at the call and take the first rule that fits:

| Call                                     | `this` is                                  |
| ---------------------------------------- | ------------------------------------------ |
| `new User()`                             | The new object                             |
| `f.call(obj)`, `f.apply(obj)`, `f.bind(obj)()` | `obj`                                |
| `obj.f()`                                | `obj`                                      |
| `f()`                                    | `undefined` (the global object outside strict mode) |

Arrow functions are the exception. They do not have their own `this` and use the one of the surrounding code, however they are called.

## Setting this yourself {#explicit}

`call` runs a function immediately with the `this` you choose. `apply` does the same but takes the arguments as an array. `bind` does not run the function. It returns a new one whose `this` is fixed forever.

```js runnable
function introduce(greeting, mark) {
  return `${greeting}, ${this.name}${mark}`;
}

const person = { name: "Nino" };

console.log(introduce.call(person, "Hello", "!")); // Hello, Nino!
console.log(introduce.apply(person, ["Hi", "."])); // Hi, Nino.

const bound = introduce.bind(person, "Welcome");
console.log(bound("?")); // Welcome, Nino?
```

`bind` can also fix the first arguments, as the last example shows. With the spread syntax, `f(...list)` has replaced most uses of `apply`.

## Losing this {#losing}

A method used as a callback is passed without its object:

```js runnable
"use strict";

const counter = {
  count: 0,
  increment() {
    this.count++;
    return this.count;
  },
};

function run(callback) {
  try {
    return callback();
  } catch (error) {
    return error.name;
  }
}

console.log(run(() => counter.increment())); // 1
console.log(run(counter.increment.bind(counter))); // 2
```

Both calls work, because each keeps the connection to `counter`. Passing `counter.increment` alone would lose it. `run` calls `callback()` with nothing to the left of a dot, so `this` would be `undefined`.

The usual solutions are:

- an arrow function around the call: `() => counter.increment()`
- a bound function: `counter.increment.bind(counter)`
- in a class, a field with an arrow function: `increment = () => { ... }`

## Arrow functions inside methods {#arrows}

Inside a method you often need a small callback that uses the object. An arrow function takes over `this` from the method:

```js title="team.js" runnable
const team = {
  name: "Frontend",
  members: ["Ana", "Luka"],
  list() {
    return this.members.map((member) => `${member} (${this.name})`);
  },
};

console.log(team.list().join(", ")); // Ana (Frontend), Luka (Frontend)
```

With `function (member) { ... }` instead of the arrow, `this` would be `undefined` inside the callback.

## Real-world use {#uses}

```js title="toggle.js"
class Toggle {
  constructor(button) {
    this.isOpen = false;
    button.addEventListener("click", () => this.toggle());
  }

  toggle() {
    this.isOpen = !this.isOpen;
  }
}
```

The browser calls a listener with `this` set to the element. The arrow function ignores that and uses the `this` of the constructor, which is the new `Toggle` object.

## Common mistakes {#mistakes}

:::mistake[Writing a method as an arrow function]
`const user = { name: "Ana", greet: () => this.name }` does not find the name, because the arrow takes `this` from outside the object. Use the method syntax `greet() { ... }`.
:::

:::mistake[Passing a method without its object]
`setTimeout(user.save, 100)` passes only the function. Write `setTimeout(() => user.save(), 100)`.
:::

:::mistake[Binding twice]
A bound function cannot be bound again. The first `bind` wins, and later ones have no effect on `this`.
:::

:::mistake[Removing a listener with a new bound function]
Every `bind` call returns a different function. Store the bound function once and use it for both `addEventListener` and `removeEventListener`.
:::

## Practice {#practice}

::exercise{slug="this-bind-all"}

::exercise{slug="this-predict-calls"}

::exercise{slug="this-fix-callback"}

::exercise{slug="this-complete-methods"}

::exercise{slug="this-keeps-object"}

::exercise{slug="this-own-bind"}

## Check your knowledge {#check}

::knowledge-check
