---
title: Forms with JavaScript
summary: HTML can display and check a form, and JavaScript makes it comfortable. This lesson shows how to read entries with FormData, show helpful error messages in the right place, and send a form without losing anything.
objectives:
  - Read all the entries of a form with FormData
  - Convert texts into the types you need
  - Show understandable errors next to the fields
  - Send a form without reloading and prevent sending it twice
---

## Why bother with JavaScript {#why}

A plain HTML form works. But it reloads the page, its messages look different in every browser, and it cannot check whether two passwords are identical. With a little JavaScript the page stays in place, the messages are clear, and nobody has to type anything twice. The art lies in adding to the abilities of the browser instead of rebuilding them.

:::beginner
Imagine a person at a counter. You hand in your form. They look at it, and if something is missing, they point to the place and say what they need. They do not throw the form away.

That is how your program should behave, in four steps:

1. Stop the browser from reloading the page.
2. Read the entries.
3. Check them.
4. Either show what is missing, or send them.

```js
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const data = new FormData(form);
  const email = data.get("email");

  if (email === "") {
    showError("Please enter your email address.");
    return;
  }
  send(data);
});
```

`FormData` collects all the fields that have a `name`. You do not have to search for each of them individually.
:::

:::deep

## The checks of the browser in JavaScript {#constraint-validation}

Every field has a `validity` object, with properties such as `valueMissing`, `typeMismatch`, `tooShort`, `patternMismatch` and `rangeOverflow`. With `form.noValidate = true` you turn off the built-in messages, but the checks continue to work. So you can keep the rules in the HTML and write only the texts yourself:

```js
function messageFor(input) {
  const { validity } = input;
  if (validity.valueMissing) return "Please fill in this field.";
  if (validity.typeMismatch) return "This does not look like an email address.";
  if (validity.tooShort) return `At least ${input.minLength} characters, please.`;
  return "";
}
```

`setCustomValidity("text")` marks a field as invalid for a reason of your own, and an empty text removes the mark. Do not forget the second part, otherwise the form can never be sent again.

## submit and requestSubmit {#request-submit}

`form.submit()` sends immediately, without a check and **without** a `submit` event. `form.requestSubmit()` behaves like a click on the button. You almost always want the second.

## Both kinds of input {#input-change}

`input` fires on every change, even when something is pasted or spoken. `change` fires only when the field is left or an option has been chosen. `keydown` is not suitable for observing a value, because it does not notice pasting with the mouse.

## Errors for everybody {#accessible-errors}

Connect a message to its field with `aria-describedby`, and mark the field with `aria-invalid="true"`. After a failed attempt set the focus to the first wrong field. A screen reader then reads out the name and the error.
:::

## Reading entries {#form-data}

`FormData` works with entries of name and value. You can try it without a page too:

```js title="read.js" runnable
const data = new FormData(); // in the browser: new FormData(form)
data.append("name", "Nino");
data.append("guests", "3");
data.append("extra", "tea");
data.append("extra", "cake");

console.log(data.get("name")); // Nino
console.log(typeof data.get("guests")); // string
console.log(data.getAll("extra").join(", ")); // tea, cake
console.log(data.get("phone")); // null
```

| Call               | Result                                                             |
| ------------------ | ------------------------------------------------------------------ |
| `get(name)`        | The first value, or `null` if there is no such entry               |
| `getAll(name)`     | All the values, important for checkboxes and multiple choice       |
| `has(name)`        | Whether there is an entry, suitable for a single checkbox          |
| `Object.fromEntries(data)` | A plain object, but only the **last** value for each name |

All values are text, or files. If you want to calculate, you have to convert them:

```js title="convert.js" runnable
const entries = { guests: "3", newsletter: "on", note: "  window seat " };

const booking = {
  guests: Number(entries.guests),
  newsletter: entries.newsletter === "on",
  note: entries.note.trim(),
};

console.log(booking.guests + 1); // 4
console.log(booking.newsletter); // true
console.log(booking.note); // window seat
```

## When to complain {#timing}

| Moment                       | Effect                                                        |
| ---------------------------- | ------------------------------------------------------------- |
| On the first key press       | Annoying: "Invalid email" appears after the first letter      |
| When leaving the field       | Good for single rules                                         |
| When sending                 | Always necessary                                              |
| After an error, on each input | Good: the message disappears as soon as the entry is right   |

In CSS, `:user-invalid` helps. It applies only after somebody has worked on the field, unlike `:invalid`, which applies right at the start.

A good message says what to do: "The password needs at least 10 characters" instead of "Invalid input".

## Sending without reloading {#sending}

```js title="send.js"
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = form.querySelector("[type=submit]");

  button.disabled = true;
  try {
    const response = await fetch(form.action, { method: "POST", body: new FormData(form) });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    showSuccess();
  } catch {
    showError("Sending failed. Your entries are still here, please try again.");
  } finally {
    button.disabled = false;
  }
});
```

Three details make the difference. The button is disabled while sending, so that a double click does not create two orders. `finally` enables it again in any case. And if there is an error, the entries remain.

## Common mistakes {#mistakes}

:::mistake[Calculating with texts]
`data.get("guests") + 1` gives `"31"`. Convert with `Number(...)` first.
:::

:::mistake[Listening for click on the button]
Then a click works, but pressing Enter reloads the page. Listen for `submit` on the form.
:::

:::mistake[Emptying the form after an error]
Nobody types everything in again. Empty it only after success, with `form.reset()`.
:::

:::mistake[Forgetting about checkboxes]
A checkbox that is not selected sends nothing at all. `get` then returns `null` and not `false`. Ask with `has`.
:::

## Practice {#practice}

::exercise{slug="browser-forms-read-values"}

::exercise{slug="browser-forms-predict-types"}

::exercise{slug="browser-forms-fix-total"}

::exercise{slug="browser-forms-complete-handler"}

::exercise{slug="browser-forms-good-behaviour"}

::exercise{slug="browser-forms-validate"}

## Check your knowledge {#check}

::knowledge-check
