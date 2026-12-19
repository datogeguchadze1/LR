---
title: Types and Interfaces
summary: Objects are the heart of every program, and types give them a precise shape. This lesson shows how to describe objects and functions with type and interface, how to build larger shapes from smaller ones, and why TypeScript finds typing errors in some places but not in others.
objectives:
  - Describe objects with type and interface and choose between them
  - Use optional and readonly properties deliberately
  - Combine shapes with extends and &
  - Describe functions and dictionaries with types
---

## One description for the whole program {#why}

A `user` appears in the form, in the list, in the database query and in the e-mail. If every place describes it in its own words, they contradict each other sooner or later. A type with a name is the **one** description that all of them share. If you rename a property there, TypeScript shows you every place that still uses the old name. Renaming turns from a risk into a list that you work through.

:::beginner
A type with a name is like a form with fixed fields. "Book" means: there is a title, an author and a number of pages. Whoever fills in the form cannot forget a field and cannot invent one.

```ts
interface Book {
  title: string;
  author: string;
  pages: number;
}

const book: Book = { title: "Dune", author: "Frank Herbert", pages: 612 };
```

From now on `Book` is a word that TypeScript understands. You can use it wherever you would otherwise have written `{ title: string; author: string; pages: number }`: for parameters, return values and lists (`Book[]`).

There are two ways to fill out such a form:

| Notation                      | Read as                              |
| ----------------------------- | ------------------------------------ |
| `interface Book { ... }`      | "A Book looks like this"             |
| `type Book = { ... }`         | "Book is another name for this type" |

For objects both do the same. The differences come further below, and they are smaller than many discussions suggest.
:::

:::deep

## Interfaces can be extended later {#merging}

Two interfaces with the same name in the same scope are **merged** into one. With `type` this is an error. Libraries use this so that you can add to their types, for example your own fields in the session of a login library. In your own code it is rather a trap: whoever accidentally uses a name that already exists globally, such as `Event` or `Request`, extends the built-in type instead of getting an error. In a file with `import` or `export` this does not happen, because it is a module of its own.

## extends checks, & does not {#conflict}

If an interface changes a property incompatibly with `extends`, TypeScript reports this immediately. An intersection with `&` does not report anything. `{ id: string } & { id: number }` is permitted, but `id` then has the type `never`, and nobody can ever create such an object. The error appears only later, at the place of use. For extending objects, `extends` is therefore the safer choice. It is also faster for the compiler, because it can remember the result.

## Readonly is not deep {#readonly-deep}

`readonly` protects only the property itself. With `readonly tags: string[]` you cannot assign a new list, but `tags.push("x")` is still allowed. For this there is `readonly string[]`, a list without the methods that change it. Neither exists at run time. Real protection is given by `Object.freeze`.
:::

## Optional and read-only {#modifiers}

```ts title="account.ts" runnable
interface Account {
  readonly id: number;
  name: string;
  phone?: string;
}

function contact(account: Account): string {
  return account.phone ?? `no phone for ${account.name}`;
}

const account: Account = { id: 1, name: "Nino" };
account.name = "Nini";
account.id = 2; // error

console.log(contact(account)); // no phone for Nini
```

`?` means: the property may be missing. `readonly` means: after creation nobody may assign it again. As you can see, the program still runs, because TypeScript only warns. `id` really has changed.

## Building larger shapes {#combining}

Do not copy properties. An interface can **extend** another one, and types can be joined with `&`:

```ts title="extend.ts" runnable
interface Product {
  name: string;
  price: number;
}

interface Book extends Product {
  pages: number;
}

type Discounted = Product & { oldPrice: number };

const book: Book = { name: "Dune", price: 20, pages: 612 };
const lamp: Discounted = { name: "Lamp", price: 30, oldPrice: 45 };

function label(product: Product): string {
  return `${product.name}: ${product.price}`;
}

console.log(label(book)); // Dune: 20
console.log(label(lamp)); // Lamp: 30
```

`label` wants a `Product` and gets a `Book`. That is right, because a book has everything that a product needs. Having **more** does no harm.

## Typing errors in object literals {#excess}

But then why does TypeScript object here?

```ts title="excess.ts" runnable
interface Options {
  color: string;
  width?: number;
}

function draw(options: Options): string {
  return `${options.color}, ${options.width ?? 100}`;
}

console.log(draw({ color: "red", widht: 50 })); // error

const saved = { color: "blue", widht: 50 };
console.log(draw(saved)); // blue, 100
```

With an object that you write **directly** at the point of use, a property that nobody knows is almost certainly a typing error. So TypeScript checks especially strictly here. This is called the excess property check. With `saved`, the object could have other purposes, so the additional property is allowed, and the typing error remains undiscovered. You get the strict check there too if you annotate it: `const saved: Options = ...`.

## Functions have types too {#functions}

```ts title="functions.ts" runnable
type Compare = (a: number, b: number) => number;

const ascending: Compare = (a, b) => a - b;

interface Button {
  label: string;
  onClick: (times: number) => void;
}

const button: Button = {
  label: "Save",
  onClick: (times) => console.log(`clicked ${times} times`),
};

console.log([3, 1, 2].sort(ascending).join(" ")); // 1 2 3
button.onClick(2); // clicked 2 times
```

In the type, the arrow separates the parameters from the **result**. Inside `ascending` you need no annotations, because `Compare` already says what `a` and `b` are.

## Objects as dictionaries {#records}

Sometimes you do not know the names of the properties, only their kind: for each country a number, for each word its frequency.

```ts title="record.ts" runnable
const population: Record<string, number> = { Georgia: 3.7, Armenia: 3 };
population.Estonia = 1.4;

let sum = 0;
for (const country in population) sum += population[country];

console.log(sum.toFixed(1)); // 8.1
console.log(population.Atlantis); // undefined
```

`Record<string, number>` means: any text as a key, a number as a value. The last line shows the catch: TypeScript claims that `population.Atlantis` is a number. For real dictionaries a `Map` is more honest, because its `get` returns `number | undefined`.

## type or interface? {#choose}

| You want to                                      | Use                  |
| ------------------------------------------------ | -------------------- |
| Describe an object or a class                    | Either of the two    |
| Extend an object                                 | `interface extends`  |
| Combine alternatives: `"small" \| "large"`       | Only `type`          |
| Name a function, a tuple or a simple value       | `type`               |
| Allow others to add to your type later           | Only `interface`     |

More important than the choice is that a project sticks to **one** rule. The TypeScript handbook suggests: `interface` until you need something that only `type` can do.

## Common mistakes {#mistakes}

:::mistake[Making everything optional]
With `?` on every property TypeScript accepts even `{}`. Make optional only what can really be missing.
:::

:::mistake[An index signature to calm the compiler]
`[key: string]: any` accepts every property, including every typing error. Add the missing property instead.
:::

:::mistake[Prefixing names with I]
`IUser` comes from other languages. In TypeScript the interface is simply called `User`.
:::

:::mistake[Relying on readonly at run time]
It is only a note to the compiler. Ordinary JavaScript can change the property at any time.
:::

## Practice {#practice}

::exercise{slug="ts-library-model"}

::exercise{slug="ts-predict-readonly"}

::exercise{slug="ts-fix-open-options"}

::exercise{slug="ts-complete-interface"}

::exercise{slug="ts-type-or-interface"}

::exercise{slug="ts-create-counter"}

## Check your knowledge {#check}

::knowledge-check
