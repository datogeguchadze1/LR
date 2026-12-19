---
title: Generics
summary: Some functions work with every type, such as taking the first element of a list. Generics let them do this without forgetting what went in. This lesson shows how to write functions and types with placeholders, how to set conditions for them, and when you do not need them.
objectives:
  - Explain what a type parameter does that any cannot
  - Write generic functions and let TypeScript infer the type
  - Restrict a type parameter with extends and keyof
  - Recognise when a type parameter is superfluous
---

## One function for every type {#why}

`first([1, 2])` should return a number, and `first(["a", "b"])` a text. Do you write two functions? Or one with `any`, which then no longer knows what comes out? You want a third way: **one** function that connects input and output. "Whatever the list contains, I return one of it." That is what generics say. You have been using them for a long time without noticing: `map`, `filter`, `Promise` and `Map` are all generic, and that is why the editor knows what is in your list after `filter`.

:::beginner
Think of a removal box with an empty label. The manufacturer does not know what you will put in. But **you** write on the label: "books". From then on everybody knows that books come out of this box again.

A generic function has such an empty label. It is usually called `T` and stands in angle brackets:

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}
```

Read it like this: "There is some type, I call it `T`. I take a list of `T` and return one `T`, or nothing."

| Call                  | T becomes | Result                  |
| --------------------- | --------- | ----------------------- |
| `first([1, 2])`       | `number`  | `number \| undefined`   |
| `first(["a", "b"])`   | `string`  | `string \| undefined`   |

You do not have to fill in the label yourself. TypeScript looks at what you pass and fills it in. `T` is therefore like a parameter, only not for a **value** but for a **type**.
:::

:::deep

## Variance {#variance}

A `Dog[]` may be used as an `Animal[]`, which is practical but not entirely safe: through the second name somebody could add a cat. With functions the direction is reversed. Whoever needs a function for dogs can take one that copes with **all** animals, but not the other way round. `strictFunctionTypes` checks this for function types, but for compatibility reasons not for methods in the short notation.

## Conditions for the constraint {#constraint-result}

Within a generic function you know only the constraint. `function make<T extends { id: number }>(): T { return { id: 1 }; }` is an error, because the caller could choose a `T` with more properties. The message "could be instantiated with a different subtype" means exactly this. The usual solution: take a `T` as a parameter, or do without the type parameter.

## const type parameters {#const}

`function tuple<const T>(value: T): T` infers the type as narrowly as with `as const`. From `["a", "b"]` then comes `readonly ["a", "b"]` instead of `string[]`. Libraries use this for routes and configurations, where the exact texts matter.

## No trace at run time {#erasure}

In contrast to C#, type parameters do not exist at run time. `new T()` and `typeof value === T` are impossible. If you need the type while the program is running, pass something real, for example a class or a checking function.
:::

## Why any is not enough {#any}

```ts title="any-or-generic.ts" runnable
function firstAny(items: any[]): any {
  return items[0];
}

function first<T>(items: T[]): T | undefined {
  return items[0];
}

const loose = firstAny(["tea", "coffee"]);
console.log(loose.lenght); // undefined

const exact = first(["tea", "coffee"]);
console.log(exact?.length); // 3
```

`lenght` is a typing error. With `any` nobody notices it, because the knowledge "it is a text" got lost on the way. `first` passes it on.

## Several type parameters {#several}

```ts title="pairs.ts" runnable
function mapValues<T, R>(items: T[], change: (item: T) => R): R[] {
  const result: R[] = [];
  for (const item of items) result.push(change(item));
  return result;
}

const lengths = mapValues(["tea", "coffee"], (word) => word.length);
console.log(lengths.join(" ")); // 3 6
```

`T` comes from the list, and `R` from what your function returns. So TypeScript knows that `word` is a text and `lengths` a `number[]`, although not a single annotation stands in the call.

With `T` and `R` the names follow a habit: `T` for type, `K` for key, `V` for value, `R` for result. With more than two, whole words such as `TItem` are easier to read.

## Setting conditions {#constraints}

Inside a generic function you may do only what works with **every** type. `item.length` is forbidden, because not everything has a length. With `extends` you demand it:

```ts title="longest.ts" runnable
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

console.log(longest("tea", "coffee")); // coffee
console.log(longest([1, 2, 3], [4]).join("")); // 123
longest(10, 20); // error
```

`T extends { length: number }` means: "any type, as long as it has a `length`". Texts and arrays fit, numbers do not. And the result is not merely "something with a length" but again the exact type that you passed.

## keyof: only names that exist {#keyof}

`keyof User` is the union of all the property names, for example `"name" | "age"`. Together with a second type parameter, this gives a function that accepts only real names and knows the type of the answer:

```ts title="keyof.ts" runnable
function get<T, K extends keyof T>(item: T, key: K): T[K] {
  return item[key];
}

const user = { name: "Nino", age: 30 };

console.log(get(user, "name").toUpperCase()); // NINO
console.log(get(user, "age") + 1); // 31
get(user, "emial"); // error
```

`T[K]` is read as "the type of the property `K` in `T`". That is why the first result is a text and the second one a number.

## Generic types {#types}

Interfaces, types and classes can have placeholders too:

```ts title="result.ts" runnable
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function parseNumber(text: string): Result<number> {
  const value = Number(text);
  return Number.isNaN(value) ? { ok: false, error: `not a number: ${text}` } : { ok: true, value };
}

for (const text of ["12", "abc"]) {
  const result = parseNumber(text);
  console.log(result.ok ? result.value * 2 : result.error);
}
// 24
// not a number: abc
```

Here you have to write the type, `Result<number>`, because there is no value from which TypeScript could infer it. `Result<T>` combines generics with the discriminated union from the last lesson. One description is enough for all the functions in the program that can fail.

## When not to use generics {#when-not}

A simple test: **does the type parameter occur at least twice?** Only then does it connect something.

```ts
function print<T>(value: T): void {} // superfluous: T connects nothing
function print(value: unknown): void {} // says the same more simply
```

A type parameter that stands only in the result is suspicious too: `function load<T>(url: string): T`. The caller may claim anything here, and nobody checks it. This is an `as` in disguise.

## Common mistakes {#mistakes}

:::mistake[Stating the type in every call]
`first<string>(["a"])` is unnecessary. State it only if TypeScript has nothing to infer from, for example in `new Map<string, number>()`.
:::

:::mistake[any as a constraint]
`T extends any` restricts nothing. Demand exactly what the function needs.
:::

:::mistake[A parameter that occurs only once]
It makes the function harder to read without connecting anything. `unknown` or a concrete type is enough.
:::

:::mistake[Too many parameters]
With four placeholders hardly anybody understands the error messages. Often the function does too much.
:::

## Practice {#practice}

::exercise{slug="ts-group-by"}

::exercise{slug="ts-predict-generic"}

::exercise{slug="ts-fix-pluck"}

::exercise{slug="ts-complete-generic"}

::exercise{slug="ts-need-generic"}

::exercise{slug="ts-typed-cache"}

## Check your knowledge {#check}

::knowledge-check
