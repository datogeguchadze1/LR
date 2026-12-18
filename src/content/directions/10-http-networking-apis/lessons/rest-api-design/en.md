---
title: Designing a REST API
summary: A good API can be guessed. Whoever knows one address also knows the others. This lesson shows how to name resources, use methods and status codes consistently, report errors helpfully, deliver long lists in pages, and change an API without breaking anything.
objectives:
  - Model addresses around resources instead of actions
  - Use methods and status codes consistently
  - Design uniform error messages and validation
  - Offer pagination, filters and versions
---

## Why design matters {#why}

You can change the inside of your program at any time. But as soon as others use your API, every name is a promise. A field called `usr_nm` or an address such as `/getAllTeasNew2` will be with you for years. The good news: there are conventions that millions of developers already know. Whoever follows them needs to explain little, and tools, caches and libraries work without any extra effort.

:::beginner
Imagine a library. It has **things**: books, readers, loans. And there are a few **actions**, always the same ones: look at, add, change, remove.

In a REST API the things stand in the address and the actions in the method:

| Request              | Meaning                      |
| -------------------- | ---------------------------- |
| `GET /books`         | Show me the books            |
| `GET /books/7`       | Show me book number 7        |
| `POST /books`        | Here is a new book           |
| `PATCH /books/7`     | Change something in book 7   |
| `DELETE /books/7`    | Remove book 7                |

Now guess: how do you get all the readers? Precisely, `GET /readers`. You did not need any documentation for that.

In this language such things are called **resources**. Their names are nouns in the plural, never verbs. So `/books` and not `/getBooks`.
:::

:::deep

## What REST really means {#rest}

REST was described by Roy Fielding in 2000 as an architectural style: stateless, with uniform interfaces, cacheable and in layers. Strictly speaking it also includes links in the responses that show what is possible next (HATEOAS). Hardly any API goes that far. What is usually called "REST" is JSON over HTTP with resources, and this is perfectly fine for most purposes.

## Twice clicked, once paid {#idempotency}

`POST` is not idempotent. If the connection breaks off after a payment, the client does not know whether it should try again. With a header `Idempotency-Key`, a random value created by the client, the server recognises the repetition. It stores the key together with the result and returns the same result the second time.

## Changing at the same time {#concurrency}

Two people open the same article, both change it, and the second overwrites the first without noticing. With `ETag` and `If-Match: "v3"` the server can refuse if the version is no longer up to date: `412 Precondition Failed`.

## Alternatives {#alternatives}

With **GraphQL** the client describes exactly which fields it wants. This suits many different views of strongly linked data but makes caching and limiting more difficult. **gRPC** is fast and strictly typed and used between servers. **tRPC** shares types between TypeScript on both sides. REST remains the best choice if strangers are to use your API.
:::

## Addresses {#urls}

| Good                              | Less good                  | Reason                                   |
| --------------------------------- | -------------------------- | ---------------------------------------- |
| `/books`                          | `/getBooks`                | The method already says what happens     |
| `/books/7`                        | `/book?id=7`               | One thing, one address                   |
| `/books/7/reviews`                | `/reviewsOfBook/7`         | Belonging is shown by the order          |
| `/books?author=12&sort=title`     | `/books/author/12/sorted`  | Filters belong in the query              |
| `/order-items`                    | `/orderItems_List`         | Lower case with hyphens                  |

Do not nest more than one level. `/readers/3/loans/9/book/reviews` is hard to use. Better: `/books/7/reviews`.

Some actions do not fit, such as cancelling an order. Then either change a field (`PATCH /orders/5` with `{"status":"cancelled"}`) or treat the action as a thing: `POST /orders/5/cancellation`.

## Which answer to which request {#responses}

| Request       | Success                                                 | Typical errors          |
| ------------- | ------------------------------------------------------- | ----------------------- |
| `GET` list    | `200`, an empty list is a success too                   |                         |
| `GET` one     | `200`                                                   | `404`                   |
| `POST`        | `201` with the new object and the header `Location`     | `400`, `409`, `422`     |
| `PUT`/`PATCH` | `200` with the changed object                           | `400`, `404`, `409`     |
| `DELETE`      | `204` without content                                   | `404`                   |

In addition, everywhere `401` (who are you?), `403` (you may not) and `429` (too many).

## Useful errors {#errors}

An error message has two readers: a program and a person. Give both something, and always in the same form:

```json
{
  "error": {
    "code": "validation_failed",
    "message": "Some fields are invalid.",
    "fields": {
      "title": "Must not be empty.",
      "year": "Must be a whole number."
    }
  }
}
```

Programs react to `code`, which never changes. People read `message`. With `fields` a form can show the message right next to the field. There is also a standard for this, `application/problem+json`.

Report **all** the faulty fields at once:

```js title="validate.js" runnable
function validateBook(input) {
  const fields = {};
  if (typeof input.title !== "string" || input.title.trim() === "") fields.title = "Must not be empty.";
  if (!Number.isInteger(input.year)) fields.year = "Must be a whole number.";
  return Object.keys(fields).length === 0 ? null : fields;
}

console.log(validateBook({ title: "Tea", year: 2020 })); // null
console.log(Object.keys(validateBook({ title: " ", year: "2020" })).join(", ")); // title, year
```

Take over only the fields you know. Whoever stores `{...input}` unchecked allows a request to set `isAdmin: true`. This is called **mass assignment**.

## Long lists {#pagination}

Never return an unlimited list. What works with twenty books fails with two million. There are two ways:

| Way       | Example                         | Advantage                       | Disadvantage                                             |
| --------- | ------------------------------- | ------------------------------- | -------------------------------------------------------- |
| Page      | `?page=3&limit=20`              | Simple, jumping to a page       | Slow at the end, entries shift when something new arrives |
| Cursor    | `?after=abc123&limit=20`        | Fast and stable                 | Only forwards                                            |

```json
{
  "items": [],
  "nextCursor": "eyJpZCI6NDB9"
}
```

Set an upper limit for `limit`, otherwise somebody asks for a million. And return an object, not a bare array. Then you can add something later, such as the total number.

## Changing without breaking {#versioning}

**Adding** is harmless: new fields, new addresses, new optional parameters. **Breaking** are removing, renaming, changing a type and making something mandatory.

If it cannot be avoided, use a version, usually in the address: `/v2/books`. Keep the old one running for a while, announce the end, and measure who still uses it.

## Describing it {#documentation}

With **OpenAPI** you describe an API in a file that machines can read. From it, documentation with a "Try it out" button, types for TypeScript and tests can be generated. Examples help more than long explanations.

## Common mistakes {#mistakes}

:::mistake[200 with an error in the body]
`200 OK` with `{"success": false}` deceives caches, monitoring and every library. Use the right status.
:::

:::mistake[Passing on the database]
If the response is exactly the row of the table, you reveal password hashes and internal fields, and can never change the table again. Choose the fields explicitly.
:::

:::mistake[Different forms]
`created_at` here and `createdAt` there, sometimes a list and sometimes an object. Decide once, and write it down.
:::

:::mistake[Not checking whose it is]
`GET /orders/17` must check that order 17 belongs to the person asking. Otherwise one only has to count up. This is the most frequent serious gap in APIs.
:::

## Practice {#practice}

::exercise{slug="rest-validate-input"}

::exercise{slug="rest-predict-cursor"}

::exercise{slug="rest-fix-response"}

::exercise{slug="rest-complete-routes"}

::exercise{slug="rest-good-design"}

::exercise{slug="rest-paginate"}

## Check your knowledge {#check}

::knowledge-check
