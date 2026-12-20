---
title: Data Fetching
summary: A Server Component can simply wait for its data with await. This lesson shows how to load data this way, how to start several requests at the same time, how to show the fast parts of a page before the slow ones, and what happens when something goes wrong.
objectives:
  - Load data in async Server Components
  - Recognise waterfalls and start requests in parallel
  - Stream slow parts with Suspense and loading files
  - Catch errors with error files and offer a second attempt
---

## Data without useEffect {#why}

In the React lessons you loaded data in an effect: first show an empty page, then load the JavaScript, then send the request, and only then is something to be seen. You needed state for waiting and errors, and protection against answers that arrive too late. In a Server Component all this disappears. It is a function on the server, close to the database, and it may simply **wait**.

:::beginner
Imagine you order a parcel. With `useEffect` an empty box arrives first, with a note: "Please order the content yourself now." With a Server Component the parcel is packed before it is sent.

```jsx title="orders.jsx" runnable
// app/page.jsx
import { getOrders } from "@/lib/db";

export default async function Page() {
  const orders = await getOrders();

  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          {order.item}: {order.price} €
        </li>
      ))}
    </ul>
  );
}

// lib/db.js
export async function getOrders() {
  await new Promise((resolve) => setTimeout(resolve, 300)); // the database
  return [
    { id: 1, item: "Tea", price: 4 },
    { id: 2, item: "Cake", price: 7 },
  ];
}
```

The component is `async`, and the data are in an ordinary variable. No state, no effect. Only Server Components can do this.
:::

:::deep

## Streaming {#under-the-hood}

The server sends the HTML in pieces over **one** connection that remains open. First comes everything that is ready, with the replacement content at the places that are still waiting. As soon as a part is finished, it follows, together with a tiny script that puts it into the right place.

This has one consequence: the status code is sent at the very beginning. If `notFound()` is only called when part of the page has already been sent, the status remains 200. So check what decides about the existence of the page **before** the first `<Suspense>`.

## Asking twice, loading once {#memo}

If the header and the page both need the signed-in user, each may load the data for itself. `fetch` requests with the same address are sent only once per page view. For databases, `cache` from React does the same:

```js title="lib/user.js"
import { cache } from "react";

export const getUser = cache(async (id) => db.users.find(id));
```

This memory applies only to **one** request. The next visitor begins with an empty one. Do not confuse it with the cache over several requests that is the subject of a later lesson.

## Passing on a promise {#use}

A Server Component can also start a request without waiting and pass the **promise** to a Client Component. This one reads it with `use(promise)` from React, and `<Suspense>` shows something in the meantime. It is useful if interactive components need the data.
:::

## From another service {#fetch}

If the data come from a service on the internet, use `fetch` as usual. Check `ok`, because `fetch` does not fail with a status such as 404 or 500:

```jsx title="app/rates/page.jsx"
export default async function Rates() {
  const response = await fetch("https://api.example.com/rates");
  if (!response.ok) throw new Error("The rates cannot be loaded");
  const rates = await response.json();

  return <p>1 € = {rates.gel} ₾</p>;
}
```

Your own database needs no `fetch` and no detour via an address of your own app. Call the function directly: you are already on the server.

## Waterfalls {#waterfall}

Every `await` waits until the previous one has finished. If two requests do not depend on each other, this is a waste of time:

```jsx title="waterfall.jsx" runnable
// app/page.jsx
import { getAlbums, getArtist } from "@/lib/music";

export default async function Page() {
  // One after the other: 800 ms
  // const artist = await getArtist();
  // const albums = await getAlbums();

  // At the same time: 400 ms
  const [artist, albums] = await Promise.all([getArtist(), getAlbums()]);

  return (
    <p>
      {artist}: {albums.join(", ")}
    </p>
  );
}

// lib/music.js
async function slow(name, value) {
  console.log("start", name);
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log("end", name);
  return value;
}

export const getArtist = () => slow("artist", "Hamlet Gonashvili");
export const getAlbums = () => slow("albums", ["Orovela", "Georgian Voices"]);
```

The output shows that both start before either of them ends. With the variant in the comments, "start albums" would only appear after "end artist". This is called a **waterfall**. With `Promise.all` both begin at once, and you wait only for the slower one.

If the second request needs the result of the first, for example the number of the artist, then waiting is right.

## Fast parts first {#suspense}

`Promise.all` does not help if one part is simply slow. Then the whole page waits for it. With `<Suspense>` you separate it: the rest is shown at once, and the slow part follows.

```jsx title="suspense.jsx" runnable
// app/page.jsx
import { Suspense } from "react";

export default function Page() {
  return (
    <main>
      <h1>Green tea</h1>
      <p>From the hills of Guria</p>
      <Suspense fallback={<p>Loading reviews...</p>}>
        <Reviews />
      </Suspense>
    </main>
  );
}

async function Reviews() {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return <p>★★★★★ Wonderful!</p>;
}
```

For this to work, the waiting must take place **inside** the boundary, in a component of its own. If `Page` itself wrote `await getReviews()`, the whole page would wait, and `<Suspense>` would have nothing to do.

## loading.jsx: a boundary around the page {#loading}

If the whole content of a page has to wait, put a file `loading.jsx` beside it. Next.js then puts `<Suspense>` around the page by itself:

```jsx title="loading.jsx" runnable
// app/layout.jsx
import Link from "next/link";

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <Link href="/">Home</Link> | <Link href="/stats">Statistics</Link>
        {children}
      </body>
    </html>
  );
}

// app/page.jsx
export default function Home() {
  return <h1>Home</h1>;
}

// app/stats/loading.jsx
export default function Loading() {
  return <p>Counting...</p>;
}

// app/stats/page.jsx
export default async function Stats() {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return <h1>1204 visitors</h1>;
}
```

Click on `Statistics`: the click has an effect **at once**, although the data take time. The layout remains usable. Good placeholders have about the size of the later content, so that nothing jumps.

## When something goes wrong {#errors}

If a Server Component throws an error, the nearest `error.jsx` catches it. The layout above it remains. The file must be a Client Component and receives the error and a function `retry`, which renders this part on the server again:

```jsx title="error.jsx" runnable
// app/page.jsx
let attempts = 0;

export default async function Page() {
  attempts += 1;
  if (attempts % 2 === 1) throw new Error("The database is asleep"); // error on purpose
  return <h1>Success at attempt {attempts}</h1>;
}

// app/error.jsx
"use client";

export default function ErrorPage({ error, retry }) {
  return (
    <div role="alert">
      <p>Sorry, that did not work: {error.message}</p>
      <button onClick={() => retry()}>Try again</button>
    </div>
  );
}
```

In production Next.js does **not** show the text of errors from the server, because it could contain secrets. The visitor receives a general message and a number, and you find the details in the log of the server under this number. So write a text of your own for the visitors.

Distinguish between two kinds of problems:

| Problem                                            | Solution                                  |
| -------------------------------------------------- | ----------------------------------------- |
| **Expected**: the product does not exist           | `notFound()`                              |
| **Expected**: the search has no results            | An ordinary message with `if`             |
| **Unexpected**: the database does not answer       | `throw`, and `error.jsx` catches it       |

## Common mistakes {#mistakes}

:::mistake[await beside the Suspense]
`const reviews = await getReviews()` in the page blocks the whole page, even if `<Suspense>` follows below. Move the `await` into the component inside the boundary.
:::

:::mistake[An async Client Component]
Only Server Components may be `async`. If a Client Component needs data, pass them to it as props.
:::

:::mistake[Asking your own app with fetch]
`fetch("http://localhost:3000/api/orders")` in a Server Component is a detour through the network. Import the function that reads the data.
:::

:::mistake[error.jsx without "use client"]
Error boundaries are Client Components, because they have to react in the browser. Next.js reports this mistake when building.
:::

## Practice {#practice}

The tests look at the page while it is still waiting, and again afterwards.

::exercise{slug="next-orders-page"}

::exercise{slug="next-predict-parallel"}

::exercise{slug="next-fix-waterfall"}

::exercise{slug="next-complete-streaming"}

::exercise{slug="next-where-to-load"}

::exercise{slug="next-dashboard"}

## Check your knowledge {#check}

::knowledge-check
