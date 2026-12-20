---
title: Effects with useEffect
summary: Timers, data from the network and the title of the browser tab lie outside React. With useEffect you keep such things in step with your component. This lesson shows when an effect runs, what the dependencies mean, how to clean up, how to load data safely and when you need no effect at all.
objectives:
  - Explain when an effect runs and when it is cleaned up
  - Give complete dependencies and recognise missing ones
  - Load data without old answers overwriting new ones
  - Decide whether a task needs an effect, a handler or only a calculation
---

## When React is not alone {#why}

A component calculates a description from props and state. It should do nothing else while doing so. But some things lie **outside** React: a timer must be started, a connection opened, data fetched. Where do they belong? Not in the calculation, because React repeats it at any time. Every key press in a search field would start another timer.

For this there is `useEffect`. It says: "When the page has been updated, bring the outside world into step with it as well."

:::beginner
Think of a hotel room. While you live there, the heating runs. When you move in, somebody turns it on, and when you move out, somebody turns it off. An effect has the same two parts: **setting up** and **cleaning up**.

```jsx title="clock.jsx" runnable
import { useEffect, useState } from "react";

function Clock() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return <p>Open for {seconds} seconds</p>;
}

function App() {
  const [visible, setVisible] = useState(true);

  return (
    <>
      <button onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
      {visible && <Clock />}
    </>
  );
}
```

An effect consists of three parts:

1. The **function**: it runs after the component has appeared on the page.
2. The **return value**: a function that cleans up. React calls it when the component disappears.
3. The **list at the end**: it says when everything should be repeated. `[]` means never.

Without `clearInterval` the timer would keep running, although nobody sees the clock any more. Every click on `Show` would add another one.
:::

:::deep

## When exactly does an effect run? {#under-the-hood}

An update has three phases. **Render**: React calls your components. **Commit**: React changes the DOM. After that the browser usually paints the page, and only then do the **effects** run. Therefore they do not delay what can be seen.

If you have to measure the DOM and change something before painting, for example the position of a tooltip, use `useLayoutEffect`. It runs after the commit but before painting, and it delays the page. That makes it the exception.

## Every rendering has its own effect {#closures}

The function in the effect is a closure. It sees the props and the state of **the** rendering in which it was created. So an interval with `[]` that reads `count` sees the first `count` for ever. This is called a stale closure. Two remedies: name `count` as a dependency, or use `setCount((c) => c + 1)`, which does not have to read the value at all.

## Twice in development {#strict-mode}

With `<StrictMode>` React sets up every component in development, cleans up, and sets up again. This is not an error but a test. If your effect does something twice that is visible, the cleanup is missing.
:::

## The dependencies {#dependencies}

The list says which values the effect uses. React compares each one with its predecessor using `Object.is`. If one has changed, React first cleans up with the **old** values and then sets up with the new ones:

```jsx title="order.jsx" runnable
import { useEffect, useState } from "react";

function Room({ name }) {
  useEffect(() => {
    console.log("enter", name);
    return () => console.log("leave", name);
  }, [name]);

  return <p>You are in the {name}.</p>;
}

function App() {
  const [name, setName] = useState("kitchen");

  return (
    <>
      <button onClick={() => setName("garden")}>Garden</button>
      <button onClick={() => setName("kitchen")}>Kitchen</button>
      <Room name={name} />
    </>
  );
}
```

| Written                 | The effect runs                         |
| ----------------------- | --------------------------------------- |
| `useEffect(fn, [a, b])` | at first, and when `a` or `b` changes   |
| `useEffect(fn, [])`     | only at first                           |
| `useEffect(fn)`         | after every rendering                   |

You do **not** choose the list freely. It contains every value from the component that the effect reads: props, state and whatever is calculated from them. The ESLint rule `react-hooks/exhaustive-deps` checks this. If the effect runs too often, do not leave anything out but change the effect.

Objects and functions created in the component are **new** with every rendering. As dependencies they cause the effect to run every time. Create them inside the effect instead.

## Loading data {#fetching}

Fetching is the most common effect, and it has a trap. If the user switches quickly from product 1 to product 2, two requests are under way. If the first answer arrives **last**, the page shows the wrong product. The cleanup solves this too:

```jsx title="loading.jsx" runnable
import { useEffect, useState } from "react";

// Product 1 answers more slowly than product 2.
async function loadProduct(id) {
  await new Promise((resolve) => setTimeout(resolve, id === 1 ? 1500 : 300));
  return { id, name: id === 1 ? "Tea" : "Cake" };
}

function Product({ id }) {
  const [product, setProduct] = useState(null);

  useEffect(() => {
    let ignore = false;
    setProduct(null);
    loadProduct(id).then((result) => {
      if (!ignore) setProduct(result);
    });
    return () => {
      ignore = true;
    };
  }, [id]);

  return <p>{product ? `Product ${product.id}: ${product.name}` : "Loading..."}</p>;
}

function App() {
  const [id, setId] = useState(1);

  return (
    <>
      <button onClick={() => setId(1)}>Tea</button>
      <button onClick={() => setId(2)}>Cake</button>
      <Product id={id} />
    </>
  );
}
```

Click quickly on `Tea` and then on `Cake`. Every request has its **own** `ignore`, and the cleanup switches off the old one. With the real `fetch` you can also cancel the request with an `AbortController`.

The function of an effect must not be `async` itself, because it would then return a promise and not a cleanup function. Define an `async` function inside and call it.

In larger applications this is usually done by a library such as TanStack Query or by a framework such as Next.js. They add a cache, retries and more.

## Often you need no effect {#no-effect}

Effects are for the **outside world**. Two very common uses are wrong:

```jsx
// Wrong: a value that can be calculated
useEffect(() => {
  setTotal(price * count);
}, [price, count]);

// Right
const total = price * count;
```

The wrong version first shows the old total and then renders a second time. The second case is something that happens **because somebody did something**: sending an order belongs in the click handler. If it stood in an effect, it would be sent whenever the component appears.

| Question                                    | Place                     |
| ------------------------------------------- | ------------------------- |
| Can it be calculated from props and state?  | Directly while rendering  |
| Does it happen because of a click or input? | In the event handler      |
| Must it run because something is visible?   | In an effect              |

## Common mistakes {#mistakes}

:::mistake[State in an effect without dependencies]
`useEffect(() => { setCount(count + 1); })` sets state after every rendering, which causes the next one. This is an endless loop, and React stops it with "Maximum update depth exceeded".
:::

:::mistake[Forgetting to clean up]
Timers, event listeners and connections live on when the component disappears. Whatever an effect starts, its cleanup must stop.
:::

:::mistake[Leaving out a dependency to keep the effect quiet]
Then the effect works with old values. Such errors are hard to find, because at first everything looks right.
:::

:::mistake[Chains of effects]
If one effect sets state that starts the next effect, nobody can follow it any more. Calculate everything in the event handler in which it begins.
:::

## Practice {#practice}

Some tests wait for timers, so they take a little longer.

::exercise{slug="react-stopwatch"}

::exercise{slug="react-predict-effect"}

::exercise{slug="react-fix-chat-room"}

::exercise{slug="react-complete-effect"}

::exercise{slug="react-need-effect"}

::exercise{slug="react-load-product"}

## Check your knowledge {#check}

::knowledge-check
