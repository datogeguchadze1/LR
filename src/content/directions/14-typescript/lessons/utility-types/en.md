---
title: Utility Types
summary: From one type you can derive many others, such as the same without an id, with everything optional, or only a selection. TypeScript brings ready-made tools for this. This lesson shows the most important ones, how to derive types from values, and where a derived type promises more than the program keeps.
objectives:
  - Derive types with Partial, Pick, Omit and Record instead of copying them
  - Take types from functions with ReturnType, Parameters and Awaited
  - Derive a union from a constant array or object
  - Recognise that a type removes nothing at run time
---

## One source, many views {#why}

A `User` has an `id`, a name, an address and a password. For signing up there is no `id` yet. When changing, every field may be missing. In the public list the password must not appear. Those are four types, and if you write all of them by hand, you have to change all four tomorrow when a phone number is added. One of them will be forgotten. **Utility types** calculate the variants from the original. If the original changes, they all change with it.

:::beginner
Think of a photo and its filters. You have **one** photo and several filters: black and white, cut to size, blurred. You do not take a new photo for every version. And if you replace the photo, every filter works on the new one.

In TypeScript the type is the photo, and the utility types are the filters:

```ts
interface User {
  id: number;
  name: string;
  email: string;
}

type NewUser = Omit<User, "id">; // everything except id
type UserChanges = Partial<User>; // everything, but optional
type UserCard = Pick<User, "name" | "email">; // only these two
```

They look like function calls, only with angle brackets. In goes a type, out comes a new type. The original remains unchanged.

| Filter          | Read as                            |
| --------------- | ---------------------------------- |
| `Partial<T>`    | T, but everything may be missing   |
| `Required<T>`   | T, but nothing may be missing      |
| `Readonly<T>`   | T, but nothing may be reassigned   |
| `Pick<T, K>`    | Only these properties of T         |
| `Omit<T, K>`    | T without these properties         |
| `Record<K, V>`  | For each key K a value V           |
:::

:::deep

## Omit checks no names {#omit-loose}

`Pick<User, "nmae">` is an error, `Omit<User, "nmae">` is not. `Omit` deliberately accepts every key, so that it can also be used with types that are not yet fixed. The price is that a typing error removes nothing. If you want to be sure, write a stricter version: `type StrictOmit<T, K extends keyof T> = Omit<T, K>`.

## Omit and unions {#omit-union}

Applied to a discriminated union, `Omit` and `Pick` destroy the cases: only the **common** properties remain, merged into one object. If each case is to be treated separately, you need a distributive conditional type, which the next lesson explains.

## Partial and undefined {#exact-optional}

By default, "may be missing" and "may be `undefined`" are the same for TypeScript. So `{ name: undefined }` also fits `Partial<User>`, and when merging with `...` it overwrites an existing name. The option `exactOptionalPropertyTypes` separates the two. It is not part of `strict`.

## satisfies {#satisfies}

An annotation makes a type **wider**: after `const colors: Record<string, string> = {...}` TypeScript has forgotten the exact keys. `satisfies` only **checks** and keeps the narrow type: `const colors = { red: "#f00" } satisfies Record<string, string>`. So `colors.red` exists, and `colors.blue` is an error.
:::

## Changes with Partial {#partial}

```ts title="update.ts" runnable
interface Settings {
  theme: string;
  fontSize: number;
}

function update(settings: Settings, changes: Partial<Settings>): Settings {
  return { ...settings, ...changes };
}

const settings: Settings = { theme: "dark", fontSize: 14 };

console.log(JSON.stringify(update(settings, { fontSize: 18 }))); // {"theme":"dark","fontSize":18}
update(settings, { fontsize: 18 }); // error
```

The caller passes only what changes, and typing errors are still found.

## Choosing and leaving out {#pick-omit}

Utility types can be combined. Read from the inside out:

```ts title="combine.ts" runnable
interface Article {
  id: number;
  title: string;
  body: string;
  views: number;
}

type Draft = Omit<Article, "id" | "views">;
type DraftChanges = Partial<Draft>;
type Preview = Pick<Article, "id" | "title">;

const draft: Draft = { title: "Hello", body: "..." };
const changes: DraftChanges = { title: "Hello, world" };
const preview: Preview = { id: 1, title: draft.title };

console.log({ ...draft, ...changes }.title); // Hello, world
console.log(preview.title); // Hello
```

When do you take `Pick`, and when `Omit`? With `Pick`, a property added later is **not** included, with `Omit` it **is**. For everything that goes to the outside, `Pick` is therefore safer: nobody publishes a new secret field by accident.

## Types do not remove anything {#runtime}

This is the most dangerous misunderstanding of this lesson:

```ts title="leak.ts" runnable
interface User {
  name: string;
  password: string;
}

function toPublic(user: User): Omit<User, "password"> {
  return user;
}

const shown = toPublic({ name: "Nino", password: "secret" });
console.log(JSON.stringify(shown)); // {"name":"Nino","password":"secret"}
```

TypeScript is content: a `User` has everything that the result needs. Having more is permitted. But the password is still in the object, and it is sent along. `Omit` describes, it does not delete. You have to remove the field yourself, for example with `const { password, ...rest } = user`.

## Types from functions {#functions}

Sometimes the function is the source, for instance from a library that does not export its types:

```ts title="from-functions.ts" runnable
async function loadUser(id: number) {
  return { id, name: "Nino", roles: ["editor"] };
}

type Loaded = Awaited<ReturnType<typeof loadUser>>;
type Id = Parameters<typeof loadUser>[0];

const cached: Loaded = { id: 2, name: "Luka", roles: [] };
const wanted: Id = 7;

loadUser(wanted).then((user: Loaded) => console.log(user.name, cached.name)); // Nino Luka
```

- `typeof loadUser` is the type of the function. Utility types need a **type**, and `loadUser` itself is a value.
- `ReturnType` gives what comes back, here `Promise<{...}>`.
- `Awaited` takes out what is inside the promise, as `await` does.

## Types from values {#values}

Often there is a list in the program anyway, for instance for a menu. Do not write it a second time as a union. Derive the union from it:

```ts title="as-const.ts" runnable
const sizes = ["small", "medium", "large"] as const;
type Size = (typeof sizes)[number]; // "small" | "medium" | "large"

const prices: Record<Size, number> = { small: 5, medium: 7, large: 9 };

function isSize(text: string): text is Size {
  return (sizes as readonly string[]).includes(text);
}

const input: string = "medium";
if (isSize(input)) console.log(prices[input]); // 7
console.log(isSize("huge")); // false
```

Without `as const` the type would be `string[]`, because the list could change. With it, TypeScript keeps the exact values. `[number]` then asks: "Which type do you get if you access it with any number?" The answer is the union of all the entries.

With an object you use `keyof typeof prices` accordingly.

## Filtering unions {#unions}

| Utility type        | Example                                     | Result          |
| ------------------- | ------------------------------------------- | --------------- |
| `Exclude<U, X>`     | `Exclude<"a" \| "b" \| "c", "a">`           | `"b" \| "c"`    |
| `Extract<U, X>`     | `Extract<string \| number, number>`         | `number`        |
| `NonNullable<T>`    | `NonNullable<string \| null \| undefined>`  | `string`        |

Do not confuse them: `Omit` removes **properties** from an object, `Exclude` removes **cases** from a union.

## Common mistakes {#mistakes}

:::mistake[Copying the type instead of deriving it]
Two lists of the same properties drift apart. One source, and everything else calculated from it.
:::

:::mistake[Using Omit as protection]
It removes nothing at run time. Passwords and secret fields must really be taken out of the object.
:::

:::mistake[Forgetting typeof]
`ReturnType<loadUser>` is an error, because `loadUser` is a value. `ReturnType<typeof loadUser>` is right.
:::

:::mistake[Nesting too deeply]
`Partial<Omit<Pick<...>, ...>>` in the middle of a parameter is hard to read. Give intermediate results a name.
:::

## Practice {#practice}

::exercise{slug="ts-derive-user-types"}

::exercise{slug="ts-predict-partial"}

::exercise{slug="ts-fix-password-leak"}

::exercise{slug="ts-complete-utility"}

::exercise{slug="ts-equal-types"}

::exercise{slug="ts-role-permissions"}

## Check your knowledge {#check}

::knowledge-check
