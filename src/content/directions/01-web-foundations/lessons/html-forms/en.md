---
title: HTML Forms
summary: Forms are the way in which people send something to a website, from a search to an order. This lesson shows how fields, labels and buttons belong together, what the browser checks by itself, and what is sent in the end.
objectives:
  - Build a form with labelled fields
  - Choose the right type for each field
  - Use the checks that are built into the browser
  - Explain which data a form sends
---

## Why good forms matter {#why}

Registration, search, payment: the most important moments on a website are forms. This is also where people give up. A field without a label, a phone keyboard without digits for a telephone number, an error message that deletes everything. Most of these problems can be solved with HTML alone, without a single line of JavaScript.

:::beginner
A form is like a paper questionnaire. It has questions, spaces for the answers and a place where you hand it in.

```html
<form action="/register" method="post">
  <label for="email">Email</label>
  <input id="email" name="email" type="email" />

  <button type="submit">Register</button>
</form>
```

- **`<form>`** is the sheet. `action` says where it is sent.
- **`<label>`** is the question.
- **`<input>`** is the space for the answer.
- **`<button type="submit">`** hands it in.

Two names are easily confused. `id` connects the field with its label on the page. `name` is the name under which the server receives the answer. A field usually needs both.
:::

:::deep

## Get or post {#methods}

With `method="get"` the entries are appended to the address: `/search?q=tea`. That is right for a search, because the result can be shared as a link. With `method="post"` they are sent in the body of the request. That is right for everything that changes something, and for everything that should not be in the history of the browser, such as passwords. `post` alone does not encrypt anything. Only `https` does that.

## What exactly is sent {#serialisation}

When a form is sent, the browser collects a list of pairs of `name` and `value`. The following are left out:

- fields without a `name`
- fields with `disabled`
- checkboxes and radio buttons that are not selected

A selected checkbox without a `value` sends `on`. Everything is text, even from `type="number"`. If the form contains files, it needs `enctype="multipart/form-data"`.

```js runnable
const entries = new URLSearchParams([
  ["name", "Nino"],
  ["topic", "html"],
  ["topic", "css"],
]);

console.log(entries.toString()); // name=Nino&topic=html&topic=css
console.log(entries.getAll("topic").join(", ")); // html, css
```

The same name may occur several times, for example with a group of checkboxes.

## Checks in the browser are a courtesy {#not-security}

Anyone can open the developer tools and remove `required`, or send a request without any browser. The checks in HTML help honest people to notice typing errors early. The server has to check every value again.
:::

## Every field needs a label {#labels}

```html
<label for="city">City</label>
<input id="city" name="city" autocomplete="address-level2" />
```

`for` and `id` must be identical. A click on the label then puts the cursor in the field, which makes the target larger on a phone, and a screen reader announces the field with its name.

`placeholder` does not replace a label. It disappears with the first letter, and then nobody knows any more what was asked for.

## The right type {#types}

| Type                     | What you gain                                                     |
| ------------------------ | ----------------------------------------------------------------- |
| `text`                   | The ordinary field                                                |
| `email`                  | Checks for `@`, and the phone shows a suitable keyboard           |
| `tel`                    | Digits on the phone, without any check                            |
| `number`                 | Arrows and limits, only for real quantities                       |
| `password`               | Hides the characters                                              |
| `date`                   | A calendar                                                        |
| `checkbox`               | Yes or no, or several out of many                                 |
| `radio`                  | Exactly one of a few. The same `name` connects them               |
| `file`                   | Choosing a file                                                   |

For long texts there is `<textarea>`, and for one out of many options `<select>` with `<option>`.

Postcodes and card numbers are not quantities. Nobody calculates with them, and `number` would remove a zero at the beginning. Use `type="text" inputmode="numeric"`.

## Groups {#groups}

Questions that belong together are put in a `<fieldset>`. Its `<legend>` is the common question:

```html
<fieldset>
  <legend>How should we deliver?</legend>

  <label><input type="radio" name="delivery" value="courier" checked /> Courier</label>
  <label><input type="radio" name="delivery" value="pickup" /> I will collect it</label>
</fieldset>
```

Here the field is inside the label. In this case the connection works without `for` and `id`.

## Let the browser check {#validation}

```html
<input name="nickname" required minlength="3" maxlength="20" />
<input name="guests" type="number" min="1" max="12" step="1" />
<input name="code" pattern="[A-Z]{3}[0-9]{3}" title="Three capital letters and three digits" />
```

| Attribute                | Condition                                  |
| ------------------------ | ------------------------------------------ |
| `required`               | Must not be empty                          |
| `minlength`, `maxlength` | Number of characters                       |
| `min`, `max`, `step`     | Range and step for numbers and dates       |
| `pattern`                | Must match a regular expression            |

If a condition is not met, the browser does not send the form and points to the field.

## Help with filling in {#autocomplete}

With `autocomplete` you tell the browser what a field means. It can then suggest saved values: `name`, `email`, `tel`, `street-address`, `current-password`, `new-password`. On a phone this saves a lot of typing, and password managers depend on it.

## Common mistakes {#mistakes}

:::mistake[Forgetting the name attribute]
The field looks right and can be filled in, but its value never reaches the server. Only fields with a `name` are sent.
:::

:::mistake[A button without a type]
In a form, `<button>` means `type="submit"`. A button for "Show password" would therefore send the form. Write `type="button"`.
:::

:::mistake[Using only a placeholder as a label]
Once something has been entered, the question is gone. Use a real `<label>`, and the placeholder at most for an example.
:::

:::mistake[Trusting the checks in the browser]
They can be bypassed in seconds. The server must check all values itself.
:::

## Practice {#practice}

::exercise{slug="forms-build-field"}

::exercise{slug="forms-predict-sent"}

::exercise{slug="forms-fix-missing-value"}

::exercise{slug="forms-complete-checks"}

::exercise{slug="forms-good-choices"}

::exercise{slug="forms-check-entries"}

## Check your knowledge {#check}

::knowledge-check
