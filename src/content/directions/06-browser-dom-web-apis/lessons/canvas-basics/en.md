---
title: Canvas Basics
summary: With canvas you draw directly with pixels, for charts, games and image editing. This lesson shows the coordinate system, shapes, paths and text, how an animation works, and when SVG is the better choice.
objectives:
  - Draw rectangles, paths and text on a canvas
  - Convert data into coordinates
  - Build an animation from clearing, updating and drawing
  - Choose between canvas, SVG and HTML
---

## When HTML is not enough {#why}

A game with a thousand moving stars, a chart with a hundred thousand points, a filter for photos: if each of these were a DOM element, the browser would give up. A `<canvas>` is a single element, an empty sheet on which your program paints. The price for this freedom is that the browser knows nothing about your drawing. It is only colour on paper.

:::beginner
Imagine a sheet of squared paper and a pen.

```html
<canvas id="picture" width="300" height="150"></canvas>
```

```js
const canvas = document.querySelector("#picture");
const ctx = canvas.getContext("2d"); // the pen box

ctx.fillStyle = "teal"; // choose a colour
ctx.fillRect(20, 30, 100, 50); // paint a rectangle
```

The four numbers mean: 20 to the right, 30 **down**, 100 wide and 50 high.

This is the most important surprise: the zero point is at the **top left**, and `y` grows **downwards**, not upwards as in mathematics.

What has been painted stays. If you change `fillStyle` afterwards, the rectangle keeps its colour. And if something should move, you have to wipe the sheet and paint everything again.
:::

:::deep

## Sharp on every screen {#device-pixels}

A canvas has two sizes. The attributes `width` and `height` determine the number of its pixels, and the CSS determines how large it appears. On phones, one CSS pixel consists of two or three real ones. If you do not take this into account, everything looks blurred:

```js
function setupCanvas(canvas, width, height) {
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  return ctx;
}
```

Setting `canvas.width` also clears the whole canvas and resets all the settings.

## Saving the state {#state}

The context remembers colours, line widths and transformations. `save()` puts the current state on a stack, and `restore()` brings it back. This belongs around everything that moves or rotates the coordinate system, otherwise the changes add up.

## Faster drawing {#performance}

Change colours rarely, collect many shapes in one path, and draw unchanging backgrounds on a second canvas below. With `OffscreenCanvas` a worker can do the drawing without blocking the page.

## Access to pixels {#pixels}

`getImageData` returns an array with four numbers per pixel: red, green, blue and opacity. If an image comes from another server without permission via CORS, the canvas is considered "tainted", and reading throws a `SecurityError`.
:::

## Shapes, paths and text {#drawing}

| Task                  | Commands                                                         |
| --------------------- | ---------------------------------------------------------------- |
| Filled rectangle      | `fillRect(x, y, width, height)`                                  |
| Outlined rectangle    | `strokeRect(x, y, width, height)`                                |
| Erasing               | `clearRect(x, y, width, height)`                                 |
| Line                  | `beginPath()`, `moveTo(x, y)`, `lineTo(x, y)`, `stroke()`        |
| Circle                | `beginPath()`, `arc(x, y, radius, 0, Math.PI * 2)`, `fill()`     |
| Text                  | `font = "16px sans-serif"`, `fillText("Tea", x, y)`              |
| Picture               | `drawImage(image, x, y)`, only after it has been loaded          |

Lines and circles are **paths**. You first describe the shape and then say whether it should be filled or outlined. Every new shape begins with `beginPath()`.

```js title="smiley.js"
ctx.beginPath();
ctx.arc(75, 75, 50, 0, Math.PI * 2);
ctx.fillStyle = "gold";
ctx.fill();

ctx.beginPath();
ctx.arc(75, 75, 30, 0, Math.PI); // half a circle: the mouth
ctx.stroke();
```

## From data to coordinates {#scaling}

For a chart, values must be converted into pixels. Two things matter: the largest value should use the full height, and `y` points downwards.

```js title="scale.js" runnable
function toY(value, max, height) {
  return height - (value / max) * height;
}

console.log(toY(0, 50, 200)); // 200
console.log(toY(50, 50, 200)); // 0
console.log(toY(25, 50, 200)); // 100
```

The value 0 is at the bottom, so at `y = 200`, and the largest one is at the top, at `y = 0`.

## Movement {#animation}

Every animation repeats the same three steps: **clear**, **update**, **draw**.

```js title="ball.js"
const ball = { x: 50, y: 50, speedX: 120, speedY: 90, radius: 10 };
let last = performance.now();

function frame(now) {
  const seconds = (now - last) / 1000;
  last = now;

  ctx.clearRect(0, 0, width, height);

  ball.x += ball.speedX * seconds;
  ball.y += ball.speedY * seconds;
  if (ball.x < ball.radius || ball.x > width - ball.radius) ball.speedX *= -1;
  if (ball.y < ball.radius || ball.y > height - ball.radius) ball.speedY *= -1;

  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

The speed is given in pixels per **second**. So the ball moves equally fast on every screen.

## Canvas, SVG or HTML? {#choice}

|                       | Canvas                          | SVG                                | HTML and CSS            |
| --------------------- | ------------------------------- | ---------------------------------- | ----------------------- |
| Consists of           | Pixels                          | Elements in the DOM                | Elements in the DOM     |
| Clicks on a shape     | You have to calculate yourself  | Ordinary events                    | Ordinary events         |
| When enlarged         | Becomes blurred                 | Stays sharp                        | Stays sharp             |
| Many thousand objects | Fast                            | Slow                               | Slow                    |
| Screen readers        | Invisible                       | Possible                           | Good                    |
| Suitable for          | Games, large data, photos       | Symbols, diagrams, maps            | Text and interfaces     |

A canvas says nothing to a screen reader. Give it a description with `role="img"` and `aria-label`, and provide important data as a table as well.

## Common mistakes {#mistakes}

:::mistake[Setting the size only with CSS]
Without the attributes a canvas has 300 × 150 pixels, and CSS stretches them. Everything becomes blurred and distorted.
:::

:::mistake[Forgetting beginPath]
Then each `stroke()` draws all the previous lines again. Everything gets slower and slower, and colours mix.
:::

:::mistake[Not clearing]
Without `clearRect` a moving ball leaves a trail behind it.
:::

:::mistake[Drawing a picture before it has been loaded]
`drawImage` then draws nothing, without an error message. Wait for the `load` event or for `await image.decode()`.
:::

## Practice {#practice}

::exercise{slug="canvas-bar-chart"}

::exercise{slug="canvas-predict-points"}

::exercise{slug="canvas-fix-grid"}

::exercise{slug="canvas-complete-circle"}

::exercise{slug="canvas-or-svg"}

::exercise{slug="canvas-bounce"}

## Check your knowledge {#check}

::knowledge-check
