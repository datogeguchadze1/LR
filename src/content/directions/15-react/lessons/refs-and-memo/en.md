---
title: Refs and useMemo
summary: Sometimes a component has to remember something without the page changing, such as the number of a timer, or it needs a real DOM element in order to focus it. That is what refs are for. And useMemo remembers the result of an expensive calculation until its ingredients change.
objectives:
  - Decide between state, a ref and an ordinary variable
  - Reach DOM elements with a ref and focus, scroll or measure them
  - Remember expensive calculations with useMemo
  - Recognise when useMemo is of no use
---

## Remembering without showing {#why}

State has two properties: it survives the next rendering, and every change updates the page. Usually you want both. But some values concern nobody except the component itself: the number of a running timer, the time of the last click, a reference to an input field. If they were in state, every change would cause a superfluous rendering. If they were in a variable, they would be gone after the next one. **Refs** fill the gap.

:::beginner
State is the notice board in the entrance: if something changes there, everybody looks. A ref is the note in your **pocket**: you can read it and change it at any time, but nobody else notices.

```jsx title="focus.jsx" runnable
import { useRef } from "react";

function App() {
  const field = useRef(null);

  return (
    <>
      <input ref={field} aria-label="Your message" />{" "}
      <button onClick={() => field.current.focus()}>Write a message</button>
    </>
  );
}
```

Run the example and click the button: the cursor jumps into the field.

1. `useRef(null)` creates an object with exactly one property: `current`.
2. `ref={field}` tells React to put the **real DOM element** into it.
3. In the handler, `field.current` is the `<input>`, with all the methods that you know from the DOM.
:::

:::deep

## What a ref really is {#under-the-hood}

`useRef(x)` gives the same object `{ current: x }` with every rendering. There is no more to it. React does not watch it, and changing `current` triggers nothing. You could build it yourself with `useState(() => ({ current: x }))[0]`.

React fills `ref={...}` during the **commit**: after the DOM has changed and before the effects run. During the first rendering, `current` is therefore still `null`. When the element disappears, React sets it back to `null`.

## Not while rendering {#render}

Do not read or write `current` while rendering. Rendering must be a pure calculation from props and state, and React may repeat it or throw it away. A value that influences what is shown is state. The only exception is setting up once: `if (ref.current === null) ref.current = new Map()`.

## A function as a ref {#callback}

`ref` also accepts a function. It receives the element as soon as it exists, and since React 19 it may return a cleanup function. This is useful for lists with an unknown number of elements:

```jsx
<li
  ref={(element) => {
    rows.current.set(item.id, element);
    return () => rows.current.delete(item.id);
  }}
/>
```
:::

## State, ref or variable? {#compare}

|                             | `useState` | `useRef` | `let`  |
| --------------------------- | ---------- | -------- | ------ |
| Survives the next rendering | yes        | yes      | no     |
| A change updates the page   | yes        | no       | no     |
| New value readable at once  | no         | yes      | yes    |

The example shows all three side by side. Click on each button a few times, and then on the first one:

```jsx title="compare.jsx" runnable
import { useRef, useState } from "react";

function App() {
  const [state, setState] = useState(0);
  const ref = useRef(0);
  let variable = 0;

  return (
    <>
      <button onClick={() => setState(state + 1)}>State: {state}</button>{" "}
      <button
        onClick={() => {
          ref.current += 1;
          console.log("ref is", ref.current);
        }}
      >
        Ref
      </button>{" "}
      <button
        onClick={() => {
          variable += 1;
          console.log("variable is", variable);
        }}
      >
        Variable
      </button>
    </>
  );
}
```

The ref goes on counting. The variable begins again as soon as the state has changed.

## Remembering a timer {#timer}

A typical use is waiting until somebody has finished typing. Every key press cancels the previous timer, so the number of the timer must survive the renderings in between:

```jsx title="debounce.jsx" runnable
import { useRef, useState } from "react";

function App() {
  const [text, setText] = useState("");
  const timer = useRef(null);

  function change(event) {
    const next = event.target.value;
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => console.log("search for", next), 500);
  }

  return (
    <label>
      Search <input value={text} onChange={change} />
    </label>
  );
}
```

Type quickly: only one search starts, half a second after the last key.

## Working with the DOM {#dom}

With refs you do what cannot be described in JSX: focusing, scrolling, measuring, playing a video, or handing an element over to a library that knows nothing about React. Two rules:

- Do not change with the DOM what React manages. If you remove an element that React created, React stumbles over it at the next update.
- If you want to reach an element that is only being created by a state change, wait for it in an **effect**. In the handler it does not exist yet.

A component of your own can pass a ref on. In React 19 `ref` is a perfectly ordinary prop:

```jsx title="own-input.jsx" runnable
import { useRef } from "react";

function Field({ label, ref }) {
  return (
    <label>
      {label} <input ref={ref} />
    </label>
  );
}

function App() {
  const street = useRef(null);

  return (
    <>
      <Field label="Name" /> <Field label="Street" ref={street} />{" "}
      <button onClick={() => street.current.focus()}>To the street</button>
    </>
  );
}
```

## Remembering calculations with useMemo {#memo}

At each rendering everything in the component is calculated again. That is normally so fast that nobody notices. If it is slow, `useMemo` remembers the result:

```jsx title="memo.jsx" runnable
import { useMemo, useState } from "react";

function countPrimes(max) {
  console.log("calculating up to", max);
  let count = 0;
  for (let n = 2; n <= max; n++) {
    let prime = true;
    for (let d = 2; d * d <= n && prime; d++) prime = n % d !== 0;
    if (prime) count++;
  }
  return count;
}

function App() {
  const [max, setMax] = useState(20000);
  const [dark, setDark] = useState(false);
  const primes = useMemo(() => countPrimes(max), [max]);

  return (
    <div style={{ background: dark ? "#222" : "#fff", color: dark ? "#fff" : "#222", padding: 12 }}>
      <p>
        {primes} prime numbers up to {max}
      </p>
      <button onClick={() => setMax(max + 10000)}>More</button>{" "}
      <button onClick={() => setDark(!dark)}>Change colours</button>
    </div>
  );
}
```

Changing the colours calculates nothing again, because `max` has remained the same. The list at the end follows the same rules as with `useEffect`: it names everything that the function uses.

`useMemo` is an aid to **speed** and nothing else. Your program must also be right without it. It costs memory, a comparison at every rendering and a line that has to be read. It is worth it in two cases: the calculation is noticeably slow, or the result is an object that has to remain the same, for instance as a dependency of an effect. The lesson on performance shows more about this.

## Common mistakes {#mistakes}

:::mistake[Showing a ref on the page]
`<p>{ref.current}</p>` does not update, because React does not notice the change. Whatever can be seen is state.
:::

:::mistake[Forgetting current]
`field.focus()` fails, because `field` is only the container. The element is in `field.current`.
:::

:::mistake[useMemo everywhere]
`useMemo(() => price * count, [price, count])` is slower than the multiplication itself. Measure first, then remember.
:::

:::mistake[Dependencies that are always new]
`useMemo(() => sort(items), [{ order }])` calculates every time, because the object in the list is new every time. Name the simple value: `[items, order]`.
:::

## Practice {#practice}

::exercise{slug="react-focus-search"}

::exercise{slug="react-predict-ref"}

::exercise{slug="react-fix-autosave"}

::exercise{slug="react-complete-ref"}

::exercise{slug="react-ref-or-state"}

::exercise{slug="react-memo-ranking"}

## Check your knowledge {#check}

::knowledge-check
