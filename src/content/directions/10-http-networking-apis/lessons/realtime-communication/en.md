---
title: Realtime Communication
summary: With ordinary HTTP only the browser can begin a conversation. Chats, scores and shared documents need the opposite, news from the server at the moment it happens. This lesson compares polling, server-sent events and WebSockets, and shows what matters when a connection breaks.
objectives:
  - Choose between polling, server-sent events and WebSockets
  - Receive events with EventSource
  - Send and receive messages with WebSocket
  - Re-establish connections sensibly
---

## Why ordinary requests are not enough {#why}

A chat message arrives at the server. How does the recipient learn of it? Their browser has asked nothing, and the server cannot simply call. One possibility is to ask again every second, which with ten thousand users makes ten thousand requests per second, nearly all of them in vain. The alternatives keep a connection open. But open connections bring new questions: what happens in a tunnel, after closing the laptop, when the server is updated?

:::beginner
You are waiting for an important letter. There are three ways:

- **Polling**: you walk to the letter box every five minutes. It is simple, but you mostly go for nothing.
- **Server-sent events (SSE)**: you switch on the radio. The station speaks whenever there is something new. You can only listen.
- **WebSocket**: you are on the telephone. Both can speak at any time.

```js
// Radio: the server speaks, the browser listens
const news = new EventSource("/news");
news.onmessage = (event) => console.log(event.data);

// Telephone: both speak
const chat = new WebSocket("wss://chat.example");
chat.onmessage = (event) => console.log(event.data);
chat.onopen = () => chat.send("Hello everyone");
```

Choose the simplest that is sufficient. For a weather display asking every ten minutes is entirely enough.
:::

:::deep

## How a WebSocket begins {#handshake}

The connection starts as an ordinary HTTP request with `Upgrade: websocket`. If the server answers with `101 Switching Protocols`, the two sides stop speaking HTTP, and the TCP connection is used for small messages in both directions.

CORS does **not** apply here. Any page can open a WebSocket to your server, and the browser sends the cookies along. The server must therefore check the header `Origin` itself, otherwise foreign pages can speak in the name of the logged-in person (cross-site WebSocket hijacking).

## Recognising dead connections {#heartbeat}

If a phone loses its network, neither side notices it at first. The server therefore sends a **ping** regularly and closes the connection if no **pong** comes back. Proxies, too, cut silent connections, often after 60 seconds, and a heartbeat prevents that.

## More than one server {#scaling}

Open connections live in the memory of one process. If Ana is connected to server 1 and Luka to server 2, a message has to pass from one to the other. This is usually done by a **publish/subscribe** system such as Redis, NATS or the `LISTEN/NOTIFY` of PostgreSQL.

## When the recipient is too slow {#slow-consumer}

`socket.send` does not wait. If a client receives slowly, messages pile up in memory. Look at `bufferedAmount`, and discard outdated intermediate states. For a score only the latest one counts.
:::

## The comparison {#comparison}

|                               | Polling                     | SSE                              | WebSocket                         |
| ----------------------------- | --------------------------- | -------------------------------- | --------------------------------- |
| Direction                     | Browser asks                | Server to browser                | Both                              |
| Protocol                      | Ordinary HTTP               | Ordinary HTTP                    | Its own after the beginning       |
| Connects again by itself      | Does not apply              | Yes                              | No, you have to do it             |
| Content                       | Anything                    | Text                             | Text and bytes                    |
| Suitable for                  | Rare changes                | News, progress, answers of an AI | Chat, games, shared documents     |

Often SSE is sufficient even where people think of WebSockets: the server informs with SSE, and the browser sends with an ordinary `POST`.

## Server-sent events {#sse}

The server sends a response that does not end, with the type `text/event-stream`. The format is plain text, and an empty line ends each message:

```text
id: 41
event: score
data: {"home":2,"away":1}

data: simple text

```

```js title="server.js"
response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });

const send = (score) => response.write(`event: score\ndata: ${JSON.stringify(score)}\n\n`);
game.on("score", send);
request.on("close", () => game.off("score", send)); // do not forget to tidy up
```

```js title="browser.js"
const source = new EventSource("/game/7/events");
source.addEventListener("score", (event) => show(JSON.parse(event.data)));
```

If the connection breaks, the browser connects again by itself and sends the last number in the header `Last-Event-ID`. The server can then deliver what was missed.

## WebSocket {#websocket}

Messages are only text or bytes. Give them a structure of your own, with a type:

```js title="protocol.js" runnable
const handlers = {
  message: ({ from, text }) => `${from}: ${text}`,
  typing: ({ from }) => `${from} is typing`,
};

function receive(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return "ignored: not JSON";
  }
  const handler = Object.hasOwn(handlers, data?.type) ? handlers[data.type] : null;
  return handler ? handler(data) : "ignored: unknown type";
}

console.log(receive('{"type":"message","from":"Ana","text":"Hi"}')); // Ana: Hi
console.log(receive('{"type":"toString"}')); // ignored: unknown type
console.log(receive("rubbish")); // ignored: not JSON
```

Every message is foreign input, just like the body of a request. Check the form, the length and the rights of the sender **with every message**, and limit how many somebody may send per second. Always use `wss://`, the encrypted variant.

## Connecting again {#reconnect}

Connections **will** break. Good behaviour looks like this:

1. Try again, but with growing pauses: 1, 2, 4, 8 seconds, up to an upper limit.
2. Add chance. If the server restarts, ten thousand clients would otherwise return at the same second and overload it immediately (**thundering herd**).
3. After a successful connection begin again with the shortest pause.
4. Catch up on what was missed: "Please give me everything after message 41."
5. Show the user the state instead of failing silently.

```js title="backoff.js" runnable
const pause = (attempt, random = Math.random()) => {
  const longest = Math.min(1000 * 2 ** attempt, 30_000);
  return Math.round(longest / 2 + (longest / 2) * random);
};

console.log([0, 1, 2, 3].map((n) => pause(n, 1)).join(", ")); // 1000, 2000, 4000, 8000
console.log(pause(10, 0), pause(10, 1)); // 15000 30000
```

## Common mistakes {#mistakes}

:::mistake[WebSocket for everything]
It costs an open connection per visitor and needs its own logic for errors, rights and several servers. Check whether polling or SSE is enough.
:::

:::mistake[Not checking the origin]
CORS does not protect WebSockets. Compare `Origin` with a fixed list.
:::

:::mistake[Reconnecting immediately in a loop]
A server that has just crashed is thus attacked by its own users. Use growing pauses with chance.
:::

:::mistake[Forgetting to remove listeners]
If a visitor leaves, the server must unregister their listener. Otherwise memory grows with every visit.
:::

## Practice {#practice}

::exercise{slug="realtime-parse-sse"}

::exercise{slug="realtime-predict-pauses"}

::exercise{slug="realtime-fix-broadcast"}

::exercise{slug="realtime-complete-events"}

::exercise{slug="realtime-which-technique"}

::exercise{slug="realtime-reconnect"}

## Check your knowledge {#check}

::knowledge-check
