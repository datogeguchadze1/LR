---
title: Cross-Site Scripting
summary: If text from a stranger is treated as part of your page, the stranger's code runs in the browsers of your visitors. This lesson shows how this gap arises, how to close it by treating text as text, and which safety nets limit the damage.
objectives:
  - Explain how foreign text turns into running code
  - Insert text safely into HTML, attributes and addresses
  - Know the dangerous places in frameworks
  - Set up a Content Security Policy as a second layer
---

## Why this gap is so widespread {#why}

A guest book shows what visitors have written. Somebody enters not a greeting but a little piece of HTML. If the page inserts it unchanged, every later visitor's browser takes it for part of the page and carries it out, with all the rights of the logged-in person. The page can then be changed, messages can be sent in their name, and forms can be intercepted. For decades cross-site scripting, XSS for short, has been among the most frequent gaps on the web. Yet the cause is always the same, and so is the cure.

:::beginner
Imagine a teacher who reads out notes from a box. On one it says: "Anna says hello." On another: "Class, close your books and go home."

The second note is a trick. It only works if the class cannot tell the difference between **what is being read out** and **an instruction from the teacher**. The solution is quotation marks: "On this note it says: 'Class, close your books …'." Now it is only a text again.

In the browser it is the same:

```js
const name = getNameFromStranger();

greeting.innerHTML = `Hello, ${name}`; // the note becomes an instruction
greeting.textContent = `Hello, ${name}`; // the note remains a text
```

`innerHTML` reads the text as HTML. If it contains tags, elements come into being. `textContent` displays exactly the characters, including `<` and `>`.

Remember one sentence: **data is never code**.
:::

:::deep

## Three ways to the same result {#kinds}

| Kind           | Where the foreign text comes from                                               |
| -------------- | ------------------------------------------------------------------------------- |
| **Stored**     | It was saved, for example as a comment, and affects everyone who looks at it    |
| **Reflected**  | It is in a link, for example as a search term, and the server repeats it in the page |
| **DOM-based**  | It never reaches the server. JavaScript in the page reads it, for example from `location.hash`, and inserts it |

The third kind cannot be noticed on the server at all, which is why the front end must be just as careful.

## Every place has its own rules {#context}

Escaping depends on **where** the text goes. In the text of an element `<` and `&` are dangerous, in an attribute also the quotation mark, in an address the protocol, and in a `<script>` block or an event attribute practically nothing is safe. Never insert foreign data there. Pass it as JSON in a `data-` attribute or in `<script type="application/json">`, and escape `<` as `\u003c`.

## Trusted Types {#trusted-types}

With the header `require-trusted-types-for 'script'` the browser refuses ordinary texts at dangerous places such as `innerHTML`. They only accept values that have passed through a function you have defined. In this way a whole class of mistakes becomes impossible instead of merely unlikely.
:::

## Text in the page {#text}

The safest way is not to build HTML from foreign text at all. Use `textContent`, `createElement` and `append`.

If you do create HTML as text, for example on a server, replace the characters with a special meaning:

```js title="escape.js" runnable
const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (character) => replacements[character]);
}

const comment = "I <b>love</b> tea & cake";
console.log(`<p>${escapeHtml(comment)}</p>`); // <p>I &lt;b&gt;love&lt;/b&gt; tea &amp; cake</p>
```

The visitor sees exactly what was typed. And always put attributes in quotation marks: `<input value="${escapeHtml(value)}">`. Without them a space is enough to add a further attribute.

Escape on **output**, not when saving. The database should contain the original, because the same text may later go into an email, a PDF or JSON, where other rules apply.

## Addresses {#urls}

An address can also contain code, with the protocol `javascript:`. Escaping does not help here, because it contains no special characters. Check the protocol against a list of what is permitted:

```js title="safe-url.js" runnable
function isSafeUrl(value) {
  try {
    return ["https:", "http:", "mailto:"].includes(new URL(value, "https://example.com").protocol);
  } catch {
    return false;
  }
}

console.log(isSafeUrl("https://tea.example")); // true
console.log(isSafeUrl("/menu")); // true
console.log(isSafeUrl("javascript:void 0")); // false
```

## Frameworks help, but have doors {#frameworks}

React, Vue, Svelte and the like escape automatically when you write `{name}`. That prevents most mistakes. Pay attention at the places where you bypass this:

| Place                                         | Danger                                     |
| --------------------------------------------- | ------------------------------------------ |
| `dangerouslySetInnerHTML`, `v-html`, `{@html}` | HTML is inserted unchecked                |
| `href={userUrl}`                              | `javascript:` addresses                    |
| `innerHTML` through a `ref`                   | Bypasses the framework completely          |
| Spreading `{...userProps}`                    | Foreign attributes come along              |

## When HTML is wanted {#sanitizing}

Sometimes people should be allowed to format text, as in an editor. Then neither escaping nor trusting helps. A **sanitizer** goes through the HTML and leaves only what is on a list of harmless elements. Use a proven library such as **DOMPurify**:

```js
element.innerHTML = DOMPurify.sanitize(richText);
```

Never write one yourself, and certainly not with `replace`. Browsers forgive so many faulty spellings that a pattern never catches all of them. With Markdown, switch off raw HTML or clean the result.

## The second layer: CSP {#csp}

Everyone overlooks something at some time. A **Content Security Policy** tells the browser which scripts may run at all. If foreign code gets into the page anyway, it is not executed:

```http
Content-Security-Policy: script-src 'nonce-r4nd0m' 'strict-dynamic'; object-src 'none'; base-uri 'none'
```

Only scripts with the matching random value run: `<script nonce="r4nd0m">`. The value is created anew for every response, so nobody can guess it. With `'unsafe-inline'` this protection would be lifted.

Begin with `Content-Security-Policy-Report-Only`. The browser then only reports violations, and you see what you would break.

In addition, `HttpOnly` cookies prevent scripts from reading the session. But CSP and cookies only reduce the damage. The first layer is and remains: treat data as data.

## Common mistakes {#mistakes}

:::mistake[Filtering the word script]
Removing `<script>` helps little, because code can stand in many other places, such as event attributes. Escape or use a sanitizer.
:::

:::mistake[Checking only on input]
Data also comes from imports, other services and old records. What counts is the moment of output.
:::

:::mistake[Trusting data from your own database]
It was once entered by a stranger. It remains foreign data.
:::

:::mistake[Regarding CSP as a replacement]
It is a safety belt, not a brake. First close the gap.
:::

## Practice {#practice}

::exercise{slug="xss-escape-html"}

::exercise{slug="xss-predict-escaping"}

::exercise{slug="xss-fix-comment"}

::exercise{slug="xss-complete-safe"}

::exercise{slug="xss-which-safe"}

::exercise{slug="xss-safe-url"}

## Check your knowledge {#check}

::knowledge-check
