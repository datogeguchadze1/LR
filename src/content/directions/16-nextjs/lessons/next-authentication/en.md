---
title: Authentication
summary: Who is sitting in front of the screen, and what may this person do? This lesson shows how to log users in with a session cookie, how to protect pages, actions and addresses, and why the decisive check belongs close to the data.
objectives:
  - Log in and out with Server Actions and a session cookie
  - Set cookies with secure options
  - Check the session in one place, close to the data
  - Use the proxy for quick redirections without relying on it
---

## Two questions {#why}

Protecting an app means answering two different questions. **Authentication**: who are you? **Authorization**: may you do this? Most security holes do not come from a broken login but from a forgotten second question: somebody is logged in correctly, changes the number in the address from 7 to 8, and sees a stranger's invoice.

:::beginner
Think of a hotel. At the reception you show your passport **once**. In return you receive a key card. From then on you show only the card, and every door checks for itself whether it opens for it. The card for room 7 does not open room 8, although it is genuine.

- The **login** is the reception: email and password are checked.
- The **session** is the entry in the hotel's computer: card 4711 belongs to Nino.
- The **cookie** is the card. The browser shows it by itself with every request.
- Every page and every action is a **door** and has to look.

```jsx title="session.jsx" runnable
// app/page.jsx
import { cookies } from "next/headers";
import { login, logout } from "./actions";
import { sessions } from "@/lib/sessions";

export default async function Page() {
  const token = (await cookies()).get("session")?.value;
  const user = sessions.get(token);

  if (!user) {
    return (
      <form action={login}>
        <input name="name" aria-label="Name" placeholder="Your name" required />{" "}
        <button>Check in</button>
      </form>
    );
  }
  return (
    <form action={logout}>
      Welcome, {user}! <button>Check out</button>
    </form>
  );
}

// app/actions.js
"use server";

import { cookies } from "next/headers";
import { sessions } from "@/lib/sessions";

export async function login(formData) {
  // A real login checks a password here.
  const token = crypto.getRandomValues(new Uint32Array(4)).join("-");
  sessions.set(token, formData.get("name"));
  (await cookies()).set("session", token, { httpOnly: true });
}

export async function logout() {
  const store = await cookies();
  sessions.delete(store.get("session")?.value);
  store.delete("session");
}

// lib/sessions.js
export const sessions = new Map(); // in reality a table in the database
```

Setting a cookie in an action renders the page again by itself, so `refresh()` is not needed.
:::

:::deep

## Session in the database or in the cookie? {#under-the-hood}

With a **database session** the cookie contains only a random number. At each request the server looks up to whom it belongs. You can end a session at any time, for example if a phone has been stolen. With a **stateless session** the data themselves are in the cookie, signed or encrypted. This saves the query, but you cannot call such a cookie back before it expires.

In both cases: random numbers come from `crypto.randomUUID()` or `crypto.getRandomValues()` and never from `Math.random()`, whose results can be predicted.

## Why not in the layout? {#layout}

It is tempting to check the login once in the `layout.jsx` of the protected area. But layouts are **not** rendered again when somebody follows a link within this area. And the page below is rendered independently of the layout, even if the layout shows something else. So a layout may show the name of the user, but it must not be the guard.

## Ready-made solutions {#libraries}

Writing a login yourself is instructive, but passwords, confirmation emails, forgotten passwords and login with Google are a lot of work, and every mistake is expensive. For real projects, look at Better Auth, Auth.js, Clerk or Supabase Auth. The second question, **who may do what**, remains your task with all of them.
:::

## Logging in {#login}

The login is an ordinary Server Action. It checks, creates a session and sets the cookie:

```js title="app/login/actions.js"
"use server";

export async function login(previousState, formData) {
  const email = String(formData.get("email") ?? "").toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await findUserByEmail(email);
  const valid = user && (await verifyPassword(password, user.passwordHash));
  if (!valid) return { error: "Email or password is wrong" };

  const token = await createSession(user.id);
  (await cookies()).set("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // one week, in seconds
    path: "/",
  });
  redirect("/account");
}
```

The message is the **same** for a wrong address and a wrong password. Otherwise strangers could find out who has an account. The password is in the database only as a hash, made with Argon2 or bcrypt.

| Option              | Protects against                                                    |
| ------------------- | ------------------------------------------------------------------- |
| `httpOnly: true`    | JavaScript on the page reading the cookie, for example after XSS    |
| `secure: true`      | The cookie being sent over an unencrypted connection                |
| `sameSite: "lax"`   | Other websites triggering actions with your cookie (CSRF)           |
| `maxAge`            | A forgotten login remaining valid for ever                          |

## One place that decides {#dal}

If every page reads the cookie itself, sooner or later one will forget it. So write the check **once** and put it where the data are read. Next.js calls this a *data access layer*:

```js title="lib/dal.js"
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const getUser = cache(async () => {
  const token = (await cookies()).get("session")?.value;
  const user = token ? await findUserBySession(token) : null;
  return user && { id: user.id, name: user.name, role: user.role }; // no hash!
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function getInvoice(id) {
  const user = await requireUser();
  const invoice = await db.invoices.find(id);
  if (!invoice || invoice.userId !== user.id) return null;
  return invoice;
}
```

Whoever wants an invoice has to go through `getInvoice`, and this function asks both questions. The page need not think of anything: if `null` comes back, it calls `notFound()`. It does not reveal whether the invoice exists at all.

`cache` ensures that the session is read only once per page view, even if five components ask for it.

## Protecting every kind of door {#doors}

| Door              | What happens if it is not allowed                                              |
| ----------------- | ------------------------------------------------------------------------------ |
| Page              | `redirect("/login")` without login, `notFound()` for other people's things     |
| Server Action     | Return an error or `redirect`, **before** anything is changed                   |
| Route Handler     | Status **401** without login, **403** without permission. No redirection        |
| Client Component  | Can only hide buttons. This is convenience and not protection                   |

## The proxy: a doorman with little time {#proxy}

The file `proxy.js` beside the folder `app` runs before every request. It can redirect before a page is even begun:

```jsx title="proxy.jsx" runnable
// proxy.js
import { NextResponse } from "next/server";

export function proxy(request) {
  if (!request.cookies.has("session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
}

export const config = { matcher: ["/account/:path*"] };

// app/page.jsx
import Link from "next/link";

export default function Home() {
  return <Link href="/account/orders">My orders</Link>;
}

// app/account/orders/page.jsx
export default function Orders() {
  return <h1>Orders</h1>;
}

// app/login/page.jsx
export default async function Login({ searchParams }) {
  const { from } = await searchParams;
  return <h1>Please log in to see {from}</h1>;
}
```

`matcher` determines for which addresses it runs. `/account/:path*` means `/account` and everything below it.

The proxy only looks whether there **is** a card, and not whether it is valid. It should be quick and therefore not ask the database. So it is a convenience that saves unnecessary work. The real check remains in the data access layer. If somebody forgets an address in the `matcher`, the door there is still locked.

And caution with `?from=`: if you redirect there after the login, accept only addresses of your own that begin with a single `/`. Otherwise an attacker sends your visitors to a forged page with your link.

## Common mistakes {#mistakes}

:::mistake[Only asking whether somebody is logged in]
`/invoices/8` belongs to somebody else. Always compare the owner with the user of the session as well.
:::

:::mistake[Believing the user number from the form]
`formData.get("userId")` can be changed by anybody. Who is calling is said only by the session.
:::

:::mistake[Relying on the proxy alone]
A gap in the `matcher` is enough, and everything is open. Check where the data are read and written.
:::

:::mistake[The name as the cookie]
`cookies().set("user", "ana")` can be forged in ten seconds in the browser. The cookie must contain a random number or be signed.
:::

## Practice {#practice}

The tests log in, change addresses and call actions without permission. A cookie such as `session=...` is set directly in some tests.

::exercise{slug="next-login"}

::exercise{slug="next-predict-proxy"}

::exercise{slug="next-fix-invoice"}

::exercise{slug="next-complete-cookie"}

::exercise{slug="next-where-to-check"}

::exercise{slug="next-admin-area"}

## Check your knowledge {#check}

::knowledge-check
