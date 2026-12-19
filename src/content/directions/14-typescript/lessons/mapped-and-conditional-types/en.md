---
title: Mapped and Conditional Types
summary: Partial and ReturnType are no magic. They are built from two tools that you can use yourself, a loop over properties and an if for types. This lesson shows how both work, how to compose names, how to take a type out of another one, and when you had better stop.
objectives:
  - Go through all the properties of a type with a mapped type
  - Change modifiers and names while doing so
  - Distinguish types with extends and take parts out with infer
  - Judge whether a complicated type is worth its price
---

## Build your own tools {#why}

You have a form with five fields. For each one there can be an error message, a rule and a flag "already touched". Those are three more objects with **the same names** but different contents. No ready-made utility type fits: `Partial` keeps the contents, `Record` forgets which field had which type. What you need is a loop: "for each property of the form, make one of the type `string`." TypeScript has this loop, and an `if` as well. Together they are a small programming language for types.

:::beginner
You know `map` for arrays: it goes through a list and makes something new from **each** entry.

```js
[1, 2, 3].map((n) => n * 2); // [2, 4, 6]
```

A **mapped type** does the same with the **properties** of an object type:

```ts
type Flags<T> = { [K in keyof T]: boolean };
```

Read it aloud: "For each key `K` from the keys of `T`: a property with the same name, whose type is `boolean`."

| In goes                           | Out comes                            |
| --------------------------------- | ------------------------------------ |
| `{ name: string; age: number }`   | `{ name: boolean; age: boolean }`    |

And a **conditional type** is an `if` in one line. You know its form from the ternary operator:

```ts
type Kind<T> = T extends string ? "text" : "something else";
```

"If `T` is a text, then `"text"`, otherwise `"something else"`." So `Kind<"tea">` is the type `"text"`, and `Kind<5>` is `"something else"`.

You will **read** such types more often than you write them, because libraries are full of them. After this lesson they lose their terror.
:::

:::deep

## Distribution over unions {#distribution}

If a bare type parameter stands before `extends`, TypeScript applies the condition to **each case** of a union separately and joins the results. That is why `Exclude<"a" | "b", "a">` works, which is defined simply as `T extends U ? never : T`. If you do not want this, put both sides in square brackets: `[T] extends [string]`. This is also the only way to recognise `never`, because over an empty union there is nothing to distribute, and the result is always `never`.

## Homomorphic mapped types {#homomorphic}

If a mapped type goes over `keyof T`, it takes over `readonly` and `?` from the original. With arrays and tuples it maps the **elements** and not the methods, so `Partial<string[]>` is again an array. If you go over any other union of keys, as `Record` does, there is no original, and nothing is taken over.

## Recursion {#recursion}

Conditional and mapped types may refer to themselves: `type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T`. It looks elegant, but beware: functions, `Date` and `Map` are objects too, and they come out strangely changed. Moreover, deep recursion slows down the compiler noticeably.
:::

## Mapped types {#mapped}

`T[K]` is the type of the original property. You can keep it, replace it or build it into something:

```ts title="rules.ts" runnable
interface Signup {
  name: string;
  age: number;
}

type Rules<T> = { [K in keyof T]: (value: T[K]) => boolean };

const rules: Rules<Signup> = {
  name: (value) => value.trim().length > 0,
  age: (value) => value >= 18,
};

console.log(rules.name("Nino"), rules.age(15)); // true false
```

In `name`, `value` is a text, and in `age` a number, without a single annotation. If `Signup` gets a new field, TypeScript demands a rule for it.

This is how `Partial` is defined in TypeScript itself: `{ [K in keyof T]?: T[K] }`. That is all.

## Adding and removing modifiers {#modifiers}

| Notation                                  | Effect                          |
| ----------------------------------------- | ------------------------------- |
| `{ [K in keyof T]?: T[K] }`               | Everything optional (`Partial`) |
| `{ [K in keyof T]-?: T[K] }`              | Nothing optional (`Required`)   |
| `{ readonly [K in keyof T]: T[K] }`       | Everything read-only            |
| `{ -readonly [K in keyof T]: T[K] }`      | Everything assignable again     |

The minus sign removes a modifier. There is no ready-made utility type for the last line, so you write it yourself when needed.

## Composing new names {#remapping}

With `as` you can rename the key. In **template literal types** you put texts together as in ordinary template strings:

```ts title="getters.ts" runnable
type Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] };

function makeGetters<T extends object>(source: T): Getters<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    result[`get${key[0].toUpperCase()}${key.slice(1)}`] = () => value;
  }
  return result as Getters<T>;
}

const user = makeGetters({ name: "Nino", age: 30 });
console.log(user.getName(), user.getAge() + 1); // Nino 31
```

Notice that the work is done **twice**: once in the type and once in the program. The type only describes. It does not create a single function. With `as Getters<T>` you promise that both fit together, and nobody checks this for you. Such functions need good tests.

If you return `never` in `as`, the property disappears. This is how `Omit` can be built.

## Conditional types {#conditional}

A practical case: `JSON.stringify` turns a `Date` into a text. After sending, the type is therefore no longer right. A conditional type describes exactly what happens:

```ts title="json.ts" runnable
interface Meeting {
  title: string;
  start: Date;
}

type Sent<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] };

const meeting: Meeting = { title: "Review", start: new Date("2026-01-05T10:00:00Z") };
const received: Sent<Meeting> = JSON.parse(JSON.stringify(meeting));

console.log(received.title, received.start.slice(0, 10)); // Review 2026-01-05
const wrong: Date = received.start; // error
```

Without `Sent`, somebody would sooner or later call `received.start.getFullYear()`, and the program would crash.

## infer: taking a part out {#infer}

Within the condition you can ask TypeScript to fill a gap: "If `T` is a list of **something**, then give me this something."

```ts title="infer.ts" runnable
type ItemOf<T> = T extends readonly (infer Item)[] ? Item : never;

const orders = [
  { id: 1, total: 20 },
  { id: 2, total: 35 },
];
type Order = ItemOf<typeof orders>; // { id: number; total: number }

function show(order: Order): string {
  return `#${order.id}: ${order.total}`;
}

console.log(orders.map(show).join(", ")); // #1: 20, #2: 35
```

`infer Item` introduces a new name, and TypeScript finds out its value itself. `ReturnType` works in the same way: `T extends (...args: any[]) => infer R ? R : never`. Here `any` is right for once, because it really does not matter what the parameters are.

## When to stop {#when-to-stop}

Types can do astonishing things, and that is a temptation. Ask yourself:

- **Does the type prevent a mistake that really happens?** If not, leave it out.
- **Will a colleague understand it in half a year?** A complicated type needs a comment and an example of input and output.
- **Is there a simpler way?** Often two ordinary interfaces are clearer than one clever type.

In application code you seldom need more than a short mapped type. In libraries used by many others the effort is more worthwhile.

## Common mistakes {#mistakes}

:::mistake[Expecting a type to do something]
Mapped types create no objects. The work at run time has to be done by a function, and it must fit the type.
:::

:::mistake[Surprised by distribution]
`T extends string ? T[] : never` turns `"a" | "b"` into `"a"[] | "b"[]` and not into `("a" | "b")[]`. Square brackets around both sides prevent this.
:::

:::mistake[Nesting conditions without end]
Three conditional types inside one another can hardly be read. Name the intermediate steps, or use an object type as a lookup table.
:::

:::mistake[Rebuilding what exists]
Before you write a type of your own, have a look at the list of utility types. Often it is already there.
:::

## Practice {#practice}

::exercise{slug="ts-form-errors"}

::exercise{slug="ts-predict-getters"}

::exercise{slug="ts-fix-to-list"}

::exercise{slug="ts-complete-mapped"}

::exercise{slug="ts-evaluate-conditional"}

::exercise{slug="ts-typed-emitter"}

## Check your knowledge {#check}

::knowledge-check
