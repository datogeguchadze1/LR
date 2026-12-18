---
title: Inheritance and Composition
summary: There are two ways to build new objects from existing behaviour. Inheritance says that something is a special kind of something else. Composition gives an object other objects to work with. This lesson shows both and helps you choose.
objectives:
  - Extend a class with extends and super
  - Override methods and use polymorphism instead of long conditions
  - Build objects from parts with composition
  - Decide whether a relationship is "is a" or "has a"
---

## Why this matters {#why}

As soon as two classes have something in common, the question arises where the common part should live. A hasty answer is hard to correct later, because other code comes to depend on it. Both techniques in this lesson avoid repetition. They differ in how tightly they tie the parts together.

:::beginner
**Inheritance** creates a class that takes over everything from another one and adds something. The new class is called the **subclass**, the other the **parent class**:

```js runnable
class Animal {
  constructor(name) {
    this.name = name;
  }

  move() {
    return `${this.name} moves`;
  }
}

class Bird extends Animal {
  sing() {
    return `${this.name} sings`;
  }
}

const robin = new Bird("Robin");
console.log(robin.move()); // Robin moves
console.log(robin.sing()); // Robin sings
```

`Bird` has no `move` and no constructor of its own. Both come from `Animal`.

**Composition** goes another way. An object receives other objects and uses them, like a car that contains an engine:

```js runnable
class Engine {
  start() {
    return "engine running";
  }
}

class Car {
  constructor(engine) {
    this.engine = engine;
  }

  drive() {
    return `Car: ${this.engine.start()}`;
  }
}

console.log(new Car(new Engine()).drive()); // Car: engine running
```

A simple test helps to choose. Say the sentence aloud: "A bird **is an** animal" fits inheritance. "A car **has an** engine" fits composition.
:::

:::deep

## Two chains {#two-chains}

`extends` creates two links. The prototype of `Bird.prototype` becomes `Animal.prototype`, so instances find inherited methods. The prototype of `Bird` itself becomes `Animal`, so static methods are inherited too.

```js runnable
class Animal {
  static create(name) {
    return new this(name);
  }
  constructor(name) {
    this.name = name;
  }
}
class Bird extends Animal {}

console.log(Object.getPrototypeOf(Bird.prototype) === Animal.prototype); // true
console.log(Object.getPrototypeOf(Bird) === Animal); // true
console.log(Bird.create("Robin") instanceof Bird); // true
```

In a static method `this` is the class before the dot. That is why `Bird.create` produces a bird.

## Who creates the object {#creation}

In a subclass, the object does not exist until `super()` has returned, because the parent class creates it. Using `this` earlier throws a `ReferenceError`. The fields of the subclass are added directly after `super()`. This order has a consequence:

```js runnable
class Base {
  constructor() {
    this.info = this.describe();
  }
  describe() {
    return "base";
  }
}

class Derived extends Base {
  label = "derived";
  describe() {
    return `label is ${this.label}`;
  }
}

console.log(new Derived().info); // label is undefined
```

The parent constructor calls the overridden method while the field `label` does not exist yet. Avoid calling methods in a constructor that a subclass may override.

## Inheriting from built-in classes {#built-ins}

`extends Error`, `extends Array` and `extends Map` work, because the built-in constructor creates the special object. Methods such as `map` on a subclass of `Array` return an instance of the subclass, which can be surprising. In practice, inheriting from `Error` is the only common case.
:::

## super {#super}

`super(...)` in the constructor calls the constructor of the parent class, and `super.method()` calls the parent's version of a method:

```js title="employee.js" runnable
class Employee {
  constructor(name, salary) {
    this.name = name;
    this.salary = salary;
  }

  describe() {
    return `${this.name} earns ${this.salary}`;
  }
}

class Manager extends Employee {
  constructor(name, salary, team) {
    super(name, salary);
    this.team = team;
  }

  describe() {
    return `${super.describe()} and leads ${this.team.length} people`;
  }
}

const boss = new Manager("Nino", 5000, ["Ana", "Luka"]);
console.log(boss.describe()); // Nino earns 5000 and leads 2 people
```

If a subclass has a constructor, it must call `super` before it uses `this`. If it has none, the arguments are passed on automatically.

## Polymorphism {#polymorphism}

Different classes can answer the same call in their own way. The code that makes the call does not have to know which class it is dealing with:

```js runnable
class Circle {
  constructor(radius) {
    this.radius = radius;
  }
  area() {
    return Math.PI * this.radius ** 2;
  }
}

class Square {
  constructor(side) {
    this.side = side;
  }
  area() {
    return this.side ** 2;
  }
}

const shapes = [new Circle(1), new Square(2)];
const total = shapes.reduce((sum, shape) => sum + shape.area(), 0);
console.log(total.toFixed(2)); // 7.14
```

Without polymorphism there would be an `if (shape.type === "circle")` at this point, which would have to grow with every new shape. Notice that the two classes have no common parent. In JavaScript it is enough that both have a method `area`.

## Where inheritance becomes a problem {#problems}

Imagine a class `Bird` with a method `fly`. Then a penguin comes along. It is a bird but cannot fly, so you override `fly` with an error. Next come a bat and an aeroplane, which fly but are not birds.

A subclass always takes over **everything** and is tied to the internals of its parent. Changes at the top can break classes far below. Deep hierarchies are therefore hard to change.

Composition takes only what is needed:

```js title="abilities.js" runnable
const canFly = (state) => ({
  fly: () => `${state.name} flies`,
});
const canSwim = (state) => ({
  swim: () => `${state.name} swims`,
});

function createDuck(name) {
  const state = { name };
  return { ...canFly(state), ...canSwim(state) };
}

function createPenguin(name) {
  const state = { name };
  return { ...canSwim(state) };
}

console.log(createDuck("Donna").fly()); // Donna flies
console.log(createPenguin("Pingu").swim()); // Pingu swims
console.log("fly" in createPenguin("Pingu")); // false
```

## How to choose {#choice}

| Inheritance fits when                                  | Composition fits when                           |
| ------------------------------------------------------ | ----------------------------------------------- |
| The subclass really is a special case of the parent    | An object uses something or consists of it      |
| It can stand in for the parent everywhere              | Abilities are combined in different ways        |
| The hierarchy has one or two levels                    | Parts should be exchangeable, for example in tests |
| A framework requires it, as with custom elements       | You are not sure                                |

The second row on the left is known as the **Liskov substitution principle**. If code that expects the parent breaks with the subclass, inheritance is the wrong tool.

## Real-world use {#uses}

A parent class worth having is `Error`. Your own error types let the caller react precisely:

```js title="errors.js" runnable
class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

function checkAge(age) {
  if (age < 18) throw new ValidationError("age", "Must be 18 or older");
  return true;
}

try {
  checkAge(15);
} catch (error) {
  if (error instanceof ValidationError) {
    console.log(`${error.field} - ${error.message}`); // age - Must be 18 or older
  }
}
```

A `ValidationError` is an error in every respect, so it has a stack trace and works with `catch` like all others.

## Common mistakes {#mistakes}

:::mistake[Using this before super]
In a subclass constructor `super(...)` must come first. Otherwise you get a `ReferenceError`.
:::

:::mistake[Inheriting only to reuse code]
A class `Invoice extends PdfWriter` gives every invoice all methods of the writer. An invoice is not a writer. Pass the writer in as a part.
:::

:::mistake[Losing the parent's behaviour]
An overridden method replaces the original completely. If both should run, call `super.method()`.
:::

:::mistake[Creating parts inside the class]
`this.engine = new Engine()` in the constructor fixes the part forever. Receiving it as an argument makes it exchangeable and the class easy to test.
:::

## Practice {#practice}

::exercise{slug="inheritance-shapes"}

::exercise{slug="inheritance-predict-super"}

::exercise{slug="inheritance-fix-constructor"}

::exercise{slug="inheritance-complete-error"}

::exercise{slug="inheritance-is-or-has"}

::exercise{slug="inheritance-validators"}

## Check your knowledge {#check}

::knowledge-check
