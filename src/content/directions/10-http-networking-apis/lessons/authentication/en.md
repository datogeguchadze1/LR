---
title: Authentication
summary: Who are you, and what may you do? Every application with accounts has to answer these two questions. This lesson shows how passwords are stored, what tokens contain, how "Sign in with Google" works, and why it is usually wiser to leave the core to proven tools.
objectives:
  - Distinguish authentication from authorisation
  - Explain how passwords are stored safely
  - Read and check a JWT
  - Describe the course of a login with OAuth
---

## Why special care {#why}

A mistake in the colour of a button is annoying. A mistake in the login exposes the data of all your users, and because many people use the same password everywhere, it endangers their email accounts as well. Attackers try out millions of known combinations automatically, at small sites too. The good news: the problem is solved. You do not need to invent anything, but you should understand what the tools do, so that you use them correctly.

:::beginner
Imagine an airport. There are two checks:

1. **At the counter** you show your passport. Somebody establishes **who you are**. This is **authentication**.
2. **At the gate** you show your boarding card. Somebody looks at whether **you may board this aircraft**. This is **authorisation**.

You can be perfectly well known and still not be allowed to board.

In an application:

| Question                     | Fails with | Example                                  |
| ---------------------------- | ---------- | ---------------------------------------- |
| Who are you?                 | `401`      | Password wrong, session expired          |
| May you do this?             | `403`      | A reader wants to delete an article      |

There are three ways of proving who you are: something you **know** (a password), something you **have** (a phone, a key), and something you **are** (a fingerprint). If two of them are combined, one speaks of **two-factor authentication**. A stolen password alone is then no longer enough.
:::

:::deep

## How a JWT is built {#jwt-structure}

A **JSON Web Token** has three parts, separated by dots: header, content and signature. The first two are only Base64-encoded, and **everyone can read them**. The signature proves that nobody has changed them. So no secrets belong in it.

There are two kinds of signature. With `HS256` both sides know the same secret. With `RS256` or `ES256` one side signs with a private key, and everyone else checks with the public one. For several services the second is better.

Always specify the permitted algorithm when checking. In the past libraries accepted `"alg": "none"` from the token itself, which made every forgery valid.

## Short and long tokens {#refresh}

An access token lives for a few minutes, so that a stolen one is soon worthless. A long-lived **refresh token** fetches new ones. The server stores it, exchanges it with every use, and if an old one appears a second time, it has been stolen, and the whole chain is blocked.

## Comparing without a trace {#timing}

`===` stops at the first different character. From the tiny differences in time a secret can be guessed piece by piece. For signatures and tokens use `crypto.timingSafeEqual`. For the same reason the answer to an unknown email address should take as long as that to a wrong password.

## Passkeys {#passkeys}

With **passkeys** the device creates a pair of keys. The private one never leaves it, and the server has only the public one. There is nothing to steal from the server, and because the key is tied to the domain, forged pages gain nothing. Of all the methods this is at present the safest and the most convenient.
:::

## Storing passwords {#passwords}

The most important rule: **nobody** may be able to read a password, not even you. Only a **hash** is stored, a value that can be calculated from the password but not turned back.

Ordinary checksums such as SHA-256 are unsuitable, because they are too fast. A graphics card tries billions per second. For passwords there are deliberately slow methods: **Argon2id**, **scrypt** and **bcrypt**.

```js title="password.js"
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function checkPassword(password, stored) {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(key, await derive(password, salt, 64));
}
```

The **salt** is a random value for each password. Thanks to it, two people with the same password have different hashes, and prepared tables are useless.

## Sessions or tokens {#sessions-or-tokens}

After the login the server must recognise the person again:

|                          | Session in a cookie                    | JWT                                           |
| ------------------------ | -------------------------------------- | --------------------------------------------- |
| The server stores        | One entry per session                  | Nothing                                       |
| Blocking immediately     | Delete the entry                       | Difficult until it expires                    |
| Suitable for             | Websites with their own server         | Between services, mobile apps, other domains  |

For an ordinary website a session in an `HttpOnly` cookie is the best choice. Never store tokens in `localStorage`.

## What is in a token {#jwt}

```js title="read-token.js" runnable
const encode = (data) => btoa(JSON.stringify(data));
const token = [encode({ alg: "HS256" }), encode({ sub: "17", role: "editor", exp: 2000 }), "signature"].join(".");

const claims = JSON.parse(atob(token.split(".")[1])); // everyone can do this
console.log(claims.sub, claims.role); // 17 editor

const isExpired = (claims, now) => now >= claims.exp;
console.log(isExpired(claims, 1999), isExpired(claims, 2000)); // false true
```

| Field | Meaning                                   |
| ----- | ----------------------------------------- |
| `sub` | Who it concerns                           |
| `iss` | Who issued it                             |
| `aud` | For whom it is intended                   |
| `exp` | When it expires, in seconds since 1970    |

Reading is not checking. Only after the **signature** has been verified may you believe the content. Use a library for this, such as `jose`.

## Signing in with another account {#oauth}

"Sign in with Google" follows the standard **OAuth 2.0** with **OpenID Connect**. Your page never sees the password:

1. Your page sends the person to Google, with a random value `state`.
2. They log in there and agree.
3. Google sends them back, with a short-lived **code** in the address.
4. Your **server** exchanges the code, together with its secret, for tokens.
5. It checks `state` and the identity token and creates a session of its own.

The random `state` proves that the answer belongs to a login that really began with you. A further value, PKCE, prevents somebody who intercepts the code from using it.

## Who may do what {#authorisation}

Define rights in one place and check them **on the server**, with every request:

```js title="permissions.js" runnable
const permissions = {
  reader: ["article:read"],
  editor: ["article:read", "article:write"],
  admin: ["article:read", "article:write", "article:delete"],
};

const can = (role, action) => permissions[role]?.includes(action) ?? false;

console.log(can("editor", "article:write")); // true
console.log(can("editor", "article:delete")); // false
console.log(can("unknown", "article:read")); // false
```

Hiding a button in the browser is friendly but not a protection. And besides the role, ownership often counts too: an editor may change only **their own** articles.

## Against trying out {#brute-force}

- Limit the attempts, per account **and** per address.
- Say "Email or password is wrong". "This email does not exist" reveals who has an account.
- Require length instead of special characters, and compare with lists of known passwords.
- Links for resetting must be random, valid for a short time and usable only once.

## Build it or use it? {#build-or-buy}

A proven solution such as Auth.js, Better Auth, Supabase Auth, Clerk or Keycloak handles hashing, sessions, OAuth, resetting and two-factor authentication. Your work remains the second question: who may do what. Nobody can take that from you.

## Common mistakes {#mistakes}

:::mistake[Believing the content of a JWT without checking]
Decoding is possible for anyone, and so is forging. Verify the signature and `exp` first.
:::

:::mistake[Storing passwords with SHA-256]
It is far too fast. Use Argon2id, scrypt or bcrypt.
:::

:::mistake[Checking rights only in the browser]
Requests can be sent without your page. Each route on the server must check for itself.
:::

:::mistake[A long-lived JWT without a way back]
If it is stolen, or if somebody is dismissed, it remains valid for weeks. Keep the duration short.
:::

## Practice {#practice}

::exercise{slug="auth-check-claims"}

::exercise{slug="auth-predict-access"}

::exercise{slug="auth-fix-permission"}

::exercise{slug="auth-complete-words"}

::exercise{slug="auth-good-practice"}

::exercise{slug="auth-login-limit"}

## Check your knowledge {#check}

::knowledge-check
