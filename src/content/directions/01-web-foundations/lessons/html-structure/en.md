---
title: HTML Structure
summary: HTML describes what the parts of a page are, such as a heading, a paragraph, a link or a navigation. This lesson shows how elements are written and nested, what belongs in every document, and why the right element is worth more than the right look.
objectives:
  - Write elements with tags, content and attributes
  - Build a complete HTML document
  - Choose elements by meaning
  - Avoid the typical nesting errors
---

## Why structure matters {#why}

A page is read not only by people who see it. A screen reader reads it aloud, a search engine looks for the topic, and your JavaScript searches it for the right button. None of them sees that a text is large and bold. They all depend on what the HTML says: "this is a heading". Good structure is therefore the part of a page from which everything else profits.

:::beginner
HTML puts labels around content. A label is called a **tag**. Most come in pairs, one at the beginning and one with a slash at the end:

```html
<p>Tea is a drink.</p>
```

Here `p` stands for paragraph. The opening tag, the content and the closing tag together form an **element**.

Some elements need additional details. They are called **attributes** and stand in the opening tag:

```html
<a href="https://example.com">To the example</a>
```

`a` is a link, and `href` says where it leads.

Elements can contain other elements, like boxes in boxes:

```html
<p>Tea is a <strong>hot</strong> drink.</p>
```

Remember one rule: whatever you opened last, you close first.
:::

:::deep

## From text to tree {#tree}

The browser turns the text into a tree of objects, the **DOM**. Every element has one parent and any number of children. CSS and JavaScript work with this tree, not with your text. That is why the page in the developer tools can look different from the file.

## The parser forgives {#error-recovery}

HTML never stops with a syntax error. The standard prescribes exactly how faulty text is repaired, so all browsers arrive at the same tree. The result may nevertheless surprise you. A `<p>` is closed automatically as soon as a block element such as `<div>` or `<ul>` begins:

```html
<p>Shopping: <ul><li>Bread</li></ul></p>
```

This becomes an empty-ended paragraph, then a list next to it, then one more empty paragraph. Validators such as the one from the W3C report such places.

## Void elements {#void-elements}

`img`, `br`, `hr`, `input`, `meta` and `link` have no content and therefore no closing tag. The slash in `<br />` is allowed but has no meaning. With other elements, such as `<div />`, the slash is ignored, and the element stays open.

## Escaping text {#entities}

`<` and `&` have a special meaning. In text you write them as `&lt;` and `&amp;`, and quotation marks within attributes as `&quot;`. If text from users is inserted into a page without this, it can contain active HTML. This is the security hole called cross-site scripting.
:::

## The skeleton of a page {#document}

```html title="index.html"
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Tea House</title>
    <link rel="stylesheet" href="styles.css" />
    <script src="app.js" defer></script>
  </head>
  <body>
    <h1>Welcome to the Tea House</h1>
    <p>Open every day from 9 to 18.</p>
  </body>
</html>
```

| Line                  | Task                                                                       |
| --------------------- | -------------------------------------------------------------------------- |
| `<!doctype html>`     | Switches the browser to modern behaviour                                   |
| `lang="en"`           | Language of the page, for pronunciation and translation. Georgian is `ka`  |
| `<head>`              | Details about the page that are not displayed                              |
| `<meta charset>`      | Character encoding. Without `utf-8`, Georgian letters can become a jumble  |
| `<meta name="viewport">` | Makes the page fit the width of a phone                                 |
| `<title>`             | Text in the tab and in search results                                      |
| `defer`               | Runs the script only after the HTML has been read                          |
| `<body>`              | Everything that can be seen                                                |

## The most important elements {#elements}

| Purpose           | Element                        | Note                                             |
| ----------------- | ------------------------------ | ------------------------------------------------ |
| Headings          | `<h1>` to `<h6>`               | One `h1` per page, then without leaving out a level |
| Paragraph         | `<p>`                          |                                                  |
| Emphasis          | `<strong>`, `<em>`             | Important, stressed                              |
| Lists             | `<ul>`, `<ol>` with `<li>`     | Without and with an order                        |
| Link              | `<a href="...">`               | Leads somewhere                                  |
| Button            | `<button type="button">`       | Does something                                   |
| Picture           | `<img src="..." alt="...">`    | `alt` describes the picture in words             |
| Table             | `<table>`, `<tr>`, `<th>`, `<td>` | For data, not for arranging the page          |
| Neutral box       | `<div>`, `<span>`              | Without meaning, if nothing else fits            |

A picture that carries information needs an `alt` text. If it is pure decoration, write `alt=""`, and a screen reader skips it.

## Areas of a page {#landmarks}

```html title="layout.html"
<body>
  <header>
    <nav>
      <a href="/">Home</a>
      <a href="/menu">Menu</a>
    </nav>
  </header>

  <main>
    <h1>Our teas</h1>
    <section>
      <h2>Green tea</h2>
      <article>
        <h3>Sencha</h3>
        <p>Fresh and slightly sweet.</p>
      </article>
    </section>
  </main>

  <footer>
    <p>Tea House, Tbilisi</p>
  </footer>
</body>
```

On the screen, `<main>` looks just like a `<div>`. The difference is that people who use a screen reader can jump straight to the main content, and you recognise at a glance what each part is for.

## HTML from JavaScript {#from-javascript}

Because HTML is text, a program can put it together:

```js title="card.js" runnable
function teaCard(name, price) {
  return `<article><h3>${name}</h3><p>${price} GEL</p></article>`;
}

console.log(teaCard("Sencha", 12)); // <article><h3>Sencha</h3><p>12 GEL</p></article>
```

Text between backticks is called a template. `${name}` is replaced by the value. This is exactly how servers and tools such as React create pages. You will use this form in the exercises.

## Common mistakes {#mistakes}

:::mistake[Choosing a heading by its size]
`h4` because it "looks smaller" destroys the outline. The level follows from the structure. The size is the task of CSS.
:::

:::mistake[Building a button out of a div]
A `<div>` that reacts to clicks cannot be reached with the keyboard and is not announced as a button. `<button>` can do both from the start.
:::

:::mistake[Crossing tags]
`<strong><em>text</strong></em>` is wrong. The last one opened is closed first: `<strong><em>text</em></strong>`.
:::

:::mistake[Using the same id twice]
An `id` may occur only once per page, otherwise links and scripts find only the first one. For several elements use `class`.
:::

## Practice {#practice}

::exercise{slug="html-build-article"}

::exercise{slug="html-predict-text"}

::exercise{slug="html-fix-nesting"}

::exercise{slug="html-complete-skeleton"}

::exercise{slug="html-choose-meaning"}

::exercise{slug="html-build-list"}

## Check your knowledge {#check}

::knowledge-check
