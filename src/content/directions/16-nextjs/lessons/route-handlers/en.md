---
title: Route Handlers
summary: Not only people with a browser want something from your app, but also mobile apps, payment services and other programs. For them you write Route Handlers, which answer a request with data instead of a page. This lesson shows how to read requests, answer with the right status, and when you do not need a handler at all.
objectives:
  - Create an address that answers with JSON
  - Read parameters, headers and the body of a request
  - Answer with suitable status codes and refuse wrong input
  - Choose between a Server Component, a Server Action and a Route Handler
---

## An entrance for programs {#why}

Pages are made for eyes. A mobile app cannot do anything with HTML, and a payment service that wants to report "the money has arrived" does not click on a button. Both need an address to which they send a **request** and from which they receive data. In Next.js this is a file called `route.js`.

:::beginner
Think of a shop with two doors. Through the front door come customers, and they see a nice shop window: these are the pages. At the back is the delivery entrance: no decoration, only papers with clear fields. This is where programs come in.

```jsx title="first-route.jsx" runnable
// app/page.jsx
export default function Home() {
  return (
    <main>
      <h1>Tea House</h1>
      <a href="/api/products">The data for programs</a>
    </main>
  );
}

// app/api/products/route.js
const products = [
  { id: 1, name: "Tea", price: 4 },
  { id: 2, name: "Cake", price: 7 },
];

export async function GET() {
  return Response.json(products);
}
```

Run the example and follow the link. Instead of a page, you see the bare data.

- The **folder** determines the address, as with pages. The name `api` is only a custom.
- The **name of the function** is the HTTP method: `GET` for reading, `POST` for creating, `PATCH` for changing, `DELETE` for deleting.
- `Response.json(...)` turns the data into an answer.
:::

:::deep

## Only standards {#under-the-hood}

`Request` and `Response` are not inventions of Next.js but the same objects that you know from `fetch`, only seen from the other side. Next.js adds `NextRequest` with conveniences such as `request.nextUrl.searchParams` and `request.cookies`, and `NextResponse` with `cookies.set`. What you learn here also applies to Deno, Bun and many other servers.

If a method is missing in the file, Next.js answers with the status **405** by itself, and with `Allow` it names the permitted ones. `HEAD` and `OPTIONS` are derived from what is there.

## Not a page {#no-page}

Route Handlers have no layout, and `<Link>` does not lead to them. Use an ordinary `<a>` for downloads. A folder cannot contain `page.jsx` and `route.js` at the same time, because then it would be unclear who answers.

## Streaming answers {#streaming}

A response may also be a stream. So you can deliver large files without loading them completely into memory, or send the words of an AI model one after the other:

```js
const stream = new ReadableStream({
  async start(controller) {
    for await (const word of generateText()) controller.enqueue(encoder.encode(word));
    controller.close();
  },
});
return new Response(stream, { headers: { "Content-Type": "text/plain" } });
```
:::

## Reading the request {#request}

A request can bring data in four places:

| Place                          | Example                     | Reading                                              |
| ------------------------------ | --------------------------- | ---------------------------------------------------- |
| In the path                    | `/api/products/7`           | `const { id } = await params`                        |
| After the question mark        | `/api/products?max=5`       | `request.nextUrl.searchParams.get("max")`            |
| In the headers                 | `Authorization: Bearer ...` | `request.headers.get("authorization")`               |
| In the body                    | `{ "name": "Tea" }`         | `await request.json()`                               |

```js title="app/api/products/[id]/route.js"
export async function GET(request, { params }) {
  const { id } = await params;
  const product = await findProduct(Number(id));

  if (!product) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(product);
}
```

The request is the first argument, `params` is in the second. As with pages it is a promise, and all its values are texts.

## Answering clearly {#status}

A program does not read error messages, it looks at the **status**. So `200` with `{ error: "..." }` is misleading. The second argument of `Response.json` sets it:

| Status | Meaning                                     | Example                             |
| ------ | ------------------------------------------- | ----------------------------------- |
| 200    | Everything is fine                          | Here are the data                   |
| 201    | Created                                     | After a successful `POST`           |
| 204    | Done, without content                       | After `DELETE`, `new Response(null, { status: 204 })` |
| 400    | The request makes no sense                  | Broken JSON, missing field          |
| 401    | Who are you?                                | No or wrong key                     |
| 403    | I know you, but you may not do this         | Somebody else's order               |
| 404    | Does not exist                              | Unknown number                      |
| 500    | Our mistake                                 | Next.js sends it after a `throw`    |

## Never trust the body {#validation}

The body comes from outside, so it can contain anything, even text that is not JSON. Then `request.json()` throws, and without precautions the sender receives a 500, although the mistake was theirs:

```jsx title="create.jsx" runnable
// app/page.jsx
import Tester from "./tester";

export default function Page() {
  return <Tester />;
}

// app/tester.jsx
"use client";

import { useState } from "react";

export default function Tester() {
  const [answer, setAnswer] = useState("");

  async function send(body) {
    const response = await fetch("/api/products", { method: "POST", body });
    setAnswer(`${response.status}: ${await response.text()}`);
  }

  return (
    <main>
      <button onClick={() => send('{ "name": "Juice", "price": 3 }')}>Right</button>{" "}
      <button onClick={() => send('{ "name": "" }')}>Field missing</button>{" "}
      <button onClick={() => send("{ name: ")}>Broken</button>
      <p>{answer}</p>
    </main>
  );
}

// app/api/products/route.js
export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return Response.json({ error: "name is missing" }, { status: 400 });
  }
  if (typeof body.price !== "number" || body.price < 0) {
    return Response.json({ error: "price must be a positive number" }, { status: 400 });
  }

  // Take over only known fields, never the whole body.
  const product = { id: 3, name: body.name.trim(), price: body.price };
  return Response.json(product, { status: 201 });
}
```

`{ ...body }` would be dangerous: a sender could add `isAdmin: true` or their own `id`. Choose the fields one by one.

## Do I need a handler at all? {#when}

In older projects every page asks its own API. In the App Router this is usually unnecessary:

| Task                                              | Solution              |
| ------------------------------------------------- | --------------------- |
| A page shows data                                 | Server Component      |
| A form or a button changes data                   | Server Action         |
| A mobile app or another website needs data        | Route Handler         |
| A service reports an event (**webhook**)          | Route Handler         |
| Downloads, RSS, a file made on demand             | Route Handler         |
| A Client Component loads while somebody is typing | Route Handler         |

A webhook is a call in the opposite direction: you give a payment service an address, and it sends a `POST` there when something happens. Such addresses are public, so check a signature or a secret key. And count on the same message arriving **twice**, because services send again if they receive no answer.

## Common mistakes {#mistakes}

:::mistake[Default export]
`export default function handler()` belongs to the old Pages Router. Here the functions are called `GET`, `POST` and so on, and are exported by name.
:::

:::mistake[Forgetting return]
A handler without `return` leads to an error: "No response is returned from route handler". Every branch needs an answer.
:::

:::mistake[Errors with the status 200]
The receiver checks `response.ok` and takes the error message for data. Always set a suitable status.
:::

:::mistake[A handler only for your own page]
If only your own Server Component calls the address, leave it out and call the function directly.
:::

## Practice {#practice}

The tests send requests to your addresses. In the preview you can open `GET` addresses with the address bar.

::exercise{slug="next-products-api"}

::exercise{slug="next-predict-status"}

::exercise{slug="next-fix-review-api"}

::exercise{slug="next-complete-handler"}

::exercise{slug="next-which-tool"}

::exercise{slug="next-payment-webhook"}

## Check your knowledge {#check}

::knowledge-check
