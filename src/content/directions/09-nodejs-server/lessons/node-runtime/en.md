---
title: The Node.js Runtime
summary: Node.js runs JavaScript outside the browser, on servers, in tools and on your own computer. This lesson shows what it consists of, how it serves thousands of connections with one thread, and which kind of code brings it to a standstill.
objectives:
  - Explain what Node.js adds to the language
  - Start programs and use the built-in modules
  - Describe the phases of the event loop in Node.js
  - Recognise code that blocks a server
---

## Why JavaScript on the server {#why}

With Node.js you use the same language for the page and the server, the same packages and often even the same functions, for example for checking a form. Most tools you already know run on it as well: npm, Vite, ESLint. Node.js is strong where many things have to be waited for at the same time, such as databases, files and other servers. But it has one weak spot, and whoever does not know it builds a server that stops for everyone as soon as one user does something expensive.

:::beginner
JavaScript is a language. To run it, you need somebody who understands it. In the browser this is the engine, for example V8 in Chrome. **Node.js** is the same engine V8, taken out of the browser and given different tools.

| In the browser            | In Node.js                              |
| ------------------------- | --------------------------------------- |
| `document`, `window`      | Does not exist, there is no page        |
| No access to your files   | Reading and writing files               |
| Displays pages            | Answers requests                        |

Write a file and start it in the terminal:

```js title="hello.js"
console.log(`Hello from Node.js ${process.version}`);
```

```bash
node hello.js
node --watch hello.js   # starts again every time you save
```

If you enter only `node`, you can try out JavaScript line by line. Leave with `Ctrl` + `D`.
:::

:::deep

## The building blocks {#architecture}

- **V8** translates and runs the JavaScript.
- **libuv**, written in C, provides the event loop, and talks to the operating system.
- The **thread pool** of libuv has four threads by default. They take over what operating systems offer only in a blocking form: file access, `dns.lookup`, compression and expensive functions of `crypto`.
- Network connections need no thread at all. The operating system reports when data has arrived.

So your JavaScript runs on one thread, but Node.js as a whole does not. The size of the pool can be changed with `UV_THREADPOOL_SIZE`.

## The phases of the event loop {#phases}

In each round the loop goes through several stations:

1. **timers**: callbacks of `setTimeout` and `setInterval`
2. **pending callbacks**: postponed callbacks of the system
3. **poll**: new events from the network and files. If there is nothing to do, the loop waits here.
4. **check**: callbacks of `setImmediate`
5. **close callbacks**: for example `socket.on("close")`

After each individual callback Node.js first empties the queue of `process.nextTick` and then the one for promises. `nextTick` therefore comes before everything else. If it keeps calling itself, the loop starves.

## Several processes {#scaling}

One process uses one processor core for JavaScript. For more there is `node:cluster`, or several containers behind a distributor. For heavy calculations within a process there is `node:worker_threads`.
:::

## Built-in modules {#builtin-modules}

A lot is already included and does not have to be installed. The prefix `node:` makes clear that no package is meant:

```js title="system.js"
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cpus, freemem } from "node:os";

console.log(`${cpus().length} cores, ${Math.round(freemem() / 1e6)} MB free`);
console.log(await readFile(join(import.meta.dirname, "notes.txt"), "utf8"));
```

| Module        | Purpose                                     |
| ------------- | ------------------------------------------- |
| `node:fs`     | Files and folders                           |
| `node:path`   | Building paths for every operating system   |
| `node:http`   | Servers and requests                        |
| `node:crypto` | Random values, checksums, encryption        |
| `node:test`   | Tests without an additional package         |

Furthermore Node.js knows many interfaces from the browser: `fetch`, `URL`, `AbortController`, `setTimeout`, `structuredClone` and web streams.

## One waiter, many tables {#one-thread}

A classic server employs one waiter (thread) per table. With ten thousand tables this becomes expensive, and most of them stand around waiting for the kitchen. Node.js has **one** waiter, who takes an order, passes it to the kitchen and immediately goes to the next table. They are never idle, because they never wait in the kitchen.

This works brilliantly as long as no guest says: "Please solve this crossword for me." While the waiter is thinking, all the tables wait.

```js title="blocking.js" runnable
function serve(requests) {
  let clock = 0;
  return requests.map((milliseconds) => (clock += milliseconds));
}

// Time until each of four users receives an answer
console.log(serve([1, 1, 1, 1]).join(", ")); // 1, 2, 3, 4
console.log(serve([2000, 1, 1, 1]).join(", ")); // 2000, 2001, 2002, 2003
```

A single expensive request, and everyone after it waits two seconds.

## What blocks {#blocking}

| Blocks all users                                     | Better                                               |
| ---------------------------------------------------- | ---------------------------------------------------- |
| `readFileSync`, `execSync` within a request          | `readFile` from `node:fs/promises`                   |
| `JSON.parse` with a text of 50 MB                    | Limit the size or process it as a stream             |
| Loops over millions of elements                      | A worker thread or a separate service                |
| Regular expressions with nested repetitions          | A simpler expression, a limit for the input          |
| `bcrypt.hashSync`                                    | The asynchronous version                             |

At the **start** of a program the `Sync` functions are harmless, because nobody is waiting yet.

## Which version? {#versions}

Every even-numbered version becomes an **LTS** version (long-term support) and receives security updates for about three years. Use one of these for servers. Enter it in `package.json`, so that everyone works with the same one:

```json
{ "engines": { "node": ">=22" } }
```

With tools such as `fnm` or `nvm` you can have several versions on one computer.

## Common mistakes {#mistakes}

:::mistake[Looking for window or document]
They do not exist in Node.js. If you need a global object for both worlds, use `globalThis`.
:::

:::mistake[Believing that async makes calculations harmless]
A long loop in an `async` function blocks exactly as before. Only waiting is free.
:::

:::mistake[Using Sync functions in a request]
With one user you notice nothing. With a hundred, they all wait one after another.
:::

:::mistake[Using the newest odd version on a server]
It loses its support after a few months. Choose an LTS version.
:::

## Practice {#practice}

::exercise{slug="node-blocking-time"}

::exercise{slug="node-predict-queues"}

::exercise{slug="node-fix-waiting"}

::exercise{slug="node-complete-modules"}

::exercise{slug="node-what-blocks"}

::exercise{slug="node-thread-pool"}

## Check your knowledge {#check}

::knowledge-check
