---
title: CSS Basics
summary: CSS determines how a page looks. This lesson shows how rules are written, which elements they apply to, what happens when two rules contradict each other, and how the size of an element is calculated.
objectives:
  - Write rules with selector, property and value
  - Select elements by type, class and position
  - Explain which of several rules wins
  - Calculate the size of an element with the box model
---

## Why CSS seems unpredictable {#why}

You change a colour and nothing happens. You set a width, and the element is wider than you wanted. Many people then try things out until it fits by chance. Yet CSS follows a few fixed rules. Two of them explain most surprises: the **cascade** decides which rule wins, and the **box model** decides how large something becomes.

:::beginner
A CSS rule is an instruction: "All paragraphs, please in dark grey." It consists of who is meant and what should happen.

```css
p {
  color: darkslategray;
  font-size: 18px;
}
```

- `p` is the **selector**. It says which elements are meant.
- `color` is a **property**, and `darkslategray` is its **value**.
- Each line ends with a semicolon.

The rules are in a file of their own, for example `styles.css`. The page connects it in its `<head>`:

```html
<link rel="stylesheet" href="styles.css" />
```

If not all paragraphs are meant but only certain ones, give them a name in the HTML, a **class**, and write a dot in front of it in the CSS:

```html
<p class="note">Closed today</p>
```

```css
.note {
  color: crimson;
}
```
:::

:::deep

## How the winner is found {#cascade-order}

If several declarations apply to the same property of an element, the browser compares them in this order and stops at the first difference:

1. **Origin and `!important`.** Your styles beat the presets of the browser. `!important` beats ordinary declarations.
2. **Cascade layers.** With `@layer reset, components, utilities;` the layer named later wins, regardless of specificity. Styles outside any layer beat all layers.
3. **Specificity.** See the table further down.
4. **Order.** If everything is equal, the last one wins.

A `style` attribute in the HTML beats all selectors. `:where(...)` has a specificity of zero, whereas `:is(...)` takes on that of its strongest argument.

## Inheritance {#inheritance}

Some properties pass from parent to child, above all those concerning text: `color`, `font-family`, `line-height`. Others, such as `margin`, `border` and `width`, do not, because it would make no sense. An inherited value has no specificity at all. Even the weakest rule that meets the element directly beats it. That is why a link does not take on the colour of its paragraph: the browser presets set one for `a`.

## Margins that merge {#margin-collapse}

Vertical margins of neighbouring blocks do not add up. The larger one counts. Between an element with `margin-bottom: 30px` and one with `margin-top: 20px` there are 30 pixels, not 50. In flex and grid containers this does not happen, and `gap` is usually the clearer solution there.
:::

## Selecting elements {#selectors}

| Selector         | Selects                                           |
| ---------------- | ------------------------------------------------- |
| `p`              | All `<p>` elements                                |
| `.note`          | All elements with `class="note"`                  |
| `#menu`          | The element with `id="menu"`                      |
| `nav a`          | Links anywhere inside a `nav`                     |
| `ul > li`        | Only direct children                              |
| `h2, h3`         | Both kinds                                        |
| `a:hover`        | Links under the mouse pointer                     |
| `button:focus-visible` | The button selected with the keyboard       |
| `li:first-child` | The first entry                                   |
| `input[required]` | Fields with this attribute                       |

For most things, classes are the best choice. They can be reused, and they stay independent of the structure of the page.

## Who wins? {#specificity}

If two rules contradict each other, the more specific one wins. Count three numbers for each selector:

| Selector            | IDs | Classes, attributes, `:hover` | Elements |
| ------------------- | --- | ----------------------------- | -------- |
| `p`                 | 0   | 0                             | 1        |
| `nav a`             | 0   | 0                             | 2        |
| `.note`             | 0   | 1                             | 0        |
| `p.note:hover`      | 0   | 2                             | 1        |
| `#menu a`           | 1   | 0                             | 1        |

Compare from left to right. One class beats any number of elements, and one ID beats any number of classes. A program can do that too:

```js title="specificity.js" runnable
function isStronger(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return true; // equally strong: the later rule a wins
}

console.log(isStronger([0, 1, 0], [0, 0, 5])); // true
console.log(isStronger([0, 9, 0], [1, 0, 0])); // false
```

If you keep your selectors short, you hardly ever have to calculate.

## The box model {#box-model}

Every element is a box made of four layers, from the inside out: **content**, **padding**, **border** and **margin**.

```css
.card {
  width: 300px;
  padding: 20px;
  border: 2px solid silver;
  margin: 16px;
}
```

How wide is the visible card? By default `width` refers only to the content. Padding and border are added on both sides: 300 + 2 × 20 + 2 × 2 = **344 pixels**. That is rarely what anyone wants. Therefore almost every project begins like this:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

Now `width` means the card with padding and border, so exactly 300 pixels. The margin is always outside and does not count.

With several values the order is clockwise: `margin: 10px 20px 30px 40px` means top, right, bottom, left. With two values, the first is for top and bottom, and the second for the sides.

## Units and colours {#units}

| Unit       | Relates to                                       | Suitable for                   |
| ---------- | ------------------------------------------------ | ------------------------------ |
| `px`       | A fixed size                                     | Borders, fine lines            |
| `rem`      | The font size of the page, usually 16 px         | Font sizes, distances          |
| `em`       | The font size of the element itself              | Distances that grow with text  |
| `%`        | The parent element                               | Widths                         |
| `vw`, `vh` | The width and height of the window               | Large areas                    |

With `rem` your page respects the font size that somebody has set in their browser. With `px` for text, it does not.

Values that occur repeatedly belong in variables:

```css title="styles.css"
:root {
  --accent: #0f766e;
  --space: 1rem;
}

.button {
  padding: var(--space);
  background: var(--accent);
}
```

## Common mistakes {#mistakes}

:::mistake[Solving every conflict with !important]
The next conflict then needs an even stronger `!important`. Look in the developer tools to see which rule wins, and simplify the selectors.
:::

:::mistake[Writing the dot in the HTML]
In HTML it is `class="note"`, in CSS `.note`. The dot belongs only to the selector.
:::

:::mistake[Forgetting the unit]
`width: 300` is invalid and is ignored without a message. Only zero may stand without a unit.
:::

:::mistake[Removing the focus outline]
`outline: none` makes the page unusable with the keyboard, because nobody can see where they are. If you do not like the outline, design another with `:focus-visible`.
:::

## Practice {#practice}

::exercise{slug="css-write-rule"}

::exercise{slug="css-predict-size"}

::exercise{slug="css-fix-values"}

::exercise{slug="css-complete-selectors"}

::exercise{slug="css-which-wins"}

::exercise{slug="css-box-width"}

## Check your knowledge {#check}

::knowledge-check
