---
title: Web Storage
summary: After reloading, all the variables of a page are gone. The browser offers several places where data survives. This lesson shows localStorage, sessionStorage and IndexedDB, how to deal with faulty data, and what must never be stored there.
objectives:
  - Save and read data with localStorage and sessionStorage
  - Store objects safely as JSON
  - Choose between web storage, IndexedDB and cookies
  - Name data that does not belong in the browser
---

## Why save in the browser {#why}

Somebody chooses the dark design, half fills in a long form or puts three things in the basket, and then the page reloads. If everything is gone, that is annoying. Not all of this needs a server and an account. A few lines are enough to remember it directly in the browser. But this memory has limits, and it can be empty or damaged at any time.

:::beginner
`localStorage` is like a notebook that lies beside the page. Each entry has a name and a text.

```js
localStorage.setItem("theme", "dark"); // write down

localStorage.getItem("theme"); // "dark"
localStorage.getItem("language"); // null, there is no such entry

localStorage.removeItem("theme"); // cross out
```

The notebook is still there tomorrow, even if you turn off the computer.

There is also a second one, `sessionStorage`. It works in exactly the same way but is thrown away as soon as the **tab** is closed.

One thing is important: the notebook contains **only text**. If you write in the number `5`, you get back the text `"5"`.
:::

:::deep

## One notebook per origin {#origin}

Storage belongs to an **origin**, that is, the protocol, host and port together. `https://shop.example` and `https://blog.shop.example` have separate storage, and so have `http` and `https`. Within an origin, however, every script sees everything, including those loaded from elsewhere, such as an analytics script.

## Synchronous and limited {#limits}

`localStorage` works synchronously. Each access blocks the main thread, which becomes noticeable with large data. The limit is about 5 MB per origin. If it is exceeded, `setItem` throws a `QuotaExceededError`. Storage can also be completely forbidden, in which case even accessing `localStorage` throws an error. Web workers have no access to it at all.

Browsers may delete data when space is short. Safari also clears it after seven days without a visit. `navigator.storage.persist()` asks for permanent storage.

## Several tabs {#tabs}

If one tab changes something, the **others** receive a `storage` event. The tab itself does not:

```js
window.addEventListener("storage", (event) => {
  if (event.key === "theme") applyTheme(event.newValue);
});
```

For messages between tabs without storing anything, `BroadcastChannel` is more suitable.
:::

## Saving objects {#objects}

Objects must be converted into text, otherwise you get something useless:

```js title="json.js" runnable
const settings = { theme: "dark", size: 18 };

console.log(String(settings)); // [object Object]

const text = JSON.stringify(settings);
console.log(text); // {"theme":"dark","size":18}

const restored = JSON.parse(text);
console.log(restored.size + 2); // 20
```

With storage it looks like this:

```js
localStorage.setItem("settings", JSON.stringify(settings));
const saved = JSON.parse(localStorage.getItem("settings"));
```

Everything you know about JSON applies here: a `Date` becomes a text, `undefined` disappears, and `Map` and `Set` become empty objects.

## Never trust what you read {#robust}

Stored data can be missing, it can come from an older version of your page, or somebody has changed it in the developer tools. Reading must therefore never make the page crash:

```js title="load.js" runnable
// A stand-in with the same methods as localStorage
const storage = {
  data: new Map([["settings", "{broken"]]),
  getItem(key) {
    return this.data.get(key) ?? null;
  },
};

function load(key, fallback) {
  try {
    const text = storage.getItem(key);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

console.log(load("settings", "default")); // default
console.log(load("missing", "default")); // default
```

Write it once as a small function and use it everywhere. If the structure of your data changes, store a version number with it: `{ version: 2, theme: "dark" }`.

## Which storage for what? {#choice}

|                    | `localStorage`        | `sessionStorage`    | IndexedDB                     | Cookie                        |
| ------------------ | --------------------- | ------------------- | ----------------------------- | ----------------------------- |
| Lifetime           | Until deleted         | Until the tab closes | Until deleted                | Until the expiry date         |
| Size               | About 5 MB            | About 5 MB          | Very large                    | About 4 KB                    |
| Content            | Text                  | Text                | Objects, files                | Text                          |
| Access             | Synchronous           | Synchronous         | Asynchronous                  | Sent with every request       |
| Suitable for       | Theme, language       | Steps of a form     | Offline data, large amounts   | Login, set by the server      |

## IndexedDB in brief {#indexed-db}

IndexedDB is a real database in the browser. It stores objects, searches by index and works with transactions. Its interface is old and uses events instead of promises. That is why almost everyone uses a small library such as `idb`:

```js title="offline.js"
import { openDB } from "idb";

const db = await openDB("notes", 1, {
  upgrade(db) {
    db.createObjectStore("notes", { keyPath: "id" });
  },
});

await db.put("notes", { id: 1, text: "Buy tea", created: new Date() });
const note = await db.get("notes", 1);
```

Dates, files and `Map` remain intact here, because structured cloning is used and not JSON.

## What does not belong there {#secrets}

Any script on the page can read `localStorage`. If foreign code ever gets onto your page, it takes everything with it. So never store:

- passwords
- access tokens and session keys
- health data or card numbers

For logins, use cookies with `HttpOnly`, which JavaScript cannot read. And never rely on stored values for rights or prices. The user can change them at any time.

## Common mistakes {#mistakes}

:::mistake[Storing an object without JSON]
`setItem("user", user)` stores the text `[object Object]`, and the data is lost without an error message.
:::

:::mistake[Reading booleans as they are]
`setItem("open", false)` stores the text `"false"`, and every non-empty text is true. Compare with `=== "true"` or use JSON.
:::

:::mistake[Reading without a safety net]
`JSON.parse` throws an error with damaged text. If this happens at the start, the page stays empty for this one person, every time.
:::

:::mistake[Writing on every key press]
`localStorage` blocks the page. Save with debounce, or when the field is left.
:::

## Practice {#practice}

::exercise{slug="storage-settings"}

::exercise{slug="storage-predict-types"}

::exercise{slug="storage-fix-crash"}

::exercise{slug="storage-complete-json"}

::exercise{slug="storage-what-belongs"}

::exercise{slug="storage-expiring-cache"}

## Check your knowledge {#check}

::knowledge-check
