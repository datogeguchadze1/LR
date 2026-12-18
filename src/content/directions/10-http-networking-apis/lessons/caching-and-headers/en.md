---
title: Caching
summary: The fastest request is the one that is never sent. With a few headers a server decides what browsers and intermediate stations may keep, and for how long. This lesson shows Cache-Control, ETag and the strategy with which visitors are fast and nevertheless up to date.
objectives:
  - Explain the path of a request through several caches
  - Choose suitable Cache-Control values
  - Describe revalidation with ETag and the status 304
  - Avoid visitors seeing old or foreign content
---

## Why caching is worth it, and dangerous {#why}

A picture that is already on the phone appears at once, costs no data volume and places no burden on the server. Correct caching is often the greatest improvement in speed that can be had for a single line. But the same line can do damage. With the wrong header visitors see a week-old version after an update, or, far worse, the account page of somebody else. This is why it pays to know exactly what the few words mean.

:::beginner
Imagine you need flour. You could go to the shop every time. It is more practical to have some in the cupboard.

Three questions then arise:

- May it be kept at all? Milk, for instance, only for a short time.
- How long is it **fresh**?
- When the date has passed: is it really bad, or do you just have to check?

The server answers these questions with a header:

```http
Cache-Control: max-age=3600
```

"This content is fresh for 3600 seconds, that is, one hour." During this time the browser does not ask again at all. It takes the content from its own cupboard, the **cache**.

You can see this in the network panel. In the column "Size" it then says "disk cache" or "memory cache" instead of a number.
:::

:::deep

## Several cupboards in a row {#layers}

Between browser and server there may be several caches:

1. **Private cache** in the browser of one person
2. **Shared cache**, such as a CDN, which serves thousands of people
3. Caches of the application itself, for example in the memory of the server

`private` forbids the second kind. `s-maxage` sets a separate duration for shared caches. This allows a common combination: `max-age=0, s-maxage=300`. Browsers always ask, the CDN answers, and the server is asked only every five minutes.

## What distinguishes two answers {#vary}

The key of a cache is the address, plus the headers named in `Vary`. If the server delivers Georgian or English depending on `Accept-Language`, it must send `Vary: Accept-Language`. `Vary: Cookie` practically switches off shared caching, because everyone has different cookies.

## Old, but immediately {#swr}

`stale-while-revalidate=60` allows an expired copy to be delivered for a further 60 seconds while a new one is fetched in the background. The visitor never waits, and the next one sees the current state. `stale-if-error` does the same if the server has failed.

## When nothing is said {#heuristic}

If `Cache-Control` is missing, browsers may guess. Usually they take ten percent of the time since `Last-Modified`. A file that has not been changed for a year is then considered fresh for over a month. Therefore always send an explicit instruction.
:::

## The most important instructions {#directives}

| Value             | Meaning                                                                      |
| ----------------- | ---------------------------------------------------------------------------- |
| `max-age=N`       | Fresh for N seconds                                                          |
| `no-cache`        | May be stored, but ask before **every** use                                  |
| `no-store`        | Must not be stored anywhere                                                  |
| `private`         | Only the browser may store it, not a CDN                                     |
| `public`          | Shared caches may store it too                                               |
| `immutable`       | Will never change, do not ask even on reloading                              |
| `must-revalidate` | Never use an expired copy without asking                                     |

The name `no-cache` is misleading. It does **not** forbid storing. Only `no-store` does that.

## Asking instead of loading {#revalidation}

When a copy has expired, it is often still right. Loading it again would be a waste. Therefore the server sends a kind of fingerprint of the content, the **ETag**:

```http
HTTP/1.1 200 OK
Cache-Control: no-cache
ETag: "a1b2c3"

... 200 KB of content ...
```

On the next visit the browser asks: "Do I still have the right one?"

```http
GET /teas HTTP/1.1
If-None-Match: "a1b2c3"
```

If nothing has changed, the server replies with a status and **without** content:

```http
HTTP/1.1 304 Not Modified
```

A few bytes instead of 200 KB. Here is the decision on the server:

```js title="etag.js" runnable
function respond(request, content, etag) {
  if (request.ifNoneMatch === etag) return { status: 304, body: "" };
  return { status: 200, body: content, etag };
}

const first = respond({}, "long list of teas", "v1");
console.log(first.status, first.body.length); // 200 17

const second = respond({ ifNoneMatch: first.etag }, "long list of teas", "v1");
console.log(second.status, second.body.length); // 304 0
```

## The strategy that nearly always fits {#strategy}

| Content                                        | Header                                        |
| ---------------------------------------------- | --------------------------------------------- |
| Files with a hash in the name, `app-B7x2.js`   | `public, max-age=31536000, immutable`         |
| HTML pages                                     | `no-cache`                                    |
| Pictures without a hash                        | `public, max-age=86400`                       |
| Data of one person, such as `/account`         | `private, no-cache` or `no-store`             |
| Public data of an API                          | `public, max-age=60, stale-while-revalidate=300` |

The first two lines belong together. The HTML is checked each time and contains the names of the current files. If a file changes, so does its name, and the browser loads the new one. Unchanged files stay in the cache for a year. Visitors are thus always up to date and load only what is new.

## Getting rid of something {#invalidation}

What has been delivered with `max-age=31536000` cannot be recalled. It lies on a thousand devices over which you have no control. There are only two ways: wait, or choose a different address. This is why long durations belong only to addresses with a hash. Content in a CDN, by contrast, can be deleted with its management ("purge").

## Common mistakes {#mistakes}

:::mistake[Giving HTML a long max-age]
After an update visitors see the old page, which refers to files that no longer exist. Use `no-cache`.
:::

:::mistake[Delivering personal pages as public]
A CDN may then show the account of one person to the next. Anything that depends on the login needs `private` or `no-store`.
:::

:::mistake[Confusing no-cache with no-store]
`no-cache` stores and asks. For confidential data you need `no-store`.
:::

:::mistake[Testing with the developer tools open]
"Disable cache" is often ticked there. You then see a different behaviour from your visitors.
:::

## Practice {#practice}

::exercise{slug="caching-freshness"}

::exercise{slug="caching-predict-requests"}

::exercise{slug="caching-fix-headers"}

::exercise{slug="caching-complete-header"}

::exercise{slug="caching-right-choice"}

::exercise{slug="caching-conditional"}

## Check your knowledge {#check}

::knowledge-check
