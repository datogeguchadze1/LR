---
title: How the Web Works
summary: You type an address, and a moment later a page appears. In between, two computers have a short conversation. This lesson follows that conversation from the address to the finished page and explains the words you will meet everywhere in web development.
objectives:
  - Explain the roles of browser and server
  - Name the parts of a web address
  - Describe what happens between entering an address and seeing a page
  - Read the most important status codes
---

## Why this matters {#why}

Sooner or later every web page shows an error. "404", "server not found" or an empty white page are three different problems in three different places. If you know the path a page takes, you know where to look. Everything else in this course, from HTML to servers, belongs to one of the stations on this path.

:::beginner
Think of ordering in a restaurant.

- You are the **browser**. You know what you want.
- The kitchen is the **server**. It has the dishes, but does nothing until somebody orders.
- The order is the **request**, and the dish that arrives is the **response**.

A server is nothing mysterious. It is a computer with a program that waits for requests and answers them. It usually runs day and night in a data centre, but the program can also run on your own laptop.

One order is rarely enough. The first response brings the text of the page. In it the browser finds that it also needs pictures, colours and programs, and it orders each of them too. A single page often needs dozens of requests.
:::

:::deep

## Finding the address: DNS {#dns}

Computers on the internet find each other by numbers, the **IP addresses**, such as `93.184.215.14`. People prefer names. The **Domain Name System** translates one into the other. The answer is remembered for a while, on your computer and by your provider, so the question is not asked again for each request. That is also why a change of address can take hours to reach everyone.

## The secure connection: TLS {#tls}

With `https`, browser and server first agree on a secret key. The server also shows a **certificate**, which proves that it really speaks for this name. After that nobody in between can read or change the content. What remains visible is which server you are talking to. A lock in the address bar therefore means "the connection is protected", not "this site is honest".

## A request in plain text {#raw-http}

In HTTP version 1.1 a request is simply text:

```http
GET /books?page=2 HTTP/1.1
Host: shop.example
Accept: text/html
```

The response begins with a status, followed by headers, an empty line and the content:

```http
HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8

<!doctype html>
<html lang="en">...</html>
```

HTTP/2 and HTTP/3 transfer the same information in a compact binary form and can handle many requests over one connection at the same time.
:::

## The parts of an address {#url}

The address of a page is called a **URL**. Take this one apart:

```text
https://shop.example:8080/books/novels?page=2&sort=price#reviews
```

| Part       | In the example      | Meaning                                                |
| ---------- | ------------------- | ------------------------------------------------------ |
| Protocol   | `https`             | How the two sides talk to each other                   |
| Host       | `shop.example`      | Which server                                           |
| Port       | `8080`              | Which door on the server, usually left out             |
| Path       | `/books/novels`     | Which page or file                                     |
| Query      | `page=2&sort=price` | Additional details as pairs of name and value          |
| Fragment   | `reviews`           | A place within the page, never sent to the server      |

JavaScript can take an address apart for you:

```js title="address.js" runnable
const url = new URL("https://shop.example/books/novels?page=2#reviews");

console.log(url.hostname); // shop.example
console.log(url.pathname); // /books/novels
console.log(url.searchParams.get("page")); // 2
console.log(url.hash); // #reviews
```

You do not have to understand every character of this yet. Change the address and watch how the output changes.

## From the address to the page {#journey}

1. **Look up the name.** DNS turns `shop.example` into an IP address.
2. **Connect.** The browser opens a connection and, with `https`, encrypts it.
3. **Send the request.** "Please give me `/books/novels`."
4. **Receive the response.** The server sends a status and usually an HTML document.
5. **Read the HTML.** The browser builds the structure of the page from it.
6. **Fetch the rest.** For each stylesheet, script and picture another request follows.
7. **Paint.** The browser calculates where everything goes and draws it.

All of this often takes less than a second.

## Three languages, three tasks {#three-languages}

| Language   | Task                        | In a house                    |
| ---------- | --------------------------- | ----------------------------- |
| HTML       | Content and structure       | Walls, doors and rooms        |
| CSS        | Appearance                  | Paint and furniture           |
| JavaScript | Behaviour                   | Light switches and the lift   |

The browser understands only these three. Whatever else developers write, such as TypeScript or React, is translated into them first.

## What status codes say {#status}

Every response carries a number. The first digit tells you the kind:

| Range | Meaning                     | Common example                              |
| ----- | --------------------------- | ------------------------------------------- |
| `2xx` | It worked                   | `200` OK                                    |
| `3xx` | Look somewhere else         | `301` moved permanently                     |
| `4xx` | The request has a problem   | `404` not found, `403` not allowed          |
| `5xx` | The server has a problem    | `500` internal error, `503` unavailable     |

If there is no status at all, no response arrived. Then the name is wrong, the server is off or your connection is broken.

## Front end and back end {#front-back}

What runs in the browser is called the **front end**. What runs on the server is the **back end**. Anything sent to the browser can be read by the visitor, including all of your JavaScript. Passwords and secret keys therefore always stay on the server.

A server can have a finished file ready, which is called a **static** page, or put the page together for each request, for example with your name on it. That is a **dynamic** page.

## Common mistakes {#mistakes}

:::mistake[Confusing the internet with the web]
The internet is the network that connects computers. The web is one service on it, and email is another.
:::

:::mistake[Opening a file instead of asking a server]
An address beginning with `file://` shows a file from your disk without any server. Many things, such as loading data, do not work there. Use a small development server.
:::

:::mistake[Looking for a 404 in the code of the page]
With `404` the server has answered. Only the path is wrong. First compare the address letter by letter. On many servers, upper and lower case make a difference.
:::

## Practice {#practice}

::exercise{slug="web-build-address"}

::exercise{slug="web-predict-url"}

::exercise{slug="web-fix-search-link"}

::exercise{slug="web-complete-journey"}

::exercise{slug="web-whose-problem"}

::exercise{slug="web-explain-status"}

## Check your knowledge {#check}

::knowledge-check
