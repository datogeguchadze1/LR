---
title: TypeScript Basics
summary: TypeScript is JavaScript in which you write down what kind of value belongs where. A program checks this before your code runs. This lesson shows how to annotate values and functions, what TypeScript works out by itself, how to read its errors, and what it cannot do.
objectives:
  - Explain what TypeScript checks and when
  - Annotate parameters, return values, arrays and objects
  - Rely on inference where an annotation adds nothing
  - Read a compiler error and tell any from unknown
---

## Mistakes before the start {#why}

`user.emial` is a typing error. JavaScript does not mind: the result is `undefined`, and three functions later something crashes, perhaps only for one customer on a Sunday. TypeScript underlines the word while you are typing. It knows what a `user` looks like, because you have told it once. That is the whole bargain: you write down a little more, and in return a tool checks **every** use in **every** file, after every change. Today most larger JavaScript projects are written this way.

:::beginner
Think of a kitchen with labelled containers: salt, sugar, flour. The labels do not change the contents. You can cook without them too. But with them you notice **before** cooking that you were about to pour salt into the cake.

A **type** is such a label. It says what a value is and what you can do with it.

```ts
let price: number = 12;
let name: string = "Tea";
let available: boolean = true;
```

After the colon stands the label. If you now write `price = "twelve"`, TypeScript objects immediately.

Two things are important to understand:

1. **TypeScript is JavaScript plus labels.** Everything you have learned still holds. Loops, functions and arrays work exactly the same.
2. **The labels disappear.** Browsers run JavaScript. Before that, a program, the **compiler**, checks the labels and then removes them.

| Step        | What happens                                | Who finds the mistake?  |
| ----------- | ------------------------------------------- | ----------------------- |
| You write   | The editor checks along with you            | TypeScript, immediately |
| You compile | All files are checked, the types removed    | TypeScript              |
| It runs     | Ordinary JavaScript without types           | Only your tests or users |
:::

:::deep

## Structure instead of names {#structural}

In Java or C# a type is compatible if its **name** matches. In TypeScript the **structure** counts: whatever has the required properties fits, no matter where it comes from. That suits JavaScript, where objects are often created without any class. It is called structural typing.

## Not completely watertight {#soundness}

TypeScript is deliberately not entirely safe. `any`, type assertions with `as` and access to array elements can all lead to a value that has a different type than stated. `const first = list[0]` has the type `T`, even if the list is empty. The option `noUncheckedIndexedAccess` makes it `T | undefined`. It is not part of `strict`.

## Checking and translating are separate {#erasure}

Tools such as esbuild, SWC or Node.js itself only **remove** the types and do not check them. This takes milliseconds. The check with `tsc --noEmit` runs separately, in the editor and in CI. So code with type errors can still run. In this lesson it does too: you see the error **and** the output.

## What strict does {#strict}

`strict: true` in `tsconfig.json` switches on a group of checks. The two most important: `noImplicitAny` forbids parameters without a known type, and `strictNullChecks` makes `null` and `undefined` types of their own, which you have to deal with. Without them TypeScript overlooks the most frequent errors. All the exercises here use `strict`.
:::

## Annotating {#annotations}

The type comes after a colon. With functions you annotate each parameter and, after the brackets, the return value:

```ts title="total.ts" runnable
function total(prices: number[], shipping: number): number {
  let sum = shipping;
  for (const price of prices) sum += price;
  return sum;
}

console.log(total([10, 20], 5)); // 35
```

| Notation                          | Meaning                                         |
| --------------------------------- | ----------------------------------------------- |
| `string`, `number`, `boolean`     | The simple values, always in lower case         |
| `number[]`                        | An array of numbers                             |
| `[string, number]`                | A **tuple**: exactly two entries, in this order |
| `{ name: string; age: number }`   | An object with these properties                 |
| `{ note?: string }`               | `note` may be missing                           |
| `void`                            | The function returns nothing useful             |

## TypeScript works things out {#inference}

You do not have to label everything. If a variable gets its value immediately, TypeScript knows the type. This is called **inference**.

```ts title="inference.ts" runnable
const city = "Tbilisi"; // known: a string
const numbers = [3, 1, 2]; // known: number[]
const doubled = numbers.map((n) => n * 2); // n is known to be a number

console.log(city.toUpperCase(), doubled.join(" ")); // TBILISI 6 2 4
```

A good rule: **annotate the parameters of functions, and leave out what is obvious.** `const age: number = 5` only adds noise. With return values it is a matter of taste. Written down, they protect you from accidentally returning something else.

## Reading errors {#errors}

Run this example. The program works, and yet TypeScript reports something:

```ts title="error.ts" runnable
type User = { name: string; email?: string };

function greeting(user: User): string {
  return "Mail to " + user.email.toLowerCase(); // error
}

console.log(greeting({ name: "Nino", email: "NINO@MAIL.GE" })); // Mail to nino@mail.ge
```

```text
Line 4: 'user.email' is possibly 'undefined'. (TS18048)
```

Read it in three steps: **where** (line 4), **what** (`user.email` may be missing), and the **number**, which you can search for on the web. With Nino everything goes well. The first user without an address would crash the program. The solution is a check, for example `user.email?.toLowerCase() ?? "unknown"`.

`type User = ...` gives an object type a name, so you need not repeat it everywhere. You will learn more about this in the next lesson.

With long messages, the **last** line is usually the most precise one. It names the property that does not fit.

## any and unknown {#any}

Sometimes you do not know the type, for example with data from outside. There are two very different answers:

```ts title="unknown.ts" runnable
const anything: any = JSON.parse('{"count":"5"}');
console.log(anything.count + 1); // 51

const data: unknown = JSON.parse("42");
if (typeof data === "number") {
  console.log(data.toFixed(1)); // 42.0
}
```

`any` switches the check off. Everything is allowed, and the wrong result `51` goes unnoticed. `unknown` says honestly: "I do not know **yet**." Before you use the value, you have to check it. Within the `if`, TypeScript then knows that it is a number.

`any` is also contagious: whatever you get out of it is `any` again. Use `unknown`.

## Types do not check at run time {#runtime}

This is the most common misunderstanding. The annotation `: number` converts nothing and tests nothing. If a server sends a text instead of a number, TypeScript will not notice, because at that time it is long gone. Data from outside, such as forms, files and servers, must still be checked with ordinary code. Inside your program you can then rely on the types.

## Common mistakes {#mistakes}

:::mistake[String instead of string]
`String`, `Number` and `Boolean` with a capital letter are the wrapper objects. Always use the lower-case versions.
:::

:::mistake[any to get rid of an error]
The error message disappears, the error stays. In most cases an `if` or a more precise type is the right answer.
:::

:::mistake[Calming TypeScript with as]
`value as User` is a claim and not a check. If it is wrong, the program crashes later, at some other place.
:::

:::mistake[Annotating everything]
Types on every variable make the code longer but not safer. TypeScript has already worked out most of them.
:::

## Practice {#practice}

In these exercises, type tests also check your annotations. The compiler is loaded on the first run, which can take a few seconds.

::exercise{slug="ts-annotate-total"}

::exercise{slug="ts-predict-erased"}

::exercise{slug="ts-fix-find-email"}

::exercise{slug="ts-complete-annotations"}

::exercise{slug="ts-what-is-rejected"}

::exercise{slug="ts-describe-product"}

## Check your knowledge {#check}

::knowledge-check
