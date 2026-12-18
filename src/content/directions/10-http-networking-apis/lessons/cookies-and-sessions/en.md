---
title: Cookies and Sessions
summary: HTTP has no memory, and yet websites know who you are. The secret is a small text that the browser sends along with every request. This lesson shows how cookies work, how a session is built on them, and which settings protect them.
objectives:
  - Explain how Set-Cookie and Cookie work together
  - Choose safe attributes for a cookie
  - Describe how a session on the server works
  - Avoid the typical security mistakes
---

## Why cookies {#why}

For a server every request comes from a stranger. Without help you would have to enter your password again with each click. Cookies solve this, but they are also the most sought-after prey of attackers: whoever steals the session cookie is logged in as you, without knowing the password. Fortunately, three small words in a header prevent most attacks. You should know them by heart.

:::beginner
Think of the cloakroom in a theatre. You hand in your coat and receive a number. Later you show the number and get your coat back. The number itself is worthless and says nothing about you. But whoever has it gets the coat.

This is how it works on the web:

1. You log in. The server writes down who you are and gives you a number:

```http
HTTP/1.1 200 OK
Set-Cookie: session=8f3a91c2; HttpOnly; Secure; SameSite=Lax; Path=/
```

2. The browser keeps the number and shows it with **every** further request to this server, by itself:

```http
GET /account HTTP/1.1
Cookie: session=8f3a91c2
```

3. The server looks in its list: "8f3a91c2, that is Nino."

The number is the **cookie**, and the entry in the list of the server is the **session**.
:::

:::deep

## Which requests receive the cookie {#scope}

Without `Domain` a cookie belongs only to the host that set it. With `Domain=example.com` it also goes to all subdomains, and thus to every forgotten test page there. Leave `Domain` out if you do not need it. The port plays no part, so `localhost:3000` and `localhost:8080` share their cookies.

The prefix `__Host-` in the name forces strict rules: the browser accepts such a cookie only with `Secure`, with `Path=/` and without `Domain`.

## Sessions or signed tokens {#tokens}

Instead of a number, the content itself can stand in the cookie, protected by a signature (for example a JWT). The server then needs no list. The disadvantage: such a token is valid until it expires. "Log out on all devices" or blocking somebody immediately is only possible with a list again. For ordinary web applications, sessions are usually the simpler and safer choice.

## Fixation {#fixation}

An attacker could slip a victim a session number that they know, and wait for the victim to log in with it. Therefore always create a **new** number at login, and delete the old one. The same applies when someone receives more rights.

## Third-party cookies {#third-party}

A cookie set by a server other than the one in the address bar is a third-party cookie. Safari and Firefox largely block them, and Chrome lets people do so. Embedded services can use `Partitioned` (CHIPS), so that the cookie exists separately for each embedding page.
:::

## The attributes {#attributes}

| Attribute     | Effect                                                                       |
| ------------- | ---------------------------------------------------------------------------- |
| `HttpOnly`    | JavaScript cannot read the cookie. Protects against theft through foreign code |
| `Secure`      | Sent only via HTTPS                                                          |
| `SameSite`    | Whether it is sent with requests that come from other pages                  |
| `Max-Age`     | Lifetime in seconds. Without it, the cookie ends with the browser session    |
| `Path`        | Only for paths that begin with this                                          |

`SameSite` has three values:

| Value    | If somebody comes from another page                                                    |
| -------- | -------------------------------------------------------------------------------------- |
| `Strict` | The cookie is never sent, not even when following a link                               |
| `Lax`    | It is sent when following a link, but not with forms (`POST`), pictures or `fetch`     |
| `None`   | It is always sent. Only together with `Secure`, for embedded services                  |

For logins this is a good basis: `HttpOnly; Secure; SameSite=Lax; Path=/`.

## Building a session {#session}

```js title="session.js" runnable
const sessions = new Map();

function login(user) {
  const id = crypto.randomUUID(); // random and impossible to guess
  sessions.set(id, { user, expires: Date.now() + 7 * 24 * 60 * 60 * 1000 });
  return id;
}

function findUser(id) {
  const session = sessions.get(id);
  if (!session || session.expires < Date.now()) return null;
  return session.user;
}

const id = login("Nino");
console.log(findUser(id)); // Nino
console.log(findUser("guessed")); // null

sessions.delete(id); // log out
console.log(findUser(id)); // null
```

Three points decide whether it is safe:

- The number must be **random**. With consecutive numbers one only has to try a few. Use `crypto`, never `Math.random()`.
- Logging out must delete the entry **on the server**. Deleting only the cookie leaves a stolen copy valid.
- It must **expire**.

In practice the list is in a database or in Redis and not in the memory of the process. Otherwise everybody is logged out after each restart, and a second server knows nothing of the first one's sessions.

## Reading and setting {#reading}

In the request all the cookies stand in one line, separated by semicolons. Values may be encoded:

```js title="parse.js" runnable
const header = "session=8f3a91c2; theme=dark; name=%E1%83%9C%E1%83%98%E1%83%9C%E1%83%9D";

const cookies = Object.fromEntries(
  header.split("; ").map((pair) => {
    const at = pair.indexOf("=");
    return [pair.slice(0, at), decodeURIComponent(pair.slice(at + 1))];
  }),
);

console.log(cookies.theme); // dark
console.log(cookies.name.length); // 4
```

A cookie is deleted by setting it again with `Max-Age=0`. Name, `Path` and `Domain` must be the same as when it was set, otherwise the old one remains.

## Cookie or localStorage? {#cookie-or-storage}

| Question                         | Cookie                              | `localStorage`             |
| -------------------------------- | ----------------------------------- | -------------------------- |
| Who sends it to the server?      | The browser, by itself              | Your code                  |
| Can JavaScript read it?          | Not with `HttpOnly`                 | Always                     |
| Size                             | About 4 KB                          | About 5 MB                 |
| Suitable for                     | Logins                              | Harmless settings          |

Cookies travel with every request, even for pictures. So keep them small.

## Consent {#consent}

In the EU and many other countries you need consent for cookies that are not strictly necessary, such as those for statistics and advertising. A login cookie is necessary and needs none.

## Common mistakes {#mistakes}

:::mistake[Forgetting HttpOnly]
A single gap through which foreign code gets onto the page is then enough to steal all the sessions.
:::

:::mistake[Storing the user number in the cookie]
`user=17` can be changed to `user=18`. The cookie may contain only something that cannot be guessed, or that is signed.
:::

:::mistake[Logging out only in the browser]
The session on the server lives on. Delete the entry there.
:::

:::mistake[Relying on SameSite alone]
It is a good second layer against forged requests, but not for subdomains. Actions that change something additionally deserve a check of the origin or a token.
:::

## Practice {#practice}

::exercise{slug="cookies-parse"}

::exercise{slug="cookies-predict-session"}

::exercise{slug="cookies-fix-settings"}

::exercise{slug="cookies-complete-header"}

::exercise{slug="cookies-what-protects"}

::exercise{slug="cookies-session-store"}

## Check your knowledge {#check}

::knowledge-check
