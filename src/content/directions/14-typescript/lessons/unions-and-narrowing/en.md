---
title: Unions and Narrowing
summary: A value is often one thing or another, such as a result or an error. Union types say so openly, and TypeScript follows your checks to find out which case applies. This lesson shows how to describe alternatives, how to tell them apart safely, and how to make impossible states impossible.
objectives:
  - Describe alternatives with unions and literal types
  - Narrow a type with typeof, in, equality and truthiness
  - Model states with discriminated unions
  - Let the compiler check that no case is forgotten
---

## This or that {#why}

A request is loading, has succeeded or has failed. A text field contains text or nothing. A payment is made by card or in cash, and only with a card is there a card number. Many programs describe this with a pile of optional properties and hope that nobody combines them wrongly. A **union type** says exactly which cases exist. From then on TypeScript demands that you distinguish them, and it notices when you forget one.

:::beginner
The sign `|` is read as "or".

```ts
let id: string | number;
id = "A7"; // fine
id = 12; // fine
```

Imagine a parcel with the label "shoes **or** a vase". May you throw it? No, because it could be the vase. You may only do what is safe with **both**. First you look inside, and after that you know more.

TypeScript works in the same way. With `string | number` you may only do what both can do. You look inside with an ordinary `if`:

```ts
function show(id: string | number) {
  if (typeof id === "string") {
    return id.toUpperCase(); // here it is certainly a text
  }
  return id.toFixed(0); // only the number is left
}
```

This is called **narrowing**: the type becomes narrower with every check. The remarkable thing is that you write no special syntax. TypeScript reads your `if` and draws its conclusions.

Unions also work with fixed values. `"small" | "medium" | "large"` allows exactly these three texts, and the editor suggests them to you.
:::

:::deep

## A union is a set {#sets}

It helps to regard types as sets of values. `string` is the set of all texts, `"small"` is a set with a single element. `A | B` is the union of both sets, and narrowing takes elements away. `never` is the empty set: if no case is left, a variable has this type. That is why nothing can be assigned to `never`, and the trick for complete checks is based on it.

## Where narrowing ends {#limits}

TypeScript forgets a check as soon as the value could have changed. In a callback that runs later, a `let` variable that is reassigned somewhere has its full type again. With `const` it stays narrow. The same goes for properties: after `if (user.name)`, a function call does **not** reset the narrowing, although the function could have changed the object. Here TypeScript is optimistic. The safest way is to take the value out first: `const { name } = user`.

## Your own checks {#predicates}

A function with the result type `value is User` is a **type predicate**. After `if (isUser(x))`, `x` counts as `User`. TypeScript does not check whether your test is right. If it is wrong, the type is wrong. Since version 5.5 TypeScript infers simple predicates itself, for example in `list.filter((x) => x !== undefined)`.
:::

## Literal types {#literals}

```ts title="size.ts" runnable
type Size = "small" | "medium" | "large";

const prices: Record<Size, number> = { small: 5, medium: 7, large: 9 };

function price(size: Size): number {
  return prices[size];
}

console.log(price("medium")); // 7
console.log(price("huge")); // error
```

The last line prints `undefined`, and TypeScript has warned about it. `Record<Size, number>` is also worth a look: if you add `"extra"` to `Size`, TypeScript demands a price for it.

There is a small trap with variables. `let size = "small"` has the type `string`, because it could change. With `const size = "small"` the type is exactly `"small"`.

## Four ways to narrow {#narrowing}

| Check                      | Good for                                  |
| -------------------------- | ----------------------------------------- |
| `typeof x === "string"`    | Simple values: text, number, boolean      |
| `x === null`, `x === "ok"` | Fixed values                              |
| `"email" in x`             | Objects with different properties         |
| `x instanceof Date`        | Classes                                   |

```ts title="narrowing.ts" runnable
function describe(value: string | number | Date | null): string {
  if (value === null) return "nothing";
  if (typeof value === "string") return `text with ${value.length} characters`;
  if (value instanceof Date) return `year ${value.getFullYear()}`;
  return `number ${value.toFixed(1)}`;
}

console.log(describe(null)); // nothing
console.log(describe("tea")); // text with 3 characters
console.log(describe(new Date(2026, 0, 1))); // year 2026
console.log(describe(2.5)); // number 2.5
```

In the last line only `number` is left, without your having to check it. Returning early therefore makes the code not only shorter but also safer.

## Beware of truthiness {#truthiness}

`if (value)` removes `null` and `undefined`, but also `0`, `""` and `false`:

```ts title="zero.ts" runnable
function stock(count: number | undefined): string {
  if (!count) return "unknown";
  return `${count} pieces`;
}

console.log(stock(undefined)); // unknown
console.log(stock(0)); // unknown
```

TypeScript is content, and yet the second answer is wrong: 0 pieces are not unknown. Write what you mean: `count === undefined`.

## Discriminated unions {#discriminated}

This is the most useful pattern of the whole lesson. Each case is an object of its own, and all of them have **one common property with a different fixed value**:

```ts title="request.ts" runnable
type Request =
  | { status: "loading" }
  | { status: "done"; items: string[] }
  | { status: "failed"; message: string };

function view(request: Request): string {
  switch (request.status) {
    case "loading":
      return "Please wait";
    case "done":
      return `${request.items.length} items`;
    case "failed":
      return `Error: ${request.message}`;
  }
}

console.log(view({ status: "loading" })); // Please wait
console.log(view({ status: "done", items: ["a", "b"] })); // 2 items
console.log(view({ status: "failed", message: "offline" })); // Error: offline
```

Within `case "done"` there is `items`, and only there. Compare it with the usual way:

```ts
type Loose = { loading: boolean; items?: string[]; message?: string };
```

Here something can be loading **and** have failed, or be finished without `items`. With the union such states cannot even be written down.

## Forgetting no case {#exhaustive}

What happens if somebody adds a fourth status in half a year? With a return type, TypeScript already reports that `view` does not always return something. It becomes even clearer with `never`:

```ts title="exhaustive.ts" runnable
type Shape = { kind: "circle"; radius: number } | { kind: "square"; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "square":
      return shape.side ** 2;
    default: {
      const forgotten: never = shape;
      throw new Error(`Unknown shape: ${JSON.stringify(forgotten)}`);
    }
  }
}

console.log(area({ kind: "square", side: 3 })); // 9
```

As long as every case is handled, nothing is left in `default`, and the type is `never`. If you add `"triangle"`, this line becomes an error. The compiler gives you a list of all the places that still have to learn about the new case.

## Common mistakes {#mistakes}

:::mistake[One object with many optional properties]
Whenever several properties belong together only in certain cases, a discriminated union is clearer.
:::

:::mistake[if (value) with numbers and texts]
0 and the empty text are often valid values. Compare with `undefined` or `null`.
:::

:::mistake[typeof null]
`typeof null` is `"object"`. Check `null` first, otherwise it slips through.
:::

:::mistake[A default that swallows everything]
`default: return ""` hides every forgotten case. Use the `never` check.
:::

## Practice {#practice}

::exercise{slug="ts-payment-text"}

::exercise{slug="ts-predict-narrowing"}

::exercise{slug="ts-fix-zero-discount"}

::exercise{slug="ts-complete-discriminated"}

::exercise{slug="ts-which-narrowing"}

::exercise{slug="ts-request-state"}

## Check your knowledge {#check}

::knowledge-check
