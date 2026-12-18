---
title: HTTP Messages
summary: Every exchange on the web consists of two messages, a request and a response. This lesson shows what is in them, what the methods promise, which headers you need every day, and how to send requests with fetch without overlooking errors.
objectives:
  - Name the parts of a request and a response
  - Choose the right method and explain safe and idempotent
  - Use the most important headers
  - Send requests with fetch and handle all kinds of errors
---

## Why look at the messages {#why}

"The button does not work." Is the request being sent at all? Does it carry the right data? Did the server refuse it, or did your code misread the answer? Whoever can read HTTP messages finds out in the network panel within a minute. HTTP is also the common language of all servers, no matter whether they are written in JavaScript, Python or Go.

:::beginner
Think of letters. Every letter has an envelope and a content.

A **request** says: what do I want (method), from where (path), a few notes on the envelope (headers) and perhaps something enclosed (body).

```http
POST /orders HTTP/1.1
Host: shop.example
Content-Type: application/json

{"tea":"Sencha","count":2}
```

A **response** says: how did it go (status), again a few notes (headers) and the content (body).

```http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /orders/17

{"id":17,"tea":"Sencha","count":2}
```

An empty line separates the notes from the content. In JavaScript `fetch` writes the letter for you:

```js
const response = await fetch("/orders", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ tea: "Sencha", count: 2 }),
});
const order = await response.json();
```
:::

:::deep

## Without a memory {#stateless}

HTTP is **stateless**. Every request stands on its own, and the server does not remember the previous one. Whoever you are has to be proved with each request, by a cookie or a token. This seems laborious but has a great advantage: any of a hundred servers can answer any request.

## The versions {#versions}

| Version  | Transport   | Special feature                                                                   |
| -------- | ----------- | --------------------------------------------------------------------------------- |
| HTTP/1.1 | TCP, text   | One request at a time per connection. Browsers open about six per server          |
| HTTP/2   | TCP, binary | Many requests at the same time over one connection. A lost packet stops them all  |
| HTTP/3   | QUIC (UDP)  | Independent streams, a faster start, and it survives a change of network          |

Methods, status codes and headers mean the same in all of them. That is why you seldom have to think about the version.

## Content negotiation {#negotiation}

With `Accept`, `Accept-Language` and `Accept-Encoding` the sender says what it understands. The server chooses and says in `Vary` which of these headers influenced the answer. Without this note a cache might deliver the Georgian page to someone who asked for the English one.

## The body can be read only once {#body-stream}

The body of a response is a stream. A second `response.json()` throws a `TypeError`. If you need it twice, call `response.clone()` beforehand.
:::

## What methods promise {#methods}

| Method   | Meaning                          | Safe | Idempotent | Body    |
| -------- | -------------------------------- | ---- | ---------- | ------- |
| `GET`    | Read something                   | yes  | yes        | no      |
| `POST`   | Create something, do something   | no   | no         | yes     |
| `PUT`    | Replace something completely     | no   | yes        | yes     |
| `PATCH`  | Change a part                    | no   | not necessarily | yes |
| `DELETE` | Delete something                 | no   | yes        | rarely  |

**Safe** means: it changes nothing. Browsers, search engines and caches may therefore call up `GET` whenever they like. A link such as `/delete?id=5` would be followed by the first search engine that comes along, and the entry would be gone.

**Idempotent** means: calling it twice has the same effect as calling it once. If no answer comes after a `PUT`, you can simply try again. With a `POST` there might then be two orders.

## The most important headers {#headers}

| Header            | Direction  | Task                                                       |
| ----------------- | ---------- | ---------------------------------------------------------- |
| `Content-Type`    | both       | What kind of content this is, such as `application/json`   |
| `Accept`          | request    | Which kinds the sender understands                         |
| `Authorization`   | request    | Proof of identity, such as `Bearer <token>`                |
| `Cookie`          | request    | Cookies saved earlier                                      |
| `Set-Cookie`      | response   | Please save this cookie                                    |
| `Cache-Control`   | response   | How long the answer may be kept                            |
| `Location`        | response   | Address after a redirect or of something new               |
| `Retry-After`     | response   | When trying again makes sense                              |

Upper and lower case make no difference in the names of headers. The class `Headers` takes this into account:

```js title="headers.js" runnable
const headers = new Headers({ "Content-Type": "application/json" });

console.log(headers.get("content-type")); // application/json
console.log(headers.has("Accept")); // false
```

## fetch and its surprise {#fetch}

`fetch` rejects its promise only if **no** answer arrived, for example without a network. A `404` or `500` is an answer, and therefore the promise is fulfilled. You have to check yourself:

```js title="get-json.js" runnable
async function getJson(url, fetcher = fetch) {
  const response = await fetcher(url);
  if (!response.ok) {
    throw new Error(`Status ${response.status}`);
  }
  return response.json();
}

// Response is built in, so a server can be imitated
const good = async () => new Response('{"name":"Sencha"}', { status: 200 });
const missing = async () => new Response("not found", { status: 404 });

console.log((await getJson("/teas/1", good)).name); // Sencha
console.log(await getJson("/teas/9", missing).catch((error) => error.message)); // Status 404
```

`response.ok` is `true` for every status from 200 to 299.

So there are three kinds of failure, and a good program tells them apart:

| What happened                       | How you notice                              | Reaction                                   |
| ----------------------------------- | ------------------------------------------- | ------------------------------------------ |
| No network, wrong address           | `fetch` rejects with a `TypeError`          | "Check your connection", try again         |
| The server refused                  | `response.ok` is `false`                    | Depends on the status                      |
| The content is not JSON             | `response.json()` rejects                   | Report an error on the server              |

## Building addresses {#query}

Never put values from users into an address with `+`. `URLSearchParams` encodes special characters:

```js title="query.js" runnable
const params = new URLSearchParams({ q: "salt & pepper", page: "2" });
console.log(`/search?${params}`); // /search?q=salt+%26+pepper&page=2
```

## Trying again {#retry}

Networks are unreliable, and one more attempt often helps. But only for idempotent requests, only with errors that may pass (`429`, `502`, `503`, `504` or no network), and with growing pauses, so that an overloaded server is not overloaded even more. Never repeat a `400` or `404`, because the answer will be the same.

## Common mistakes {#mistakes}

:::mistake[Not checking response.ok]
The program then treats an error page as data. Check before reading.
:::

:::mistake[Forgetting Content-Type]
Many servers then ignore the JSON body, and all the fields are empty.
:::

:::mistake[Changing something with GET]
Previews, caches and search engines call up addresses without being asked. Use `POST`, `PUT`, `PATCH` or `DELETE`.
:::

:::mistake[Passing an object as the body]
`body: { name }` sends the text `[object Object]`. Use `JSON.stringify`.
:::

## Practice {#practice}

::exercise{slug="http-parse-request"}

::exercise{slug="http-predict-ok"}

::exercise{slug="http-fix-silent-error"}

::exercise{slug="http-complete-post"}

::exercise{slug="http-methods"}

::exercise{slug="http-fetch-json"}

## Check your knowledge {#check}

::knowledge-check
