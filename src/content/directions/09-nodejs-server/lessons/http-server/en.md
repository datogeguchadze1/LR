---
title: An HTTP Server
summary: A few lines of Node.js are enough for a server that answers browsers. This lesson builds one without a framework, with routes, JSON, checked input and error handling, and then shows what frameworks such as Express add.
objectives:
  - Answer requests with node:http
  - Distinguish method and path and choose the right status
  - Read a JSON body safely
  - Explain middleware and central error handling
---

## Why build one yourself {#why}

In practice you will usually use a framework. But every framework hides the same simple thing: a function that receives a request and gives a response. Whoever has written it once recognises the pattern in Express, Fastify and Next.js, and understands error messages such as "Cannot set headers after they are sent". A server is, moreover, the place where foreign input meets your data. Here you learn which checks must never be missing.

:::beginner
Think of a reception desk. Somebody comes and says what they want. The person at the desk looks at the request, decides who is responsible, and gives an answer. Then the next one comes.

```js title="server.js"
import { createServer } from "node:http";

const server = createServer((request, response) => {
  console.log(request.method, request.url); // GET /

  response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Welcome to the Tea House");
});

server.listen(3000, () => console.log("http://localhost:3000"));
```

Start it with `node --watch server.js` and open the address in the browser.

- **`request`** is what the visitor wants.
- **`response`** is the sheet on which you write the answer.
- **`end`** hands it over. If you forget it, the visitor waits forever.
- **`listen(3000)`** says at which door (port) you are waiting.

The function is called anew for every request.
:::

:::deep

## Limits protect the server {#limits}

Anybody can send anything to a public server. Three limits belong in every project:

- **Size of the body**: without a limit, a single request fills the memory.
- **Time**: `server.requestTimeout` ends requests that arrive very slowly. Otherwise an attacker with a thousand half-finished requests occupies all the connections (Slowloris).
- **Number per address**: rate limiting, above all for logins.

## Streams as a body {#stream-body}

`request` is a readable stream, and `response` a writable one. Large files therefore need no memory: `await pipeline(createReadStream(file), response)`. Once the first byte has been sent, the status can no longer be changed. If an error occurs after that, the only thing left is to break off the connection.

## Behind a proxy {#proxy}

In production there is usually a reverse proxy in front, such as nginx or the platform itself. It handles HTTPS, compression and several instances. `request.socket.remoteAddress` is then the address of the proxy. The real one is in `X-Forwarded-For`. Trust this header only if it really comes from your proxy, because anybody can send it.

## Connections stay open {#keep-alive}

With keep-alive several requests use the same connection. `server.close()` accepts no new ones and waits for the current ones. `server.closeIdleConnections()` closes those that are only waiting. Both belong to a clean shutdown.
:::

## Telling apart what is wanted {#routing}

A request is described by **method and path** together. `GET /teas` and `POST /teas` are two different things:

```js title="routes.js"
const { pathname, searchParams } = new URL(request.url, "http://localhost");

if (request.method === "GET" && pathname === "/teas") {
  sendJson(response, 200, teas);
} else {
  sendJson(response, 404, { error: "Not found" });
}
```

`request.url` contains only the path and the query. That is why `new URL` needs a second argument.

A helper function saves repetition:

```js title="send-json.js"
function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}
```

## The right status {#status}

| Status | When                                                              |
| ------ | ----------------------------------------------------------------- |
| `200`  | It worked, with content                                           |
| `201`  | Something new was created                                         |
| `204`  | It worked, without content, for example after deleting            |
| `400`  | The request is faulty, for example broken JSON                    |
| `401`  | Not logged in                                                     |
| `403`  | Logged in, but not allowed                                        |
| `404`  | Does not exist                                                    |
| `405`  | The path exists but not with this method                          |
| `413`  | The body is too large                                             |
| `500`  | An error in your program                                          |

## Reading the body {#body}

The body arrives in pieces. Collect them, but only up to a limit:

```js title="read-json.js" runnable
async function readJson(request, limit = 100_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("Body too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(await new Blob(chunks).text());
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

// A stand-in for a request that arrives in two pieces
async function* fakeRequest() {
  yield new TextEncoder().encode('{"name":');
  yield new TextEncoder().encode('"Sencha"}');
}

console.log((await readJson(fakeRequest())).name); // Sencha
console.log(await readJson(fakeRequest(), 5).catch((error) => error.status)); // 413
```

Valid JSON does not yet mean valid data. After reading, check every field: is `name` a text, is it short enough, is `price` a positive number?

## Errors in one place {#errors}

If an `async` function fails in the server, nobody answers, or the process ends. Therefore put a safety net around everything:

```js title="app.js"
createServer(async (request, response) => {
  try {
    await handle(request, response);
  } catch (error) {
    const status = error.status ?? 500;
    if (status === 500) console.error(error); // details only in the log
    const message = status === 500 ? "Internal error" : error.message;
    if (!response.headersSent) sendJson(response, status, { error: message });
    else response.destroy();
  }
}).listen(3000);
```

With unexpected errors the visitor learns only "Internal error". Error texts and stack traces reveal file names, tables and versions.

## Middleware {#middleware}

Many steps are the same for every route: logging, checking the login, reading the body. **Middleware** is a chain of functions. Each one can do something, answer by itself, or pass on to the next with `next()`:

```js title="express-app.js"
import express from "express";

const app = express();

app.use(express.json({ limit: "100kb" })); // reads and checks the body
app.use((request, response, next) => {
  console.log(request.method, request.path);
  next();
});

app.get("/teas/:id", async (request, response) => {
  const tea = await findTea(request.params.id);
  if (!tea) return response.status(404).json({ error: "Not found" });
  response.json(tea);
});

app.use((error, request, response, next) => {
  response.status(error.status ?? 500).json({ error: "Something went wrong" });
});

app.listen(3000);
```

You now recognise every part: the router, the reading of the body, the status and the central error handling. The order matters. What is registered first runs first.

## Common mistakes {#mistakes}

:::mistake[Answering twice]
`ERR_HTTP_HEADERS_SENT` means that a response had already been sent. Often a `return` is missing after the first `sendJson`.
:::

:::mistake[Not answering at all]
In some branch `end` is missing. The browser loads until the time limit. Every path needs an ending.
:::

:::mistake[Trusting input]
Everything in the URL, the headers and the body can be forged. Check type, length and permission on the server.
:::

:::mistake[Sending the error message to the visitor]
`response.end(error.stack)` reveals the inside of your program. Write it to the log.
:::

## Practice {#practice}

::exercise{slug="server-route-request"}

::exercise{slug="server-predict-middleware"}

::exercise{slug="server-fix-double-answer"}

::exercise{slug="server-complete-basic"}

::exercise{slug="server-right-status"}

::exercise{slug="server-middleware"}

## Check your knowledge {#check}

::knowledge-check
