---
title: Observers and the History API
summary: Some things do not announce themselves with a click, such as an element scrolling into view or a box changing its size. Observers report exactly that. With the History API a page changes its address without reloading. This lesson shows both.
objectives:
  - Detect visible elements with IntersectionObserver
  - React to sizes and changes with ResizeObserver and MutationObserver
  - Change the address with pushState and react to the back button
  - Explain how navigation works in single-page applications
---

## Why not simply listen for scroll? {#why}

Pictures should load only when they are about to become visible. The obvious way is to listen for `scroll` and calculate the position of each picture. But `scroll` fires dozens of times per second, and each time the layout has to be read. The page stutters. Observers turn it round: you say once what interests you, and the browser, which knows all the positions anyway, reports only when something really changes.

:::beginner
Imagine waiting for a parcel. You could look out of the window every second. Or you could ask the porter: "Please call me when it arrives."

An **observer** is that porter:

```js
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      console.log("now visible:", entry.target);
    }
  }
});

observer.observe(document.querySelector("#photo"));
```

There are three steps: **create** the observer with a function, **name** what it should watch with `observe`, and in the function **react** to the report.

The function receives a list, because several elements may become visible at the same time.
:::

:::deep

## When the callbacks run {#timing}

`MutationObserver` reports as a microtask, directly after the current code. `ResizeObserver` runs between layout and paint, so changes still appear in the same picture. `IntersectionObserver` calculates once per frame and delivers its report in a task. It also always reports **once at the beginning**, even if the element is not visible. Do not forget to check `isIntersecting`.

## Fine adjustments {#options}

`rootMargin: "200px"` enlarges the observed area, so that pictures start loading before they become visible. `threshold: [0, 0.5, 1]` reports at 0, 50 and 100 % visibility. `root` sets a scrolling container instead of the window.

## Endless loops {#loops}

If you change the size of an observed element in a `ResizeObserver`, this triggers a new report. The browser breaks off such chains and reports "ResizeObserver loop completed with undelivered notifications". Similarly, a `MutationObserver` that changes what it observes calls itself again and again.

## The Navigation API {#navigation-api}

The newer Navigation API combines what used to be spread over several events. A single listener for `navigate` covers links, forms and the back button, and `event.intercept({ handler })` takes over the navigation. Check the support of your target browsers.
:::

## Four observers at a glance {#overview}

| Observer               | Reports                                            | Typical use                                   |
| ---------------------- | -------------------------------------------------- | --------------------------------------------- |
| `IntersectionObserver` | An element enters or leaves the visible area       | Loading later, endless lists, statistics      |
| `ResizeObserver`       | An element changes its size                        | Charts, components that adapt to their space  |
| `MutationObserver`     | Something changes in the DOM                       | Reacting to foreign code and extensions       |
| `PerformanceObserver`  | New measurements are available                     | Measuring loading times of real visitors      |

All of them have `observe` and `disconnect`. Always end the observation when it is no longer needed.

## Example: an endless list {#infinite-list}

At the end of the list there is an invisible element. As soon as it comes into view, the next part is loaded:

```js title="infinite.js"
const sentinel = document.querySelector("#end-of-list");
let loading = false;

const observer = new IntersectionObserver(
  async ([entry]) => {
    if (!entry.isIntersecting || loading) return;
    loading = true;
    const hasMore = await loadNextPage();
    loading = false;
    if (!hasMore) observer.disconnect();
  },
  { rootMargin: "300px" },
);

observer.observe(sentinel);
```

For pictures alone you do not need any JavaScript at all: `<img loading="lazy" src="..." alt="..." width="600" height="400" />`. With the width and height the browser reserves the space, so that nothing jumps.

## Changing the address without reloading {#push-state}

Classic pages load a new document with each link. A **single-page application** replaces only the content and adapts the address itself:

```js title="navigate.js"
function navigate(path) {
  history.pushState({ path }, "", path); // new address, new entry in the history
  render(path); // you have to change the content yourself
}

window.addEventListener("popstate", () => {
  render(location.pathname); // back or forward was pressed
});
```

| Call                              | Effect                                                    |
| --------------------------------- | --------------------------------------------------------- |
| `history.pushState(state, "", url)` | New entry, so "back" leads to the old address           |
| `history.replaceState(state, "", url)` | Replaces the current entry, "back" skips it          |
| `history.back()`                  | Like the back button                                      |

Note that `pushState` does **not** trigger `popstate`. Only moving through the history does. That is why `render` is needed in two places.

## From the address to the content {#routing}

A **router** compares the path with patterns. At its core it is simple:

```js title="router.js" runnable
function route(path) {
  const parts = path.split("/").filter(Boolean);

  if (parts.length === 0) return "home";
  if (parts[0] === "teas" && parts.length === 1) return "list of teas";
  if (parts[0] === "teas" && parts.length === 2) return `tea ${parts[1]}`;
  return "not found";
}

console.log(route("/")); // home
console.log(route("/teas/sencha")); // tea sencha
console.log(route("/shop/x")); // not found
```

If somebody opens `/teas/sencha` directly or reloads, the **server** is asked for this address. It has to know the path or deliver the starting page for it. Otherwise a 404 appears. Frameworks such as Next.js take care of all this.

## State belongs in the address {#url-state}

Filters, sorting and page numbers are best kept in the address: `?sort=price&page=2`. Then reloading works, and a link shows others exactly the same thing.

```js title="filters.js" runnable
const url = new URL("https://shop.example/teas?sort=price");

url.searchParams.set("page", "2");
url.searchParams.delete("sort");

console.log(url.pathname + url.search); // /teas?page=2
```

Use `replaceState` for small changes such as each letter of a search. Otherwise people have to press "back" twenty times.

## Common mistakes {#mistakes}

:::mistake[Forgetting to check isIntersecting]
The first report comes immediately, for invisible elements as well. Without the check everything loads at once.
:::

:::mistake[Never stopping the observation]
An observer keeps elements in memory and continues to report. Call `unobserve(element)` or `disconnect()`.
:::

:::mistake[Expecting pushState to change the page]
It changes only the address. You have to update the content yourself.
:::

:::mistake[Building links with click instead of href]
Without `href`, opening in a new tab, copying and the keyboard no longer work. Use a real link and intercept only the ordinary click.
:::

## Practice {#practice}

::exercise{slug="observers-load-images"}

::exercise{slug="observers-predict-history"}

::exercise{slug="observers-fix-back-button"}

::exercise{slug="observers-complete-observer"}

::exercise{slug="observers-which-one"}

::exercise{slug="observers-match-route"}

## Check your knowledge {#check}

::knowledge-check
