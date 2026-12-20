---
title: React Performance
summary: React is fast, but a large page can still become sluggish. This lesson shows why components render, how to find the slow spot, how to avoid work by arranging components well, and when memo, useCallback, transitions and lazy loading help.
objectives:
  - Name the reasons for which a component renders
  - Measure before improving
  - Avoid renderings by placing state well and with memo and useCallback
  - Keep the page responsive with transitions, lazy loading and windowing
---

## Rendering is not painting {#why}

When state changes, React calls the component again, **and all the components inside it**. That sounds wasteful but is usually harmless: calling a function takes microseconds, and React changes only those parts of the DOM that are really different. A page becomes sluggish only if a lot comes together: hundreds of components, an expensive calculation, and all this with every key press.

Therefore the first rule is: **measure first**. Most components need nothing from this lesson.

:::beginner
Imagine a school. The headteacher changes one lesson in the timetable and has the **whole** timetable printed again for every class. With three classes nobody minds. With three hundred, it is better to ask first: "Has anything changed for you at all?" That is exactly what `memo` does:

```jsx title="memo.jsx" runnable
import { memo, useState } from "react";

const SchoolClass = memo(function SchoolClass({ name, lesson }) {
  console.log("printing for", name);
  return (
    <li>
      {name}: {lesson}
    </li>
  );
});

function App() {
  const [lesson, setLesson] = useState("Maths");

  return (
    <>
      <button onClick={() => setLesson(lesson === "Maths" ? "Music" : "Maths")}>Change 5a</button>
      <ul>
        <SchoolClass name="5a" lesson={lesson} />
        <SchoolClass name="5b" lesson="History" />
        <SchoolClass name="5c" lesson="Sport" />
      </ul>
    </>
  );
}
```

Look at what the console says after the start, and then click the button: only `5a` is printed again. `memo` compares the new props with the old ones. If they are all the same, React keeps the previous result.
:::

:::deep

## When does a component render? {#under-the-hood}

There are exactly three reasons after the first time:

1. Its own **state** has changed.
2. Its **parent** has rendered. Whether the props have changed makes no difference without `memo`.
3. A **context** that it reads has a new value.

"The props have changed" is therefore not a reason of its own: props can only change if the parent renders.

There is an exception to number 2. If React meets **the same element object** as last time, it skips it. This is why `children` is so valuable: the elements in it were created by somebody further up, who has not rendered.

## Transitions {#concurrent}

React can interrupt rendering. An update in `startTransition` counts as not urgent: if a key is pressed in the meantime, React puts the half-finished work aside, handles the key and then begins again. The work does not become less, but the page remains responsive. The state of a text field itself must never be in a transition, because typing is always urgent.

## The React Compiler {#compiler}

The React Compiler is a build tool that inserts the remembering automatically, finer than you could by hand. In projects that use it, you need `memo`, `useMemo` and `useCallback` only in special cases. It presupposes that your components follow the rules: pure, without changing props and state. It does not help against state in the wrong place, endless lists and large bundles.
:::

## Measuring {#measure}

1. Reproduce the problem in the **production build**. In development React is several times slower.
2. Record the interaction with the **Profiler** of the React Developer Tools. It shows which components rendered, how long it took and why.
3. Look for the **one** long bar. It is usually a single component or a list.

A frame lasts about 16 milliseconds at 60 pictures per second. If the work fits, nobody notices anything, and you need not change anything either.

## First arrange, then remember {#composition}

The best improvements often need no special function. If state is only needed in one corner, put it there. If the state were in `App` here, every click would also render the large chart:

```jsx title="state-down.jsx" runnable
import { useState } from "react";

function BigChart() {
  console.log("BigChart renders");
  return <p>A chart with 5000 points</p>;
}

// The state lies here and not in App.
function Panel({ children }) {
  const [open, setOpen] = useState(true);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{open ? "Make smaller" : "Make larger"}</button>
      <div style={{ padding: open ? 24 : 4, border: "1px solid gray" }}>{children}</div>
    </section>
  );
}

function App() {
  return (
    <Panel>
      <BigChart />
    </Panel>
  );
}
```

Click a few times: `BigChart` does not render again, entirely without `memo`. `Panel` changes its state, but its `children` come from `App`, and `App` has not rendered.

## memo and useCallback {#memo}

`memo` compares every prop with `Object.is`. Texts and numbers are no problem. Objects, arrays and functions, however, are **new** with every rendering, and then the comparison is useless. `useCallback` remembers a function, as `useMemo` remembers a result:

```jsx title="callback.jsx" runnable
import { memo, useCallback, useState } from "react";

const Row = memo(function Row({ id, votes, onVote }) {
  console.log("row", id);
  return (
    <li>
      Song {id}: {votes} <button onClick={() => onVote(id)}>Vote</button>
    </li>
  );
});

function App() {
  const [votes, setVotes] = useState({ 1: 0, 2: 0, 3: 0 });

  const vote = useCallback((id) => {
    setVotes((current) => ({ ...current, [id]: current[id] + 1 }));
  }, []);

  return (
    <ul>
      {[1, 2, 3].map((id) => (
        <Row key={id} id={id} votes={votes[id]} onVote={vote} />
      ))}
    </ul>
  );
}
```

Three things work together here:

- `Row` is wrapped in `memo`.
- `vote` is always the same function. This only works with `[]` because `setVotes` receives a function and does not have to read `votes`.
- `Row` receives `id` and calls `onVote(id)` itself. With `onVote={() => vote(id)}` there would be a new function for each row again.

`useCallback` **without** `memo` at the receiver achieves nothing: the component renders anyway.

## Keeping the page responsive {#responsive}

If the work cannot be avoided, at least it should not get in the way. `useDeferredValue` lets a slow part lag behind:

```jsx title="deferred.jsx" runnable
import { memo, useDeferredValue, useState } from "react";

function SlowItem({ text }) {
  const end = performance.now() + 1;
  while (performance.now() < end); // pretends to be expensive
  return <li>{text}</li>;
}

const SlowList = memo(function SlowList({ query }) {
  const items = Array.from({ length: 150 }, (_, i) => `${query || "Item"} ${i + 1}`);
  return (
    <ul>
      {items.map((text) => (
        <SlowItem key={text} text={text} />
      ))}
    </ul>
  );
});

function App() {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  return (
    <>
      <label>
        Search <input value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <div style={{ opacity: query === deferred ? 1 : 0.5 }}>
        <SlowList query={deferred} />
      </div>
    </>
  );
}
```

Type quickly: the field reacts at once, and the list follows. With `const [isPending, startTransition] = useTransition()` you achieve the same if you set the state yourself, for example when switching between tabs.

## Loading later {#lazy}

Code that nobody needs at the beginning should not be loaded at the beginning. `lazy` fetches a component only when it is shown, and `Suspense` shows something in the meantime:

```jsx
import { lazy, Suspense } from "react";

const Editor = lazy(() => import("./Editor.jsx"));

function Page({ editing }) {
  return editing ? (
    <Suspense fallback={<p>Loading the editor...</p>}>
      <Editor />
    </Suspense>
  ) : (
    <Preview />
  );
}
```

And lists with thousands of rows? Nobody sees them all at once. **Windowing** displays only the rows in the visible part. Libraries such as TanStack Virtual do this, and in the last exercise you build a small version yourself.

## What helps when? {#overview}

| Observation in the Profiler                              | Remedy                                         |
| -------------------------------------------------------- | ---------------------------------------------- |
| The whole page renders although one corner changes       | Move state down, or pass `children`            |
| Many rows render, only one has changed                   | `memo`, and `useCallback` for the functions    |
| One calculation takes long                               | `useMemo`                                      |
| Typing stutters because of a slow part                   | `useDeferredValue` or `useTransition`          |
| Thousands of elements in the DOM                         | Windowing or pages                             |
| The first visit takes long                               | `lazy`, smaller packages                       |

## Common mistakes {#mistakes}

:::mistake[memo with new objects]
`<Row style={{ color: "red" }} />` always gets a new object, so `memo` never skips. Move constant objects out of the component.
:::

:::mistake[Remembering everything as a precaution]
Every `useCallback` makes the code longer and costs a comparison. Without a measurement you do not know whether it is of any use.
:::

:::mistake[Random keys]
`key={Math.random()}` throws every row away with each rendering and builds it again. That is slow, and texts typed in are lost.
:::

:::mistake[Measuring in development]
The development version and StrictMode distort the times. Judge only by the production build.
:::

## Practice {#practice}

In these exercises the components write to the console when they render, and the tests count along.

::exercise{slug="react-memo-rows"}

::exercise{slug="react-predict-renders"}

::exercise{slug="react-fix-slow-typing"}

::exercise{slug="react-complete-lazy"}

::exercise{slug="react-why-render"}

::exercise{slug="react-window-list"}

## Check your knowledge {#check}

::knowledge-check
