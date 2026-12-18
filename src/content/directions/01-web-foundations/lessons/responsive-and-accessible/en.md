---
title: Responsive and Accessible Pages
summary: Your page is opened on small phones and large screens, with a finger, a mouse, a keyboard or a screen reader. This lesson shows how one page can work for all of them, with flexible layouts, media queries, sufficient contrast and correct names.
objectives:
  - Build a page that works from 360 pixels upwards
  - Use media queries for larger screens
  - Make a page usable with the keyboard alone
  - Check contrast and names for screen readers
---

## Why one page has to fit everyone {#why}

You build your page on a large screen, with a mouse and good eyes. Most visitors come with a phone in one hand, some in bright sunlight, some with the font enlarged, some without seeing the page at all. These are not special cases that come later. Roughly one person in six lives with a disability, and everybody has situations in which they can only use one hand. In many countries accessibility is also required by law.

:::beginner
**Responsive** means that the page adapts to the space. Think of water: in a narrow glass it stands high, in a wide bowl it lies flat, but it is always the same water.

**Accessible** means that everyone can use the page. Think of the entrance to a building. A ramp helps people in wheelchairs, but also those with a pram or a suitcase.

For both, the beginning is the same: one line in the `<head>`.

```html
<meta name="viewport" content="width=device-width, initial-scale=1" />
```

Without it, a phone pretends to be a wide screen and shows everything tiny. With it, the page is given its real width.

You can try it out immediately. Open any page on a computer and make the window very narrow. Does something stick out at the side? Then press the Tab key several times. Can you always see where you are?
:::

:::deep

## Media queries and container queries {#container-queries}

A media query asks about the window. A card, however, does not care how wide the window is. What matters to it is how much space it has itself, in a wide main area or in a narrow sidebar. For this there are **container queries**:

```css
.card-area {
  container-type: inline-size;
}

@container (min-width: 400px) {
  .card {
    display: flex;
  }
}
```

## Sizes that flow {#fluid}

`clamp(smallest, preferred, largest)` gives a value that grows with the window but stays within limits: `font-size: clamp(1.5rem, 1rem + 2vw, 2.5rem)`. Mix in a `rem` part. A size made only of `vw` does not react when somebody enlarges the page, and that violates the guidelines.

## How a name is created {#accessible-name}

For each element, browsers calculate a **role**, a **name** and a **state**, and pass them on to screen readers. The name of a button comes, in this order, from `aria-labelledby`, `aria-label` and then its content. The first rule of ARIA is: do not use ARIA if an HTML element can do the same. `<div role="button">` is only announced as a button. It receives neither the focus nor the reaction to Enter and the space bar.

## Respecting settings {#preferences}

Operating systems pass on people's wishes. `prefers-reduced-motion: reduce` means that large movements cause discomfort. `prefers-color-scheme: dark` asks for a dark design.

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation: none !important;
    transition: none !important;
  }
}
```
:::

## Small first {#mobile-first}

Write the styles for the narrow screen first, without any condition. Then add what needs more space:

```css title="page.css"
.page {
  display: grid;
  gap: 1rem;
  padding: 1rem;
}

@media (min-width: 48rem) {
  .page {
    grid-template-columns: 1fr 16rem;
  }
}
```

`@media (min-width: 48rem)` means "only if the window is at least 48 rem wide", which is usually 768 pixels. This order is called **mobile first**. It is simpler, because the narrow layout is usually the simplest one: everything below one another.

Do not choose the limits according to particular devices. Make the window slowly wider, and set one where the page begins to look bad.

## Nothing sticks out {#no-overflow}

| Cause of sideways scrolling    | Remedy                                          |
| ------------------------------ | ----------------------------------------------- |
| Fixed widths                   | `max-width` or `width: 100%`                    |
| Large pictures                 | `img { max-width: 100%; height: auto; }`        |
| Long words and addresses       | `overflow-wrap: break-word`                     |
| Tables and blocks of code      | A box of their own with `overflow-x: auto`      |
| Elements in a row              | `flex-wrap: wrap`                               |

Check at a width of 360 pixels. Many common phones are no wider than that.

## Large enough to tap {#touch}

A finger covers more than a mouse pointer. Aim for about 44 × 44 pixels for buttons, with some distance between them. Text in input fields should be at least 16 pixels, because otherwise iPhones zoom in when you tap on them. And do not hide anything that can only be reached with `:hover`. On a phone there is no hovering.

## Usable without a mouse {#keyboard}

Put the mouse aside and use Tab, Shift+Tab, Enter and the space bar. Three things must be true:

- Everything that can be clicked can be **reached**. With `<button>`, `<a href>` and `<input>` this is automatically the case.
- You can always **see** where the focus is. So do not remove the outline.
- The **order** follows the content. It results from the order in the HTML.

## Contrast {#contrast}

Light grey text on white looks elegant and is unreadable in the sun. The **contrast ratio** goes from 1 (identical) to 21 (black on white). The guidelines require at least **4.5** for normal text and **3** for large text and for symbols.

```js title="contrast.js" runnable
// Brightness of a grey value between 0 (black) and 255 (white)
function luminance(grey) {
  const c = grey / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

console.log(contrast(0, 255).toFixed(1)); // 21.0
console.log(contrast(170, 255).toFixed(1)); // 2.3
```

The second line is `#aaa` on white. It is not enough. The developer tools show the ratio when you select a colour.

Colour must also never be the only sign. "The red fields are wrong" does not help somebody who cannot tell red from green. Add a text or a symbol.

## Names for everything {#names}

A button that contains only a symbol is read out as "button". Give it a name:

```html
<button type="button" aria-label="Close">
  <svg aria-hidden="true" viewBox="0 0 24 24"><!-- cross --></svg>
</button>

<img src="sencha.jpg" alt="A green tea in a clay cup" />
```

`aria-hidden="true"` hides the drawing from the screen reader, so that nothing is read out twice.

## Common mistakes {#mistakes}

:::mistake[Forbidding zoom]
`maximum-scale=1` or `user-scalable=no` in the viewport line takes the most important aid away from people with poor eyesight. Leave both out.
:::

:::mistake[Removing the focus outline]
`outline: none` without a replacement makes the page unusable with the keyboard. Design `:focus-visible` instead.
:::

:::mistake[Hiding content on the phone]
Whoever visits on a phone needs the same information. Rearrange it, but do not leave it out.
:::

:::mistake[Checking only with a tool]
Automatic checks find fewer than half of the problems. An `alt="image123"` passes them. Use the keyboard, enlarge the page to 200 %, and try a screen reader.
:::

## Practice {#practice}

::exercise{slug="responsive-media-query"}

::exercise{slug="responsive-predict-columns"}

::exercise{slug="responsive-fix-icon-button"}

::exercise{slug="responsive-complete-viewport"}

::exercise{slug="responsive-good-decisions"}

::exercise{slug="responsive-contrast-check"}

## Check your knowledge {#check}

::knowledge-check
