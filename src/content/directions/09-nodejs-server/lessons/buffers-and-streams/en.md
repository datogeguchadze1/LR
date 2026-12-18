---
title: Buffers and Streams
summary: Files, pictures and network data consist of bytes, and often there are more of them than fit into memory. Buffers hold bytes, and streams move them along piece by piece. This lesson shows how both work and how to process a file of any size with a small program.
objectives:
  - Explain the difference between text and bytes
  - Read and convert data with Buffer
  - Process large files with streams and pipeline
  - Describe backpressure and why it protects memory
---

## Why not load everything at once {#why}

A server delivers a video of 2 GB. With `readFile` it first loads the whole file into memory and then sends it. With ten viewers that makes 20 GB, and the process crashes. With a stream it holds only about 64 KB per viewer at any time. The same applies to importing a large table or compressing a backup. Streams are the reason why a small server can handle large amounts of data.

:::beginner
There are two ways of filling a swimming pool:

- Fetch all the water in one gigantic bucket. You would need an enormously strong crane.
- Connect a hose. At any moment only a little water is in it, and yet the pool fills up.

A **stream** is the hose. A **buffer** is the small portion that is currently inside it.

```js title="copy.js"
import { createReadStream, createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";

await pipeline(
  createReadStream("video.mp4"), // where the water comes from
  createWriteStream("copy.mp4"), // where it flows to
);

console.log("done");
```

`pipeline` connects the hoses, waits until everything has flowed through, and reports if something leaks.
:::

:::deep

## Backpressure {#backpressure}

A fast disk reads 2 GB per second, and a phone receives 2 MB per second. If nothing slowed down the reading, the difference would pile up in memory. Every stream therefore has a limit, `highWaterMark`. If it is exceeded, `write()` returns `false`, and the source should pause until the event `drain` arrives. `pipeline` and `for await` do this automatically. Whoever calls `write()` in a loop has to take care of it themselves:

```js
for (const row of rows) {
  if (!output.write(row)) await once(output, "drain");
}
```

## Why pipeline and not pipe {#pipe}

`source.pipe(target)` does not pass on errors. If the source breaks off, the target stays open, and the file handle or the connection is never released. `pipeline` closes everything in case of an error and rejects the promise.

## Characters that are cut in half {#multi-byte}

In UTF-8 a Georgian letter needs three bytes. The border between two pieces can lie in the middle of it. Whoever decodes each piece individually then gets replacement characters. A `TextDecoder` with `{ stream: true }` keeps the incomplete rest until the next piece:

```js runnable
const bytes = new TextEncoder().encode("ჩაი");
const first = bytes.slice(0, 4); // one letter and a third of the next
const second = bytes.slice(4);

const decoder = new TextDecoder();
const text = decoder.decode(first, { stream: true }) + decoder.decode(second);

console.log(bytes.length); // 9
console.log(text === "ჩაი"); // true
```

## Two kinds of streams {#web-streams}

Besides the streams of Node.js there are **web streams** (`ReadableStream`), which are used by `fetch`. `Readable.fromWeb()` and `Readable.toWeb()` convert between them.
:::

## Bytes and text {#bytes}

A byte is a number from 0 to 255. A file contains only such numbers. An **encoding** says what they mean. In UTF-8, `A` is the number 65, and one Georgian letter consists of three numbers.

In JavaScript a `Uint8Array` holds bytes. The `Buffer` of Node.js is a `Uint8Array` with additional methods:

```js title="buffer.js"
const data = Buffer.from("Tea");

console.log(data); // <Buffer 54 65 61>
console.log(data.length); // 3
console.log(data.toString("utf8")); // Tea
console.log(data.toString("base64")); // VGVh
console.log(data.toString("hex")); // 546561
```

The length of a text and the number of its bytes are two different things:

```js title="length.js" runnable
const encoder = new TextEncoder();

console.log("Tea".length, encoder.encode("Tea").length); // 3 3
console.log("ჩაი".length, encoder.encode("ჩაი").length); // 3 9
```

This becomes important for `Content-Length` or a limit on the size of an upload. Use `Buffer.byteLength(text)`.

**Base64** writes bytes with 64 harmless characters, so that they can be sent as text. The result is a third larger. It is **not** encryption. Anyone can reverse it.

## Four kinds of streams {#kinds}

| Kind        | Task                               | Examples                                              |
| ----------- | ---------------------------------- | ----------------------------------------------------- |
| `Readable`  | Delivers data                      | `createReadStream`, the body of a request             |
| `Writable`  | Accepts data                       | `createWriteStream`, the response of a server         |
| `Transform` | Accepts, changes and passes on     | `createGzip`, encryption                              |
| `Duplex`    | Reads and writes independently     | A network connection                                  |

They can be put together like building blocks:

```js title="compress.js"
import { createGzip } from "node:zlib";

await pipeline(createReadStream("log.txt"), createGzip(), createWriteStream("log.txt.gz"));
```

## Processing piece by piece {#processing}

Each readable stream is an async iterable. You already know that from the lesson on async iteration:

```js title="count.js"
let bytes = 0;
for await (const chunk of createReadStream("huge.csv")) {
  bytes += chunk.length;
}
console.log(bytes);
```

For text files there is `readline`, which delivers complete lines:

```js title="lines.js"
import { createInterface } from "node:readline";

const lines = createInterface({ input: createReadStream("huge.csv"), crlfDelay: Infinity });
for await (const line of lines) {
  if (line.includes("error")) console.log(line);
}
```

Your own step in a `pipeline` is simply an async generator:

```js title="upper.js"
await pipeline(
  createReadStream("in.txt", "utf8"),
  async function* (source) {
    for await (const chunk of source) yield chunk.toUpperCase();
  },
  createWriteStream("out.txt"),
);
```

## When is it worth it? {#when}

| Situation                                       | Choice                     |
| ----------------------------------------------- | -------------------------- |
| A configuration, a few hundred KB               | `readFile`                 |
| Unknown or large size, uploads, downloads       | A stream                   |
| You need everything at the same time, such as for sorting | Everything in memory, or a database |

## Common mistakes {#mistakes}

:::mistake[Joining pieces as text]
`text += chunk` without an encoding can destroy letters at the borders. Set `"utf8"` on the stream, or collect the buffers and join them with `Buffer.concat`.
:::

:::mistake[Assuming that one piece is one line]
Pieces are cut by size. Use `readline`, or keep the rest until the next piece.
:::

:::mistake[Using pipe without handling errors]
An error in the source leaves everything else hanging. Use `pipeline`.
:::

:::mistake[Collecting a stream completely]
Whoever first puts all the pieces into an array gains nothing compared with `readFile`. Process each piece immediately.
:::

## Practice {#practice}

::exercise{slug="streams-hex"}

::exercise{slug="streams-predict-bytes"}

::exercise{slug="streams-fix-letters"}

::exercise{slug="streams-complete-pipeline"}

::exercise{slug="streams-when"}

::exercise{slug="streams-csv-transform"}

## Check your knowledge {#check}

::knowledge-check
