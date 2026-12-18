---
title: The Rendering Pipeline
summary: Between a change in JavaScript and a new picture on the screen lie several steps, and some are far more expensive than others. This lesson follows the path of a frame and shows how to keep animations smooth.
objectives:
  - Name the steps from HTML and CSS to pixels
  - Tell apart changes that trigger layout, paint or only compositing
  - Avoid forced layouts in loops
  - Schedule visual changes with requestAnimationFrame
---

## Why some pages stutter {#why}

Most screens show 60 pictures per second. For each one the browser has about 16 milliseconds, and it needs part of that for itself. If it does not finish in time, the picture stays the same, and an animation jerks. Often the cause is not too much calculation but a harmless line such as `element.offsetHeight` in the wrong place.

:::beginner
Imagine a theatre that has to present a new scene 60 times a second. Before each scene, the same work is done in the same order:

1. **Style**: Who wears which costume? The browser determines which CSS rules apply to each element.
2. **Layout**: Who stands where, and how much space do they need? It calculates sizes and positions.
3. **Paint**: Costumes and scenery are painted.
4. **Composite**: The finished layers are pushed on top of one another, and the curtain rises.

If somebody only changes the colour of a hat, nobody has to move. If somebody becomes twice as wide, everyone else has to shift. That is why changing a **width** is expensive, changing a **colour** cheaper, and moving a finished layer with **transform** cheapest of all.
:::

:::deep

## From the file to the first picture {#first-render}

The HTML parser builds the DOM and a second one builds the CSSOM from the styles. Together they become the **render tree**, which contains only what is visible. An element with `display: none` is missing from it, whereas one with `visibility: hidden` is included and takes up space.

Stylesheets block rendering, because otherwise the page would first appear unstyled. Scripts without `defer` or `async` stop the parser. With `defer` a script runs after parsing and in the given order, with `async` as soon as it has been loaded.

## Layers {#layers}

Some elements receive a layer of their own, for example with `will-change: transform`, with 3D transforms or for a `<video>`. Such layers can be moved by the graphics card without painting anything again, and even while the main thread is busy. Each layer needs memory, though. `will-change` on hundreds of elements makes a page slower.

## Limiting the effects {#containment}

`contain: content` promises that the inside of an element does not affect anything outside. The browser then recalculates only this part. `content-visibility: auto` goes further and skips layout and paint for anything outside the visible area. Together with `contain-intrinsic-size`, so that the scroll bar does not jump, this makes very long pages much faster.
:::

## Which change costs how much? {#costs}

| Change                                          | Style | Layout | Paint | Composite |
| ----------------------------------------------- | ----- | ------ | ----- | --------- |
| `width`, `height`, `top`, `margin`, `font-size` | yes   | yes    | yes   | yes       |
| `color`, `background`, `box-shadow`             | yes   | no     | yes   | yes       |
| `transform`, `opacity`                          | yes   | no     | no    | yes       |

For animations this gives a simple rule: move with `transform` instead of `left` and `top`, and fade with `opacity`.

```css title="menu.css"
.menu {
  transform: translateX(-100%);
  transition: transform 200ms;
}

.menu.open {
  transform: none;
}
```

## The browser waits for you {#batching}

If you change an element three times in a row, the browser does not draw three times. It remembers that something has changed, and calculates everything once, before the next picture.

This advantage is lost when you ask a question it can only answer after calculating:

```js title="forced.js"
box.style.width = "200px";
console.log(box.offsetHeight); // the browser must calculate the layout immediately
```

Properties and methods that do this are, for example, `offsetWidth`, `offsetHeight`, `clientHeight`, `scrollTop`, `getBoundingClientRect()` and `getComputedStyle()`. Reading them once is harmless. In a loop, alternating with changes, it becomes a disaster called **layout thrashing**:

```js title="thrashing.js"
// Bad: reads and writes alternate, one layout per element
for (const card of cards) {
  card.style.height = `${card.offsetWidth / 2}px`;
}

// Good: first read everything, then write everything
const widths = cards.map((card) => card.offsetWidth);
cards.forEach((card, i) => {
  card.style.height = `${widths[i] / 2}px`;
});
```

You can count the difference, here with a small model of a browser:

```js title="model.js" runnable
function createPage() {
  let dirty = false;
  let layouts = 0;
  return {
    write: () => (dirty = true),
    read() {
      if (dirty) layouts++; // the layout must be calculated again
      dirty = false;
    },
    count: () => layouts,
  };
}

const mixed = createPage();
for (let i = 0; i < 100; i++) {
  mixed.read();
  mixed.write();
}
console.log("mixed:", mixed.count()); // mixed: 99

const sorted = createPage();
for (let i = 0; i < 100; i++) sorted.read();
for (let i = 0; i < 100; i++) sorted.write();
console.log("sorted:", sorted.count()); // sorted: 0
```

## In time with the screen {#request-animation-frame}

`requestAnimationFrame` calls your function directly before the next picture. That is the right moment for visual changes:

```js title="animate.js"
function animate(element, distance, duration) {
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    element.style.transform = `translateX(${progress * distance}px)`;
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
```

Calculate the position from the **elapsed time** and not from the number of calls. Then the animation takes the same time on a screen with 120 pictures per second. For simple transitions, however, CSS is the better choice, because it runs without your code.

## Finding the cause {#measuring}

Record a few seconds in the **Performance** panel of the developer tools. Long purple blocks are style and layout, and green ones are paint. If a warning about "Forced reflow" appears, the tool names the line that triggered it. "Paint flashing" in the rendering settings shows what is being repainted.

## Common mistakes {#mistakes}

:::mistake[Animating with top and left]
Each step then needs a layout for a part of the page. `transform: translate(...)` looks the same and is done by the graphics card.
:::

:::mistake[Reading sizes in a loop with changes]
Separate the two: first read everything, then write everything.
:::

:::mistake[Using setInterval for animations]
It is not synchronised with the screen and continues in hidden tabs. `requestAnimationFrame` pauses there.
:::

:::mistake[Optimising by feeling]
Measure first. Often the problem is a single long calculation and not the drawing.
:::

## Practice {#practice}

::exercise{slug="rendering-batch-updates"}

::exercise{slug="rendering-predict-layouts"}

::exercise{slug="rendering-fix-animation"}

::exercise{slug="rendering-complete-loop"}

::exercise{slug="rendering-cheap-changes"}

::exercise{slug="rendering-frame-scheduler"}

## Check your knowledge {#check}

::knowledge-check
