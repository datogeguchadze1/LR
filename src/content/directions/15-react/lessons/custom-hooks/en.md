---
title: Custom Hooks
summary: If two components need the same logic with state and effects, you do not copy it but write a hook of your own. This lesson shows how to extract logic into a function, what a hook should give back, which rules apply and when a hook is not worth it.
objectives:
  - Extract repeated logic with state and effects into a hook of your own
  - Choose suitable arguments and return values
  - Explain why every use of a hook has its own state
  - Follow the rules of hooks
---

## Sharing logic instead of copying it {#why}

You share **appearance** between components by writing a component. But how do you share **behaviour**? Opening and closing exists in menus, dialogs and accordions. Waiting for a pause in typing exists in every search field. An ordinary function is not enough, because it cannot remember anything. A function that calls hooks itself can. That is all a custom hook is.

:::beginner
Think of a recipe. Instead of writing "mix flour, eggs and milk, let it rest" into every recipe for pancakes, you write it down once under the name **batter** and only refer to it. Everybody who follows the recipe makes a batter of their **own**, in a bowl of their own.

```jsx title="use-toggle.jsx" runnable
import { useState } from "react";

function useToggle(initial = false) {
  const [on, setOn] = useState(initial);
  const toggle = () => setOn((current) => !current);
  return [on, toggle];
}

function Answer() {
  const [visible, toggleVisible] = useToggle();
  return (
    <p>
      What is 6 × 7? <button onClick={toggleVisible}>{visible ? "42" : "Show"}</button>
    </p>
  );
}

function Lamp() {
  const [on, switchLamp] = useToggle(true);
  return <button onClick={switchLamp}>{on ? "Light is on" : "Light is off"}</button>;
}

function App() {
  return (
    <>
      <Answer />
      <Lamp />
    </>
  );
}
```

A hook of your own has two characteristics:

1. Its name begins with **`use`**, followed by a capital letter.
2. It calls other hooks, such as `useState`.

Click on both buttons: the lamp and the answer do not affect each other, although both use `useToggle`.
:::

:::deep

## Why every use has its own state {#under-the-hood}

React knows nothing of `useToggle`. It only sees that `Lamp` calls `useState` once, and stores the value at `Lamp`. A custom hook is an ordinary function call, and its content works as if it stood directly in the component. Hooks therefore share **logic** and never **state**. If two components are to see the same value, lift the state up or use Context.

## Why the name matters {#naming}

The name `use...` is an agreement for people and tools. The ESLint plugin checks the rules of hooks only in components and in functions whose name begins with `use`. A function that calls no hooks should not be called that: `useFormatDate` raises the question what is being remembered there. `formatDate` is more honest.

## Reading the latest values in an effect {#effect-event}

If a hook takes a function, such as `useInterval(callback, 1000)`, the function is usually a new one with every rendering. As a dependency it would restart the interval again and again. `useEffectEvent` wraps it in a function that always sees the latest values and does not belong in the list:

```jsx
function useInterval(callback, delay) {
  const onTick = useEffectEvent(callback);
  useEffect(() => {
    const timer = setInterval(() => onTick(), delay);
    return () => clearInterval(timer);
  }, [delay]);
}
```

Such a function may only be called from effects.
:::

## Extracting an effect {#extract}

Hooks are especially valuable with effects. Setting up, cleaning up and dependencies stand in **one** place, and the component only says what it wants:

```jsx title="use-debounced.jsx" runnable
import { useEffect, useState } from "react";

// Gives the value back only when it has not changed for a while.
function useDebounced(value, delay) {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return settled;
}

function App() {
  const [text, setText] = useState("");
  const query = useDebounced(text, 600);

  return (
    <>
      <label>
        Search <input value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      <p>Searching for: {query || "nothing yet"}</p>
    </>
  );
}
```

Read only `App`: it says **what** happens. How the waiting works is in `useDebounced`, and you can test and improve it there without touching the search.

## What goes in, what comes out {#api}

A hook is a function, so the rules for good functions apply. Three forms have proved their worth for the return value:

| Return value     | Suitable for                                           | Example                                  |
| ---------------- | ------------------------------------------------------ | ---------------------------------------- |
| a single value   | hooks that only observe                                | `const width = useWindowWidth()`         |
| an array         | value and function, to be named by the caller          | `const [open, toggle] = useToggle()`     |
| an object        | three or more things                                   | `const { page, next } = usePagination()` |

Give back functions with a **meaning**. `next` and `previous` tell more than a bare `setPage`, with which anybody can set page 999.

Hooks can call each other and pass values on: what one returns can be the argument of the next, as `text` was above.

## The rules {#rules}

1. Call hooks only at the **top level**: not in conditions, loops, handlers or after an early `return`.
2. Call them only from **components** or from other **hooks**.

Both follow from the fact that React recognises hooks by their order. If you need something only sometimes, put the condition **inside** the hook:

```jsx
function useTitle(title, active) {
  useEffect(() => {
    if (!active) return;
    document.title = title;
  }, [title, active]);
}
```

## When a hook is worth it {#when}

Extract a hook if the same logic is used twice, or if an effect has a clear purpose that can be named. Good names say what it is about: `useChatRoom`, `useOnlineStatus`, `useDebounced`. If you cannot find a better name than `useProductPageStuff`, the logic is not yet a unit of its own.

Avoid general hooks such as `useMount(fn)`. They hide the dependencies, and with them the warnings that protect you.

Before you write a hook, see whether a well-tested one exists. But read it first: many consist of ten lines that you can write yourself after this lesson.

## Common mistakes {#mistakes}

:::mistake[Expecting shared state]
`useCart()` in two components gives two separate carts, if the hook only uses `useState` internally. Sharing needs a common parent or Context.
:::

:::mistake[Calling a hook in a handler]
`onClick={() => { const [on] = useToggle(); }}` ends with "Invalid hook call". Call the hook in the component and use its functions in the handler.
:::

:::mistake[Returning a new object and depending on it]
`const options = useOptions()` gives a new object with every rendering if the hook builds it anew. In the list of an effect it causes endless repetition. Return simple values, or use `useMemo` in the hook.
:::

## Practice {#practice}

Some tests call your hook directly, without a component of your own.

::exercise{slug="react-use-counter"}

::exercise{slug="react-predict-hook"}

::exercise{slug="react-fix-use-key"}

::exercise{slug="react-complete-hook"}

::exercise{slug="react-hook-rules"}

::exercise{slug="react-use-pagination"}

## Check your knowledge {#check}

::knowledge-check
