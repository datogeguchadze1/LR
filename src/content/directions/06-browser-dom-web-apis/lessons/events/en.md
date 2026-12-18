---
title: Events
summary: Clicks, key presses and finished downloads reach your program as events. This lesson shows how to listen for them, how an event travels through the tree, and how a single listener can serve a whole list.
objectives:
  - Register and remove event listeners
  - Use the event object to learn what happened
  - Explain capturing, target and bubbling
  - Handle many elements with event delegation
---

## Why events matter {#why}

A page does most of its work in reaction to something. Yet the typical problems are surprising: a list entry added later does not react to clicks, a click on a button also closes the card around it, or a form reloads the page although you only wanted to check the entries. All three become clear once you know which way an event takes through the page.

:::beginner
An event listener is like a doorbell. You say once: "When somebody rings, do this." Then you carry on with other things. When it rings, your function is called.

```js
const button = document.querySelector("#save");

button.addEventListener("click", () => {
  console.log("saved");
});
```

There are three parts: **where** you listen (`button`), **what** for (`"click"`), and **what** should happen (the function).

The function is passed on, not called. That is why it is `save` and not `save()`:

```js
button.addEventListener("click", save); // right: call it later
button.addEventListener("click", save()); // wrong: called immediately
```

Your function receives an **event object** that describes what happened, for example which key was pressed:

```js
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") search();
});
```
:::

:::deep

## The way through the tree {#phases}

An event travels in three phases. It begins at the window and goes down to the element (**capturing**), arrives there (**target**) and rises back up again (**bubbling**). Listeners normally react on the way up. With `{ capture: true }` they react on the way down, before all those further inside.

Some events do not bubble, among them `focus`, `blur`, `mouseenter` and `load`. For `focus` there is the counterpart `focusin`, which does.

## Four ways of intervening {#stopping}

| Call                         | Effect                                                              |
| ---------------------------- | ------------------------------------------------------------------- |
| `preventDefault()`           | Prevents the reaction of the browser, the event continues           |
| `stopPropagation()`          | The event does not go any further through the tree                  |
| `stopImmediatePropagation()` | Other listeners on the same element are not called either           |
| `return false`               | Has no effect with `addEventListener`                               |

Use `stopPropagation` sparingly. Other parts of the page, such as a menu that closes on a click outside it, rely on receiving the event.

## Options {#options}

With `{ once: true }` a listener removes itself after the first call. `{ signal }` connects it with an `AbortController`. `{ passive: true }` promises not to call `preventDefault`, so the browser can scroll without waiting for your code.

## Synchronous or not {#dispatch}

If the user clicks, the listeners run as a task of the event loop. `element.dispatchEvent(event)` and `element.click()`, however, call them **immediately**, and the next line runs only afterwards.
:::

## The event object {#event-object}

| Property              | Meaning                                                 |
| --------------------- | ------------------------------------------------------- |
| `event.type`          | Kind of event, such as `"click"`                        |
| `event.target`        | The element where it happened                           |
| `event.currentTarget` | The element on which the listener was registered        |
| `event.key`           | The key, such as `"Enter"` or `"a"`                     |
| `event.clientX`       | Position of the mouse pointer                           |

The distinction in the second and third lines is important. If somebody clicks on the symbol in a button, `target` is the symbol and `currentTarget` the button.

## Preventing the default {#prevent-default}

The browser has reactions of its own: links open pages, and forms are sent. `preventDefault` turns this off:

```js title="form.js"
form.addEventListener("submit", (event) => {
  event.preventDefault(); // do not reload the page
  sendInBackground(new FormData(form));
});
```

Listen for `submit` on the form, not for `click` on the button. Then pressing Enter works too.

## Removing listeners {#removing}

To remove a listener you need **the same** function again. An arrow function written anew is a different one, even if it looks the same:

```js title="remove.js" runnable
const target = new EventTarget();
const hello = () => console.log("hello"); // hello

target.addEventListener("greet", hello);
target.dispatchEvent(new Event("greet"));

target.removeEventListener("greet", hello);
target.dispatchEvent(new Event("greet")); // nobody is listening any more
```

`EventTarget` is the class behind all elements. You can use it without a page as well, as here.

## Bubbling and delegation {#delegation}

Because events rise, a list hears the clicks on its entries. Instead of a hundred listeners on a hundred buttons, one on the list is enough:

```js title="delegation.js"
const list = document.querySelector("#tasks");

list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return; // clicked somewhere else

  button.closest("li").remove();
});
```

This is called **event delegation**. It has two advantages: it saves memory, and it also works for entries that are added **later**. `closest` is needed because `target` may be a symbol inside the button.

## Your own events {#custom}

With `CustomEvent` parts of a program can inform each other without knowing each other. The data is in `detail`:

```js title="custom.js" runnable
const shop = new EventTarget();

shop.addEventListener("order", (event) => {
  console.log(`packing ${event.detail.item}`); // packing tea
});
shop.addEventListener("order", (event) => {
  console.log(`invoice for ${event.detail.price}`); // invoice for 12
});

shop.dispatchEvent(new CustomEvent("order", { detail: { item: "tea", price: 12 } }));
```

If elements are to notify their parents, add `bubbles: true`.

## Common mistakes {#mistakes}

:::mistake[Calling the function instead of passing it]
`addEventListener("click", save())` runs `save` immediately and registers its result. Write `save`, or `() => save(id)` if it needs arguments.
:::

:::mistake[Removing a new function]
`removeEventListener("click", () => save())` removes nothing. Keep the function in a variable, or use `{ signal }`.
:::

:::mistake[Registering repeatedly]
If a function that registers listeners runs every time something is displayed, one click soon triggers ten reactions. Register once, or use delegation.
:::

:::mistake[Using div instead of button]
A `<div>` with `click` does not react to the keyboard. `<button>` fires `click` with Enter and the space bar as well.
:::

## Practice {#practice}

::exercise{slug="events-emit-and-listen"}

::exercise{slug="events-predict-order"}

::exercise{slug="events-fix-removal"}

::exercise{slug="events-complete-submit"}

::exercise{slug="events-true-statements"}

::exercise{slug="events-delegation"}

## Check your knowledge {#check}

::knowledge-check
