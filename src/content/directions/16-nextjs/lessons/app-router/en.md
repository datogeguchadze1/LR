---
title: The App Router
summary: Next.js turns React components into a complete website. Folders become addresses, and files with fixed names become pages, frames and error pages. This lesson shows how to create pages and layouts, link them, read parts of the address and handle pages that do not exist.
objectives:
  - Say which address belongs to which file
  - Share a frame between several pages with layouts
  - Use Link and explain the difference from an ordinary link
  - Build pages for many entries with a dynamic segment, including a 404
---

## What React leaves open {#why}

React shows components. But a website needs more: several addresses, a title for each page, data from a server, and HTML that search engines can read. With React alone you have to look for a tool for every one of these. Next.js is a **framework** that brings the answers with it. It begins with the most visible one: which address shows which component?

:::beginner
Think of a block of flats. The address tells you the way: house 12, third floor, flat 7. In Next.js the **folders** in the folder `app` are this way. In every folder in which somebody lives there is a file `page.jsx`: it is the flat whose door can be opened.

```jsx title="first-app.jsx" runnable
// app/page.jsx
import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Tea House</h1>
      <Link href="/menu">To the menu</Link>
    </main>
  );
}

// app/menu/page.jsx
import Link from "next/link";

export default function Menu() {
  return (
    <main>
      <h1>Menu</h1>
      <p>Green tea, black tea, cake</p>
      <Link href="/">Back</Link>
    </main>
  );
}
```

Run the example. You see a little browser with an address bar. Click on the link, or type `/menu` and press Enter.

| File                  | Address  |
| --------------------- | -------- |
| `app/page.jsx`        | `/`      |
| `app/menu/page.jsx`   | `/menu`  |

Two rules are enough to begin with:

1. The **folder** determines the address, the file is always called `page`.
2. The component must be the **default export**.

In these lessons all the files stand one below the other. A line such as `// app/menu/page.jsx` says where a new file begins. In a real project they would be separate files.
:::

:::deep

## What happens on a click? {#under-the-hood}

On the first visit the server sends finished HTML. It can be seen before any JavaScript has loaded. After that React takes over the page in the browser, which is called **hydration**.

If you click on a `<Link>`, the browser does not load a new page. The router fetches only the description of the part that changes, and React updates the page with it. It even begins before the click: as soon as a `<Link>` comes into view, Next.js loads what it can in advance. This is called prefetching, and it only happens in production.

The layout shared by both pages is **not** rendered again. A text in its search field is therefore still there after the click.

## Route groups and private folders {#groups}

Not every folder should appear in the address. A name in round brackets such as `(shop)` only groups: `app/(shop)/cart/page.jsx` is at `/cart`. In this way different areas can have different layouts. Folders beginning with an underscore such as `_parts` are ignored completely by the router.

In any case, only `page` and `route` make a folder reachable. You may put components, tests and styles beside them without anybody being able to open them.

## Several dynamic parts {#catch-all}

`[...path]` collects all the remaining parts as an array: `app/docs/[...path]/page.jsx` fits `/docs/a/b` with `path` equal to `["a", "b"]`. With double brackets, `[[...path]]`, the address `/docs` fits as well. If several folders match, the more exact one wins: `app/blog/new` before `app/blog/[slug]`.
:::

## Layouts: the frame around pages {#layouts}

The header and the navigation should be on every page, but you want to write them only once. For this there is `layout.jsx`. It receives the page as `children`:

```jsx title="layouts.jsx" runnable
// app/layout.jsx
import Link from "next/link";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link> | <Link href="/account">Account</Link> |{" "}
          <Link href="/account/orders">Orders</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}

// app/page.jsx
export default function Home() {
  return <h1>Home</h1>;
}

// app/account/layout.jsx
export default function AccountLayout({ children }) {
  return (
    <section style={{ borderLeft: "4px solid teal", paddingLeft: 12 }}>
      <p>My account</p>
      {children}
    </section>
  );
}

// app/account/page.jsx
export default function Account() {
  return <h1>Profile</h1>;
}

// app/account/orders/page.jsx
export default function Orders() {
  return <h1>Orders</h1>;
}
```

Layouts are nested like the folders: `/account/orders` is in the layout of `account`, and this one is in the root layout. The **root layout** in `app/layout.jsx` is required. It is the only one that contains `<html>` and `<body>`.

## Link instead of a {#link}

`<Link href="/menu">` creates an ordinary `<a>`, with which the right mouse button and search engines work as usual. But the click is handled by the router:

|                          | `<a href="/menu">`      | `<Link href="/menu">`              |
| ------------------------ | ----------------------- | ---------------------------------- |
| What is loaded?          | The whole page again    | Only the part that changes         |
| State in the layout      | Is lost                 | Remains                            |
| Use it for               | Other websites          | All the pages of your own          |

If you want to change the page from code, for example after a calculation, use `useRouter().push("/menu")` from `next/navigation` in a Client Component.

## One page for many entries {#dynamic}

A shop with a thousand products does not need a thousand folders. A folder name in **square brackets** is a placeholder. What stands there in the address arrives in `params`:

```jsx title="dynamic.jsx" runnable
// app/page.jsx
import Link from "next/link";
import { products } from "@/lib/products";

export default function Home() {
  return (
    <ul>
      {products.map((product) => (
        <li key={product.id}>
          <Link href={`/products/${product.id}`}>{product.name}</Link>
        </li>
      ))}
      <li>
        <Link href="/products/99">A product that does not exist</Link>
      </li>
    </ul>
  );
}

// app/products/[id]/page.jsx
import { notFound } from "next/navigation";
import { products } from "@/lib/products";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Product ${id}` };
}

export default async function Product({ params }) {
  const { id } = await params;
  const product = products.find((p) => p.id === Number(id));
  if (!product) notFound();

  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.price} €</p>
    </main>
  );
}

// app/not-found.jsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>We do not have that</h1>
      <Link href="/">To the overview</Link>
    </main>
  );
}

// lib/products.js
export const products = [
  { id: 1, name: "Tea", price: 4 },
  { id: 2, name: "Cake", price: 7 },
];
```

Four things are new here:

- `params` is a **promise**. So the component is `async`, and you wait with `await`.
- Parts of an address are always **texts**. `Number(id)` turns them into a number.
- `notFound()` breaks off and shows `not-found.jsx`, with the status 404. This file is also shown for addresses that match no folder.
- `@/lib/products` begins at the root of the project. This saves chains such as `../../../lib`.

What follows the question mark in an address, such as `/products?sort=price`, arrives in the second promise: `const { sort } = await searchParams`. Only pages receive it, not layouts.

## Titles and descriptions {#metadata}

Export an object `metadata`, or the function `generateMetadata` as above if the title depends on data. In a layout you can give a pattern for all the pages below:

```jsx
export const metadata = {
  title: { default: "Tea House", template: "%s | Tea House" },
  description: "Tea and cake in Kutaisi",
};
```

A page with `title: "Menu"` is then called `Menu | Tea House` in the browser tab and in search results.

## The files with fixed names {#conventions}

| File            | Shown                                               |
| --------------- | --------------------------------------------------- |
| `page.jsx`      | at this address                                     |
| `layout.jsx`    | around this page and all those below                |
| `loading.jsx`   | while the page is still waiting for data            |
| `error.jsx`     | if an error occurs in it                            |
| `not-found.jsx` | after `notFound()`                                  |
| `route.js`      | not at all: it answers with data instead of a page  |

You will meet the last four in the next lessons.

## Common mistakes {#mistakes}

:::mistake[A folder without page]
`app/about/about.jsx` creates no address. The file must be called `page.jsx`.
:::

:::mistake[Using params without await]
`params.id` is `undefined`, because `params` is a promise. Write `const { id } = await params`.
:::

:::mistake[Comparing a text with a number]
`products.find((p) => p.id === id)` finds nothing if `p.id` is a number. Everything from the address is text.
:::

:::mistake[html in every layout]
Only the root layout contains `<html>` and `<body>`. Nested layouts return ordinary elements.
:::

## Practice {#practice}

The editor contains all the files of the app. Begin a new file with a line such as `// app/about/page.jsx`. The tests visit addresses and follow links.

This simulation knows everything that is needed in these lessons, but it is not the complete Next.js. To get to know the real one, run `npx create-next-app@latest` on your computer.

::exercise{slug="next-first-pages"}

::exercise{slug="next-predict-nesting"}

::exercise{slug="next-fix-product-page"}

::exercise{slug="next-complete-routes"}

::exercise{slug="next-which-routes"}

::exercise{slug="next-blog"}

## Check your knowledge {#check}

::knowledge-check
