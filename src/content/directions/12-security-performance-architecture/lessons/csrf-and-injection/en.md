---
title: CSRF and Injection
summary: Two kinds of attack abuse trust. With CSRF a foreign page uses your login, and with injection foreign text becomes part of a command. This lesson shows how both work in principle, and the few habits with which you reliably rule them out.
objectives:
  - Explain why a browser sends cookies with forged requests too
  - Protect actions with SameSite, checks of the origin and tokens
  - Keep data out of SQL, shell commands and patterns
  - Prevent prototype pollution when merging objects
---

## Why trust is the weak point {#why}

Your server trusts the session cookie: whoever brings it must be Ana. Your database trusts your program: what it sends must be meant that way. In both cases it is nearly always true. The two attacks in this lesson create the exception. The request really does come from Ana's browser, only Ana did not want it. The command really does come from your program, only a part of it was written by a stranger. If you know this pattern, you recognise the danger at a glance.

:::beginner
**CSRF** (cross-site request forgery) is like a forged standing order. You have an account at a bank, and the clerk knows your face. Somebody puts a form in front of you, disguised as a competition: "Sign here!" It is really a transfer. Your signature is genuine, but you did not know what you were signing.

On the web the signature is the **cookie**. The browser attaches it to every request to the bank, no matter which page triggered it.

**Injection** is like a form to be filled in: "Please deliver ______ pizzas." Somebody writes into the gap: "2 pizzas and also my neighbour's television". If the delivery person simply reads the sentence aloud and carries it out, the gap has become an instruction.

The remedy in both cases:

- Ask additionally: "**Did you really want this, here, on our page?**"
- Keep the gap a gap: a number is a number, a name is a name, and nothing in it is ever carried out.
:::

:::deep

## Why a JSON API is not automatically safe {#json-api}

A form can only send three content types, and `application/json` triggers a preflight. Whoever **insists** on `Content-Type: application/json` is therefore already well protected. Many servers, however, also read JSON if it is declared as `text/plain`, and then the protection is gone. If you identify yourself with a header such as `Authorization` instead of a cookie, there is no CSRF, because the browser does not attach it by itself.

## Second-order injection {#second-order}

A name is stored correctly with a parameter. Months later another part of the program reads it from the database and puts it into a command with `+`, trusting it because it comes "from our own database". So always use parameters, regardless of the origin.

## What a parameter cannot do {#identifiers}

Parameters stand only for **values**, not for names of tables and columns or for `ASC`. For a sortable table, choose from a fixed list. A library such as Drizzle, Prisma or Kysely helps, but they too have an exit for raw SQL where you have to take care yourself.

## Regular expressions {#redos}

If foreign text becomes a pattern, the stranger determines the behaviour, and certain patterns take minutes for a short text (**ReDoS**). Escape the text (`RegExp.escape` or a function of your own), or use `includes`.
:::

## CSRF: three layers of protection {#csrf}

**1. SameSite.** With `SameSite=Lax` the browser does not send the cookie along when a foreign page sends a form or uses `fetch`. This removes the basis of most attacks. Two conditions: changes must never happen with `GET`, because `Lax` permits links, and you have to trust your subdomains.

**2. Checking the origin.** With every changing request browsers state where it comes from. Compare this on the server:

```js title="origin-check.js" runnable
function isOwnRequest(request, ownOrigin) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return true;
  return request.headers.origin === ownOrigin;
}

const own = "https://shop.example";
console.log(isOwnRequest({ method: "POST", headers: { origin: own } }, own)); // true
console.log(isOwnRequest({ method: "POST", headers: { origin: "https://evil.example" } }, own)); // false
```

A page cannot forge the header `Origin`. Modern browsers also send `Sec-Fetch-Site: same-origin`.

**3. A token.** The server puts a random value into its own form and expects it back. A foreign page cannot read it, thanks to the same-origin policy. Frameworks such as Django, Rails and Laravel do this automatically. Next.js compares the origin with server actions.

For particularly important steps, such as changing the password or the email address, ask for the password once more.

## Injection: data is not a command {#injection}

The mistake always looks the same. A command is put together as text, with foreign data in the middle:

```js title="sql.js"
// Dangerous: the name becomes part of the command
db.query(`SELECT * FROM users WHERE name = '${name}'`);

// Safe: command and data travel separately
db.query("SELECT * FROM users WHERE name = $1", [name]);
```

In the second version the database receives the command and the value **separately**. It has already understood the command before it looks at the value. Whatever stands in the value, it stays a value. This is called a **prepared** or **parameterised** query.

The first version is also simply wrong, by the way. It fails with the name O'Brien.

The same pattern elsewhere:

| Where          | Dangerous                          | Safe                                          |
| -------------- | ---------------------------------- | --------------------------------------------- |
| SQL            | Text with `${...}`                 | Parameters                                    |
| Shell          | `exec("convert " + file)`          | `execFile("convert", [file])`                 |
| HTML           | `innerHTML`                        | `textContent`                                 |
| File paths     | `join(folder, name)`               | Check the resolved path                       |
| NoSQL          | `find({ name: body.name })`        | First check that it is a text                 |
| Own code       | `eval(text)`, `new Function(text)` | `JSON.parse`, a table of functions            |

With NoSQL the danger lies in the type. If the body contains an **object** instead of a text, a comparison becomes an instruction such as "not equal to". Check the types at the entrance, for example with a schema.

## Prototype pollution {#prototype-pollution}

This is an injection peculiar to JavaScript. Whoever merges foreign objects recursively can be led onto the common prototype of all objects by the key `__proto__`. A property that appears there suddenly exists **everywhere**:

```js title="merge.js" runnable
const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

function merge(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (FORBIDDEN.has(key)) continue;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      target[key] = merge(Object.hasOwn(target, key) ? target[key] : {}, value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

const input = JSON.parse('{"theme":"dark","__proto__":{"isAdmin":true}}');
const settings = merge({}, input);

console.log(settings.theme); // dark
console.log({}.isAdmin); // undefined
```

It is safest not to merge foreign objects at all but to take over only known fields. For tables with foreign keys use a `Map` or `Object.create(null)`.

## Least privilege {#least-privilege}

Assume that a gap is overlooked one day, and limit what is then possible. The database user of a web application does not need to delete tables. A report needs only reading rights. An error message shows no SQL. Each limit turns a catastrophe into an incident.

## Common mistakes {#mistakes}

:::mistake[Changing something with GET]
A picture with the address `/account/delete` is then enough. `SameSite=Lax` does not help against a link. Use `POST` or `DELETE`.
:::

:::mistake[Escaping quotation marks yourself]
`name.replace("'", "''")` forgets encodings, numbers and other databases. Use parameters.
:::

:::mistake[Parameters for the column name]
`ORDER BY $1` sorts by a constant text. Choose the column from a fixed list.
:::

:::mistake[Believing that the front end prevents it]
Requests can be sent with any program. All the checks have to be on the server.
:::

## Practice {#practice}

::exercise{slug="csrf-check-request"}

::exercise{slug="csrf-predict-cookies"}

::exercise{slug="injection-fix-sort"}

::exercise{slug="injection-complete-parameter"}

::exercise{slug="injection-what-protects"}

::exercise{slug="injection-build-query"}

## Check your knowledge {#check}

::knowledge-check
