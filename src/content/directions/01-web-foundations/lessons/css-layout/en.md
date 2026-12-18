---
title: CSS Layout
summary: Without any help, the elements of a page simply stand below one another. Flexbox arranges them in a line, and grid in rows and columns. This lesson shows how both work, when to use which, and how elements leave the normal order with position.
objectives:
  - Explain how elements are arranged without any layout rules
  - Arrange elements in a row or column with flexbox
  - Build a grid with rows and columns
  - Choose between flexbox, grid and position
---

## Why layout is a topic of its own {#why}

For years people misused tables and `float` to place two boxes next to each other, and centring something vertically was a running joke. Today two tools solve almost every task in a few lines. But you have to know which one thinks in lines and which one thinks in areas.

:::beginner
Imagine you are arranging books.

Without any instruction you put one on top of another. That is the **normal flow** of a page: each paragraph and each box starts below the previous one.

**Flexbox** is a shelf. You put the books next to each other in one row and decide how the remaining space is distributed.

**Grid** is a cupboard with compartments. You first determine rows and columns and then put things in.

In both cases you give the instruction to the **container**, not to the individual books:

```html
<div class="shelf">
  <div>A</div>
  <div>B</div>
  <div>C</div>
</div>
```

```css
.shelf {
  display: flex;
  gap: 16px;
}
```

Now A, B and C stand next to each other with 16 pixels between them.
:::

:::deep

## How flexbox distributes space {#flex-algorithm}

Each element first receives its basic size, from `flex-basis` or `width` or its content. Then the browser compares the sum with the container:

- **Space is left:** It is distributed in proportion to `flex-grow`. With values 1 and 2, the second gets twice as much of the remaining space, not twice the width.
- **Space is missing:** The elements shrink according to `flex-shrink`, weighted by their basic size.

`flex: 1` stands for `flex: 1 1 0`. Because the basic size is zero, the whole space is distributed, and all elements become equally wide. With `flex: auto` the content counts first.

## The stubborn minimum size {#min-width}

Flex and grid elements have `min-width: auto` by default. They do not become narrower than their longest word or their widest content. A long address or a block of code therefore pushes the whole page out to the side. The cure is `min-width: 0` on the element, and in a grid `minmax(0, 1fr)` instead of `1fr`. This is one of the most frequent causes of sideways scrolling on phones.

## Stacking {#stacking}

`z-index` acts only on positioned elements and on flex and grid elements. It compares only within the same **stacking context**. Properties such as `opacity` below 1, `transform` or `isolation: isolate` create a new one. An element with `z-index: 9999` inside such a group cannot get above a neighbour of the group that lies higher.
:::

## The normal flow {#normal-flow}

| Kind           | Examples                  | Behaviour                                                     |
| -------------- | ------------------------- | ------------------------------------------------------------- |
| `block`        | `p`, `div`, `h1`, `section` | Starts on a new line and takes up the whole width           |
| `inline`       | `a`, `strong`, `span`     | Flows with the text, `width` and `height` have no effect      |
| `inline-block` | `button`                  | Flows with the text, but has a width and a height             |

Much of a page needs nothing more. Only change the layout where elements should stand next to each other.

## Flexbox: one line {#flexbox}

```css title="toolbar.css"
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
```

Flexbox has a **main axis** and a **cross axis**. With `flex-direction: row` the main axis runs horizontally, with `column` vertically.

| Property          | Effect                                                                       |
| ----------------- | ---------------------------------------------------------------------------- |
| `justify-content` | Distribution along the main axis: `start`, `center`, `end`, `space-between`  |
| `align-items`     | Alignment on the cross axis: `stretch`, `center`, `start`, `end`             |
| `gap`             | Distance between the elements, not at the edge                               |
| `flex-wrap`       | Allows a new line if the space is not enough                                 |
| `flex: 1`         | On an element: take up the remaining space                                   |

Centring something in both directions now takes three lines:

```css
.center {
  display: flex;
  justify-content: center;
  align-items: center;
}
```

## Grid: rows and columns {#grid}

```css title="page.css"
.page {
  display: grid;
  grid-template-columns: 200px 1fr;
  gap: 2rem;
}
```

`fr` means "a share of the space that is left". Here the first column is always 200 pixels wide, and the second receives everything else. For three equal columns you write `repeat(3, 1fr)`.

Grid can even find out by itself how many columns fit:

```css title="cards.css"
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}
```

In words: as many columns as possible, each at least 220 pixels wide, and the rest is shared equally. On a phone that is one column, and on a large screen five, without any further rule. The calculation behind it is simple:

```js title="columns.js" runnable
function columnCount(width, min, gap) {
  return Math.max(1, Math.floor((width + gap) / (min + gap)));
}

console.log(columnCount(328, 220, 16)); // 1
console.log(columnCount(1200, 220, 16)); // 5
```

## Which one when? {#choice}

| Task                                                | Tool                       |
| --------------------------------------------------- | -------------------------- |
| Navigation, toolbar, icon next to text              | Flexbox                    |
| Cards in equal columns, the structure of a page     | Grid                       |
| The content determines the size                     | Flexbox                    |
| The layout determines the size                      | Grid                       |
| A badge on the corner of a picture                  | `position`                 |

They can be nested as you like. A card within a grid may well arrange its own content with flexbox.

## Leaving the order: position {#position}

| Value      | Behaviour                                                                                    |
| ---------- | -------------------------------------------------------------------------------------------- |
| `static`   | The default, normal flow                                                                     |
| `relative` | Stays in its place and becomes the reference point for `absolute` children                   |
| `absolute` | Leaves the flow and is aligned to the nearest positioned ancestor                            |
| `fixed`    | Stays in the same place in the window when scrolling                                         |
| `sticky`   | Flows normally until it reaches an edge and then sticks there                                |

```css title="badge.css"
.product {
  position: relative;
}

.product .badge {
  position: absolute;
  top: 8px;
  right: 8px;
}
```

Without `position: relative` on the product, the badge would end up in the corner of the page.

## Common mistakes {#mistakes}

:::mistake[Giving display: flex to the elements instead of the container]
`display: flex` arranges the **children** of an element. It therefore belongs to the parent.
:::

:::mistake[Confusing the axes]
`justify-content` acts along the main axis. With `flex-direction: column` that is vertical. If nothing moves, the container often has no additional height that could be distributed.
:::

:::mistake[Fixed widths for everything]
`width: 600px` does not fit on a phone. Use `max-width: 600px`, so that the element may become narrower.
:::

:::mistake[Arranging the whole page with absolute]
Elements with `absolute` know nothing about each other. As soon as a text gets longer, everything overlaps. Use it only for small things that lie on top of something.
:::

## Practice {#practice}

::exercise{slug="layout-grid-columns"}

::exercise{slug="layout-predict-shares"}

::exercise{slug="layout-fix-toolbar"}

::exercise{slug="layout-complete-centre"}

::exercise{slug="layout-choose-tool"}

::exercise{slug="layout-share-space"}

## Check your knowledge {#check}

::knowledge-check
