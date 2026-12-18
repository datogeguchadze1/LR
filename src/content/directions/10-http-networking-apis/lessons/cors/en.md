---
title: CORS
summary: "Hardly any error message confuses beginners as much as \"blocked by CORS policy\". Behind it is a protection that keeps foreign pages away from your data. This lesson explains the rule, the exception, and how to solve the problem in the right place."
objectives:
  - Determine whether two addresses have the same origin
  - Explain what the same-origin policy protects against
  - Follow the course of a preflight request
  - Configure a server so that it permits only the desired pages
---

## Why the browser blocks {#why}

You are logged in to your bank, and in another tab you open a page with funny pictures. That page could secretly call `fetch("https://bank.example/account")`. Your browser would send the cookie along, and the foreign page would read your balance. So that this does not happen, browsers have a basic rule: a page may not read what comes from another origin. Sometimes, however, precisely this is wanted, for example when your page uses your own API at another address. For that there is an agreed exception called **CORS**.

:::beginner
Imagine a doorman in front of a house. A stranger asks for the post of the people who live there. The doorman (the browser) does not simply hand it over. He first looks at a list from the owner (the server): "Who may collect something here?" If the stranger's name is on it, he gets the post, otherwise not.

This list is a header in the response of the server:

```http
Access-Control-Allow-Origin: https://shop.example
```

"Pages from `https://shop.example` may read this response."

Three things follow from the picture, and many people get them wrong:

- **The server** must permit it. You cannot solve the problem in the code of the page.
- **The browser** checks. Other programs, such as Postman or a server, have no doorman and receive the answer at any time.
- It is not your enemy. It protects the visitors.
:::

:::deep

## The request usually arrives {#arrives}

With simple requests the browser sends the request and only blocks **reading** the response. The server has thus carried out the order. CORS is therefore no protection against forged requests (CSRF). Against those help `SameSite` cookies and checking the header `Origin`.

## What was always allowed {#always-allowed}

Embedding is older than the rule and remains permitted: `<img>`, `<script>`, `<link>`, `<iframe>` and sending forms. The page can display a foreign picture but not read its pixels. If you draw it on a canvas, the canvas counts as tainted, unless the server permits it and you write `crossorigin="anonymous"`.

## no-cors does not help {#no-cors}

`fetch(url, { mode: "no-cors" })` makes the error message disappear, and the content with it. You receive an "opaque" response with the status 0 and an empty body. This is useful only for a service worker that stores something without looking at it.

## Reading headers {#expose}

Even when the body is permitted, JavaScript can see only a few harmless headers. Others, such as `X-Total-Count`, must be released by the server with `Access-Control-Expose-Headers`.
:::

## The same origin? {#origin}

An **origin** consists of three parts: protocol, host and port. Only if all three are the same is the origin the same.

Compared with `https://shop.example/teas`:

| Address                          | Same origin? | Reason                             |
| -------------------------------- | ------------ | ---------------------------------- |
| `https://shop.example/account`   | yes          | The path plays no part             |
| `http://shop.example`            | no           | Different protocol                 |
| `https://api.shop.example`       | no           | Different host                     |
| `https://shop.example:8443`      | no           | Different port                     |
| `https://shop.example:443`       | yes          | 443 is the standard port of https  |

```js title="origin.js" runnable
const origin = (address) => new URL(address).origin;

console.log(origin("https://shop.example:443/teas?page=2")); // https://shop.example
console.log(origin("http://localhost:3000/") === origin("http://localhost:8080/")); // false
```

The second line shows the most frequent case during development: the page runs on port 3000 and the API on 8080.

## Simple requests and those with a preflight {#preflight}

Some requests could always be sent by forms: `GET`, `HEAD` and `POST` with ordinary content. The browser sends these directly.

Everything else could surprise an old server, for example `DELETE`, the header `Authorization` or `Content-Type: application/json`. The browser then asks beforehand. This question is called a **preflight**:

```http
OPTIONS /teas/5 HTTP/1.1
Origin: https://shop.example
Access-Control-Request-Method: DELETE
Access-Control-Request-Headers: authorization
```

The server answers what is permitted:

```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://shop.example
Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Max-Age: 86400
Vary: Origin
```

Only then does the real request follow. With `Max-Age` the browser remembers the answer, so that it does not ask every time. If you see an `OPTIONS` in the network panel, this is the reason.

## With cookies it becomes stricter {#credentials}

By default `fetch` sends no cookies to other origins. If they are needed, both sides must agree:

```js
fetch("https://api.shop.example/account", { credentials: "include" });
```

```http
Access-Control-Allow-Origin: https://shop.example
Access-Control-Allow-Credentials: true
```

The star `*` is then **not** permitted. The server has to name the origin exactly.

## On the server {#server}

Compare the origin with a fixed list, and return it only if it is on the list:

```js title="cors.js"
const allowed = new Set(["https://shop.example", "http://localhost:3000"]);

function corsHeaders(request) {
  const origin = request.headers.origin;
  if (!allowed.has(origin)) return { Vary: "Origin" };
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}
```

`Vary: Origin` tells caches that the answer depends on the sender. Otherwise one page might receive the permission meant for another.

## The best solution is often none {#avoid}

If the page and the API have the same origin, CORS does not arise at all. Two usual ways:

- **In development** the development server passes requests on. With Vite: `server: { proxy: { "/api": "http://localhost:8080" } }`.
- **In production** both run under one address, for example `shop.example` and `shop.example/api`, or your own server calls the foreign one.

## Common mistakes {#mistakes}

:::mistake[Looking for the solution in the page]
Additional headers in `fetch` do not help. On the contrary, they trigger a preflight. The permission has to come from the server.
:::

:::mistake[Returning every origin unchecked]
Whoever copies `Origin` into `Allow-Origin` without looking and permits cookies switches off the protection completely. Use a list.
:::

:::mistake[Comparing with endsWith]
`origin.endsWith("shop.example")` also accepts `https://evil-shop.example`. Compare whole origins.
:::

:::mistake[Using a public proxy]
"CORS Anywhere" and the like read all the data, including access tokens. Run your own.
:::

## Practice {#practice}

::exercise{slug="cors-same-origin"}

::exercise{slug="cors-predict-preflight"}

::exercise{slug="cors-fix-open-door"}

::exercise{slug="cors-complete-answer"}

::exercise{slug="cors-true-statements"}

::exercise{slug="cors-server-headers"}

## Check your knowledge {#check}

::knowledge-check
