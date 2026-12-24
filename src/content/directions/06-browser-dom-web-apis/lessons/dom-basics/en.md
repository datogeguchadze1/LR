---
title: DOM Basics
summary: The browser turns HTML into a tree of objects, and JavaScript can read and change this tree. This lesson shows how to find elements, change their text, classes and attributes, and create new ones safely.
objectives:
  - Describe the DOM as a tree of objects
  - Find elements with querySelector and querySelectorAll
  - Change text, classes and attributes
  - Create, insert and remove elements safely
---

## Why the DOM matters {#why}

A counter goes up, a menu opens, a new message appears. Whatever moves on a page, in the end somebody has changed the DOM. Libraries such as React do this for you, but they use exactly the same methods underneath. If you know them, you also understand what the libraries do and why something does not appear.

:::beginner
Imagine a family tree. At the top is the document, below it `<html>`, then `<head>` and `<body>`, and so on down to each single text.

```html
<body>
  <h1 id="title">Tea House</h1>
  <p class="note">Open today</p>
</body>
```

Here `body` is the **parent**, and `h1` and `p` are its **children** and **siblings** of each other.

In JavaScript each of these elements is an object. Working with it always takes two steps, first find and then change:

```js
const title = document.querySelector("#title");

title.textContent = "Welcome to the Tea House";
```

`document` is the whole page. `querySelector` takes a selector, just like in CSS, and returns the first matching element.

Try it out right now. Open the developer tools, go to the console and enter `document.querySelector("h1").textContent = "Hello"`.
:::

:::deep

## Nodes and elements {#nodes}

The tree consists of **nodes**. Elements are only one kind. Texts and comments are nodes too, and even the line break between two tags is a text node. That is why there are two sets of properties:

| All nodes         | Only elements              |
| ----------------- | -------------------------- |
| `childNodes`      | `children`                 |
| `firstChild`      | `firstElementChild`        |
| `nextSibling`     | `nextElementSibling`       |
| `parentNode`      | `parentElement`            |

Almost always you want the right column.

## Live and static lists {#live}

`querySelectorAll` returns a **static** list, a snapshot. `getElementsByClassName` and `children` are **live**: they change together with the page. Whoever removes elements from a live list in a loop skips every second one. Make an array of it first: `[...parent.children]`.

## Attributes and properties {#attributes}

An attribute stands in the HTML, and a property belongs to the object. Usually they are connected, but not always. With `<input value="a">` the attribute describes the **initial** value, whereas `input.value` is the current one. And `link.getAttribute("href")` returns `/menu`, but `link.href` the complete address.

## Building large parts {#fragment}

Each insertion can cause the browser to recalculate the page. A `DocumentFragment` collects many elements outside the page and inserts them in one step. `append(...elements)` with several elements achieves the same.
:::

## Finding elements {#finding}

| Method                             | Result                                       |
| ---------------------------------- | -------------------------------------------- |
| `document.querySelector(".note")`  | The first match or `null`                    |
| `document.querySelectorAll("li")`  | All matches as a list, possibly empty        |
| `document.getElementById("title")` | The element with this id or `null`           |
| `element.closest("article")`       | The nearest matching ancestor or itself      |
| `element.matches(".active")`       | `true` or `false`                            |

You can search within an element too: `card.querySelector("h2")` looks only inside the card.

If nothing matches, `querySelector` returns `null`. Accessing a property then leads to the best-known error of all: `Cannot read properties of null`. Either the selector is wrong, or the script runs before the HTML has been read. `<script src="app.js" defer>` solves the second case.

## Changing elements {#changing}

```js title="change.js"
const card = document.querySelector(".card");

card.textContent = "Sold out"; // text
card.classList.add("inactive"); // add a class
card.classList.remove("new"); // remove a class
card.classList.toggle("open"); // add or remove
card.setAttribute("aria-expanded", "true"); // any attribute
card.hidden = true; // many attributes are also properties
card.dataset.productId = "42"; // data-product-id="42"
```

Prefer changing classes to changing `style`. Then the appearance stays in the CSS, and JavaScript only says which state applies.

## Creating and removing {#creating}

```js title="list.js"
const list = document.querySelector("#teas");

for (const name of ["Sencha", "Oolong"]) {
  const item = document.createElement("li");
  item.textContent = name;
  list.append(item);
}

list.firstElementChild.remove();
```

A created element exists at first only in memory. It becomes visible when you insert it. `append` puts something at the end, `prepend` at the beginning, `before` and `after` next to an element, and `replaceChildren()` replaces all the content.

Step by step, this is what happens in the tree and on the page:

::visualization{id="dom-tree"}

## Text or HTML? {#safe-text}

`innerHTML` interprets a text as HTML. That is convenient, and dangerous as soon as the text comes from a user:

```js
// If name contains <img src=x onerror="...">, its code will run!
list.innerHTML += `<li>${name}</li>`;

// Safe: the text remains text
item.textContent = name;
```

Remember the rule: `textContent` for everything that comes from outside, and `innerHTML` only for text you have written yourself.

## Walking through the tree {#walking}

Because every element has children that have children of their own, recursion suits the tree. The same thing works with ordinary objects, which is why you can try it here:

```js title="walk.js" runnable
const page = {
  tag: "ul",
  children: [
    { tag: "li", children: [{ tag: "a", children: [] }] },
    { tag: "li", children: [] },
  ],
};

function printTree(node, depth = 0) {
  console.log("-".repeat(depth) + node.tag); // ul, then -li, then --a, then -li
  for (const child of node.children) {
    printTree(child, depth + 1);
  }
}

printTree(page);
```

In the browser it would be `node.tagName` instead of `node.tag`, and everything else would stay the same.

## Common mistakes {#mistakes}

:::mistake[Not expecting null]
`querySelector` returns `null` if nothing fits. Check the selector and the moment at which the script runs.
:::

:::mistake[Treating a list like an element]
`document.querySelectorAll("li").textContent = "x"` does nothing. Go through the list with `for...of`.
:::

:::mistake[Inserting user text with innerHTML]
This opens the door to foreign code. Use `textContent`.
:::

:::mistake[innerHTML += in a loop]
Each time, the whole content is read and rebuilt. Entries in input fields and event listeners are lost. Create elements and insert them with `append`.
:::

## Practice {#practice}

::exercise{slug="dom-update-card"}

::exercise{slug="dom-predict-walk"}

::exercise{slug="dom-fix-missing-element"}

::exercise{slug="dom-complete-create"}

::exercise{slug="dom-safe-methods"}

::exercise{slug="dom-walk-tree"}

## Check your knowledge {#check}

::knowledge-check
