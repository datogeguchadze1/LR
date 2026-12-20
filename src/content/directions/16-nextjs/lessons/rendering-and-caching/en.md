---
title: Rendering and Caching
summary: The fastest page is the one that is already finished. This lesson shows how Next.js prepares parts of a page in advance, how you keep expensive results with use cache, for how long they apply, and how you throw away exactly the right ones after a change.
objectives:
  - Distinguish static, cached and request-dependent parts of a page
  - Cache functions with use cache and give them a lifetime
  - Mark cached data with tags and renew them on purpose
  - Choose between updateTag and revalidateTag
---

## The same work a thousand times {#why}

A menu changes once a month. Nevertheless the server asks the database for it at every visit, a thousand times a day, always with the same result. That costs time and money. On the other hand, the contents of a shopping cart must never come from a memory that others see too. Caching means deciding for every part: how **fresh** must this be, and **for whom** does it apply?

:::beginner
Think of a bakery. Some things are made once in the morning and wait in the display: whoever comes gets them immediately. That is the **cache**. A birthday cake with a name is only made when somebody orders it. And if the recipe changes, somebody has to clear out the display.

```jsx title="use-cache.jsx" runnable
// app/page.jsx
import Link from "next/link";
import { cacheLife } from "next/cache";

let queries = 0;

async function getMenu() {
  "use cache";
  cacheLife("hours");
  queries += 1;
  console.log("asking the database, query", queries);
  await new Promise((resolve) => setTimeout(resolve, 1000));
  return ["Tea", "Cake", "Khachapuri"];
}

export default async function Page() {
  const menu = await getMenu();
  return (
    <main>
      <p>{menu.join(", ")}</p>
      <Link href={`/?visit=${Math.random()}`}>Visit again</Link>
    </main>
  );
}
```

The first visit takes a second. Click on the link: now the page is there at once, and the database is not asked again.

1. `"use cache"` in the first line of an `async` function: keep the result.
2. `cacheLife("hours")`: for how long it applies.
:::

:::deep

## What is the key? {#under-the-hood}

Every entry in the cache has a key. It consists of the function and its **arguments**. `getProduct(1)` and `getProduct(2)` are two entries. So arguments must be simple values that can be turned into text, as at the border to the client. If a function uses variables from outside, such as the `id` of the surrounding component, they belong to the key as well.

From this follows a rule: the more different the arguments, the less the cache is of use. `getGreeting(userName, time)` would create a new entry each time.

## Where is it stored? {#where}

By default the entries are in the memory of the server process. On platforms that start many short-lived processes, this memory is often empty again. For these there is `"use cache: remote"`, with a shared store. Entries that were made when building the app, on the other hand, are always there.

## Three lengths of time {#times}

Every lifetime has three parts. `stale`: for so long the **browser** uses its copy without asking. `revalidate`: after this time the server still delivers the old result but renews it in the background. `expire`: after this time the old one is not delivered any more, and the visitor waits. Instead of a name you can give your own values in seconds: `cacheLife({ revalidate: 60, expire: 3600 })`.
:::

## Three kinds of content {#kinds}

With the setting `cacheComponents: true`, Next.js divides every page into three kinds:

| Kind                      | Example                           | When is it made?                           |
| ------------------------- | --------------------------------- | ------------------------------------------ |
| **Static**                | Heading, navigation               | When building the app                      |
| **Cached**                | Menu, articles, prices            | When building or at the first visit, then for a while |
| **Dependent on the request** | Name of the user, cart         | At every visit                             |

The first two form the **static shell**. It is finished before anybody comes, and can be sent immediately. The third kind follows later, and for this it needs a `<Suspense>` with a replacement. This combination is called **Partial Prerendering**.

```jsx title="shell.jsx" runnable
// app/page.jsx
import { Suspense } from "react";
import { cookies } from "next/headers";
import { cacheLife } from "next/cache";

export default function Page() {
  return (
    <main>
      <h1>Tea House</h1>
      <Menu />
      <Suspense fallback={<p>Looking for your table...</p>}>
        <Reservation />
      </Suspense>
    </main>
  );
}

async function Menu() {
  "use cache";
  cacheLife("days");
  return <p>Tea, cake, khachapuri</p>;
}

async function Reservation() {
  const name = (await cookies()).get("name")?.value;
  await new Promise((resolve) => setTimeout(resolve, 800));
  return <p>{name ? `A table is reserved for ${name}` : "No reservation"}</p>;
}
```

A component can be cached too, as `Menu` shows. `cookies()`, `headers()`, `searchParams` and queries without a cache depend on the request. If one of them is **outside** a `<Suspense>`, it holds up the whole page, and Next.js reports: "Uncached data was accessed outside of `<Suspense>`".

## No personal data in the cache {#personal}

An entry applies to **all** visitors. So `cookies()` and `headers()` are forbidden in a function with `"use cache"`. If you need a value from them, read it outside and pass it on as an argument:

```jsx
async function Orders() {
  const userId = (await cookies()).get("userId")?.value;
  return <OrderList userId={userId} />; // the argument is part of the key
}
```

Then every user has an entry of their own. For things that are only called up once or twice, it is better to do without the cache.

## Lifetimes {#life}

| Name        | Renewed after | Suitable for                        |
| ----------- | ------------- | ----------------------------------- |
| `"seconds"` | 1 second      | Share prices, scores                |
| `"minutes"` | 1 minute      | News, comments                      |
| `"hours"`   | 1 hour        | Weather, stock levels               |
| `"days"`    | 1 day         | Blog posts                          |
| `"weeks"`   | 1 week        | Help pages                          |
| `"max"`     | 30 days       | What you only renew on purpose      |

After this time the next visitor still gets the **old** result, immediately. In the background the new one is made, and the visitor after that sees it. This is called *stale-while-revalidate*: nobody has to wait, but somebody sees something slightly out of date.

## Renewing on purpose {#tags}

If the owner changes a price, nobody wants to wait an hour. Give the entries a **tag** and throw them away by it:

```jsx title="tags.jsx" runnable
// app/page.jsx
import { cacheLife, cacheTag, updateTag } from "next/cache";
import { prices } from "@/lib/prices";

async function getPrice(product) {
  "use cache";
  cacheLife("max");
  cacheTag(`price-${product}`);
  console.log("reading the price of", product);
  return prices[product];
}

async function raisePrice(product) {
  "use server";
  prices[product] += 1;
  updateTag(`price-${product}`);
}

export default async function Page() {
  return (
    <main>
      {["tea", "cake"].map(async (product) => (
        <form key={product} action={raisePrice.bind(null, product)}>
          {product}: {await getPrice(product)} € <button>Raise</button>
        </form>
      ))}
    </main>
  );
}

// lib/prices.js
export const prices = { tea: 4, cake: 7 };
```

Click on one of the buttons and look at the output: only this one price is read again.

|                         | `updateTag("menu")`                            | `revalidateTag("menu", "max")`                 |
| ----------------------- | ---------------------------------------------- | ---------------------------------------------- |
| What happens?           | The entry is gone at once                      | The entry counts as out of date                |
| The next visitor        | waits for the new result                       | still sees the old one, the next but one the new |
| Where allowed?          | Only in Server Actions                         | Also in Route Handlers                         |
| Suitable for            | Somebody wants to see **their own** change     | A message from outside, such as a webhook      |

If you do not know the tags, `revalidatePath("/menu")` throws away everything that was cached for this address.

## Pages with parameters {#static-params}

For `/products/[id]` Next.js does not know when building which numbers there are. The function `generateStaticParams` names them, and these pages are then finished in advance:

```jsx title="app/products/[id]/page.jsx"
export async function generateStaticParams() {
  const products = await getPopularProducts();
  return products.map((product) => ({ id: String(product.id) }));
}
```

All the others are made at the first visit. After `next build` a table shows which addresses are static and which are not.

## Common mistakes {#mistakes}

:::mistake[Caching as the first measure]
First make the query itself fast. A cache hides a slow query only until it is empty.
:::

:::mistake[Forgetting the tag when writing]
The price is changed in the database, but the page shows the old one. Every action that changes data needs the matching `updateTag`.
:::

:::mistake[One tag for everything]
If everything is called `"data"`, a small change empties the whole cache. Use fine tags such as `product-7`, and additionally a coarse one such as `products` for the list.
:::

:::mistake[Personal data in a cached function]
A name that reaches the result by a detour is shown to the next visitor too. Only cache what all may see, or make the user part of the key.
:::

## Practice {#practice}

The exercises run with `cacheComponents: true`. In the tests, time passes as if on command, and `[server]` shows every query.

::exercise{slug="next-cached-menu"}

::exercise{slug="next-predict-cache"}

::exercise{slug="next-fix-shell"}

::exercise{slug="next-complete-cache"}

::exercise{slug="next-what-to-cache"}

::exercise{slug="next-price-update"}

## Check your knowledge {#check}

::knowledge-check
