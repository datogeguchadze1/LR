---
title: Server and Client Components
summary: In Next.js some components run only on the server and others in the browser too. This lesson shows which kind is suitable for what, where the border between them lies, what may cross it, and how to keep secrets on the server.
objectives:
  - Decide whether a component belongs on the server or the client
  - Set the border with "use client" as deep in the tree as possible
  - Know which props may cross the border
  - Nest server content inside Client Components and protect secrets
---

## Two places for your code {#why}

With React alone, all the components run in the browser. So the browser has to load all their code, and it cannot read a database, because everybody could read the password. Next.js turns this round: components run on the **server** at first, and only what has to react to clicks and typing also goes to the browser.

:::beginner
Think of a restaurant. The **kitchen** is the server: there are the supplies and the secret recipes, and guests do not go in. The **table** is the browser: here guests can act, for example with the salt shaker. The kitchen sends finished plates. It does not send the fridge.

```jsx title="kitchen.jsx" runnable
// app/page.jsx
import Salt from "./salt";

const recipe = { name: "Khachapuri", secret: "a pinch of nutmeg" };

export default function Page() {
  console.log("cooking", recipe.secret);
  return (
    <main>
      <h1>{recipe.name}</h1>
      <Salt />
    </main>
  );
}

// app/salt.jsx
"use client";

import { useState } from "react";

export default function Salt() {
  const [shakes, setShakes] = useState(0);
  return <button onClick={() => setShakes(shakes + 1)}>Salt: {shakes}</button>;
}
```

Run the example and look at the output. `[server]` marks what happened on the server. The browser receives the heading, but neither the variable `recipe` nor the secret in it.

- Without any special mark, a component is a **Server Component**.
- With `"use client"` in the first line of the file it becomes a **Client Component**. Only there do `useState`, `useEffect` and `onClick` work.
:::

:::deep

## What goes over the network? {#under-the-hood}

The server does not send Server Components as code but as their **result**: a description of the elements, called the RSC payload. For Client Components it contains a placeholder with a reference to the JavaScript file, and the props. React puts both together in the browser.

On the first visit, the server also renders Client Components once, in order to send finished HTML. So "client" means: **also** in the browser. Code that uses `window` while rendering therefore fails on the server. Put it into an effect or a handler, because these only run in the browser.

## Two module graphs {#graphs}

`"use client"` marks a **border** between two worlds of modules. Everything that a Client Component imports belongs to the client, even without a mark of its own. A file such as `lib/format.js` that both sides import exists twice, once in each world. A variable in it is therefore not shared between server and browser.
:::

## Which kind for what? {#which}

| You need                                          | Kind   |
| ------------------------------------------------- | ------ |
| `useState`, `useEffect` and other such hooks      | Client |
| `onClick`, `onChange` and other handlers          | Client |
| `localStorage`, `window`, the position            | Client |
| Data from a database or a file                    | Server |
| Keys and passwords                                | Server |
| Only showing something, texts and layout          | Server |

Begin on the server. Only when something from the first three rows is needed do you need a Client Component.

## The border as deep as possible {#deep}

If a page with a lot of text contains a single button for likes, do not mark the **page** with `"use client"`, but only the **button**. Otherwise the whole page and everything that it imports wanders into the browser, and you can no longer read data directly in it.

```jsx title="border.jsx" runnable
// app/page.jsx
import LikeButton from "./like-button";
import { findArticle } from "@/lib/articles";

export default async function Page() {
  const article = await findArticle(1);
  return (
    <article>
      <h1>{article.title}</h1>
      <p>{article.text}</p>
      <LikeButton initialLikes={article.likes} />
    </article>
  );
}

// app/like-button.jsx
"use client";

import { useState } from "react";

export default function LikeButton({ initialLikes }) {
  const [likes, setLikes] = useState(initialLikes);
  return <button onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>;
}

// lib/articles.js
const articles = [{ id: 1, title: "Tea from Guria", text: "Grown by hand...", likes: 12 }];

export async function findArticle(id) {
  return articles.find((article) => article.id === id);
}
```

The page reads the data and passes on only one number.

## What may cross the border {#props}

Props from a Server to a Client Component travel over the network. So they have to be turned into text and back. This works with texts, numbers, booleans, `null`, arrays, simple objects, `Date`, `Map`, `Set` and promises. It does **not** work with:

- **functions** such as `format={(x) => x + " €"}`. Exceptions are Server Actions, which you will get to know later.
- **instances of your own classes**.

```jsx title="border-error.jsx"
// Server Component: both lines fail
<Price format={(value) => `${value} €`} />
<button onClick={() => alert("hi")}>Hi</button>
```

The second line fails as well, because a handler would have to run in the browser. Instead of a function, pass a simple value such as `currency="EUR"`, and let the Client Component do the formatting.

And note: whatever you pass is **visible** to the visitor, even if it is not displayed. Never pass the whole `user` from the database but only the fields that are needed.

## Server content inside a Client Component {#children}

A Client Component cannot import a Server Component. But it can **receive** finished server content, as `children` or as another prop:

```jsx title="children.jsx" runnable
// app/page.jsx
import Panel from "./panel";
import Reviews from "./reviews";

export default function Page() {
  return (
    <Panel title="Reviews">
      <Reviews />
    </Panel>
  );
}

// app/panel.jsx
"use client";

import { useState } from "react";

export default function Panel({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{title}</button>
      {open && children}
    </section>
  );
}

// app/reviews.jsx
export default async function Reviews() {
  console.log("reading reviews from the database");
  return <p>★★★★★ Wonderful tea!</p>;
}
```

`Panel` only decides **whether** its content can be seen. It does not know what it is. `Reviews` runs once on the server, and opening and closing does not repeat it.

In the same way you provide a context for the whole app: a Client Component `ThemeProvider` with `children`, which the root layout puts around the page. Server Components themselves cannot read a context.

## Protecting secrets {#server-only}

It is easily done: somebody imports a file with a database query into a Client Component. With one line you turn this into an error when building:

```js title="lib/orders.js"
import "server-only";

export async function getOrders() {
  return query("select * from orders", process.env.DATABASE_URL);
}
```

Environment variables are protected too. Only those whose name begins with `NEXT_PUBLIC_` reach the browser. All the others are empty there.

## Common mistakes {#mistakes}

:::mistake["use client" everywhere]
Then you give away the advantages of Next.js: the browser has to load everything, and data need a detour. Mark only what is interactive.
:::

:::mistake["use client" below the imports]
The directive must be the **first** line of the file. Further down it is an ordinary text without effect.
:::

:::mistake[Using window while rendering]
`const width = window.innerWidth` in a Client Component fails on the server, where the first HTML is made. Read it in an effect.
:::

:::mistake[Passing on whole records]
`<Profile user={user} />` sends every column to the browser, including the password hash. Choose: `<Profile name={user.name} />`.
:::

## Practice {#practice}

Output from the server is marked with `[server]`.

::exercise{slug="next-like-button"}

::exercise{slug="next-predict-environment"}

::exercise{slug="next-fix-border"}

::exercise{slug="next-complete-border"}

::exercise{slug="next-server-or-client"}

::exercise{slug="next-server-inside-client"}

## Check your knowledge {#check}

::knowledge-check
