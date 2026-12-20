---
title: Props and State
summary: Props are what a component is given, state is what it remembers. This lesson shows how the two work together, why a variable is not enough, why state is replaced and never changed, and where state belongs when several components need it.
objectives:
  - Distinguish props from state
  - Use useState and explain when a component is calculated again
  - Update objects and arrays in state without changing the old ones
  - Move shared state to the nearest common parent
---

## Two kinds of data {#why}

So far your components always showed the same thing. Real pages react: a counter goes up, a menu opens, a product moves into the cart. For this a component needs a **memory**. React distinguishes strictly between two kinds of data:

|                    | Props           | State                     |
| ------------------ | --------------- | ------------------------- |
| Where from?        | From the parent | From the component itself |
| Who may change it? | Only the parent | Only the component itself |

If either of them changes, React calculates the component again.

:::beginner
Think of a coffee machine. The **props** are the settings from the factory: the colour, the model, the size of the tank. The machine cannot change them. The **state** is what changes during use: how much water is left, whether it is switched on.

You create state with `useState`:

```jsx title="counter.jsx" runnable
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  return <button onClick={() => setCount(count + 1)}>Clicked {count} times</button>;
}
```

Run the example and click the button. `useState(0)` gives you two things:

1. `count`: the current value. At the beginning it is `0`.
2. `setCount`: a function with which you set a new value.

When you call `setCount`, React calls `App` again, now with the new value, and updates the page. You never touch the DOM.
:::

:::deep

## Where does the state live? {#under-the-hood}

`App` is a function, and its variables disappear at the end of every call. The state is therefore not inside the function but with React, attached to the **place in the tree** where the component stands. Two `<Counter />` side by side have two separate memories. If a component disappears from the tree, its state is gone too.

React does not know your variable names. It recognises several `useState` calls in one component only by their **order**. This is the reason for the rules of hooks: call them only at the top level of a component or of another hook, never in an `if`, a loop or after an early `return`.

## Batching {#batching}

`setCount` changes nothing at once. It places an order, and React processes all the orders together once your event handler has finished. Three calls in one handler lead to **one** new calculation. This also applies in timers and after `await`.

If the new value is the same as the old one according to `Object.is`, React normally skips the work. That is exactly why changing an object in place has no effect: it remains the same object.

## Resetting state with key {#reset}

`key` is useful outside lists too. `<Profile key={userId} />` tells React that a different user is a different component. The old state is thrown away, and all the fields begin empty.
:::

## Props are read-only {#props}

A component may read its props, but not change them. Default values stand in the destructuring, and whatever you write between the opening and closing tag arrives as `children`:

```jsx title="props.jsx" runnable
function Card({ title, color = "steelblue", children }) {
  return (
    <section style={{ borderLeft: `4px solid ${color}`, paddingLeft: 12 }}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function App() {
  return (
    <>
      <Card title="Weather">
        <p>Sunny, 24 degrees</p>
      </Card>
      <Card title="Traffic" color="tomato">
        <p>Congestion on the bridge</p>
      </Card>
    </>
  );
}
```

With `children`, `Card` is a frame that does not have to know what it contains. You will often build layouts, dialogs and buttons like this.

## Why a variable is not enough {#variables}

```jsx title="variable.jsx" runnable
function App() {
  let count = 0;

  function add() {
    count = count + 1;
    console.log("count is", count);
  }

  return <button onClick={add}>Clicked {count} times</button>;
}
```

In the console the number goes up, but the page stays at 0. There are two reasons: React does not notice that a variable has changed, and at the next call of `App` the variable would begin at 0 again. State solves both.

## State is a snapshot {#snapshot}

Within **one** calculation, `count` is a constant. `setCount` does not change it but orders a new calculation:

```jsx title="snapshot.jsx" runnable
import { useState } from "react";

function App() {
  const [count, setCount] = useState(0);

  function wrong() {
    setCount(count + 1);
    setCount(count + 1);
    console.log("still the old value:", count);
  }

  function right() {
    setCount((c) => c + 1);
    setCount((c) => c + 1);
  }

  return (
    <>
      <p>{count}</p>
      <button onClick={wrong}>Twice with a value</button>
      <button onClick={right}>Twice with a function</button>
    </>
  );
}
```

If `count` is 0, `wrong` orders "set it to 1" twice. `right` passes a **function**: "take the latest value and add one". Use this form whenever the new value depends on the old one. Then it does not matter how many orders there are.

## Objects and arrays: replace, never change {#immutable}

React recognises a change because there is a **new** object. `user.name = "Luka"` changes the old one, and React sees no difference. So you always create a copy with the change:

```jsx title="immutable.jsx" runnable
import { useState } from "react";

function App() {
  const [tasks, setTasks] = useState([
    { id: 1, text: "Buy bread", done: false },
    { id: 2, text: "Write to Ana", done: false },
  ]);

  function toggle(id) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  }

  function remove(id) {
    setTasks(tasks.filter((task) => task.id !== id));
  }

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          {task.done ? <s>{task.text}</s> : task.text}{" "}
          <button onClick={() => toggle(task.id)}>Done</button>{" "}
          <button onClick={() => remove(task.id)}>Delete</button>
        </li>
      ))}
    </ul>
  );
}
```

| You want to      | Not like this         | But like this                     |
| ---------------- | --------------------- | --------------------------------- |
| add              | `list.push(x)`        | `[...list, x]`                    |
| remove           | `list.splice(i, 1)`   | `list.filter((e) => e.id !== id)` |
| change an entry  | `list[i].done = true` | `list.map(...)` with a copy       |
| sort             | `list.sort()`         | `list.toSorted()`                 |
| change an object | `user.name = "Ana"`   | `{ ...user, name: "Ana" }`        |

## Do not store what you can calculate {#derived}

If you keep a list **and** its length in state, you have to update both every time, and one day you will forget one. Calculate such values while rendering:

```jsx
const [tasks, setTasks] = useState([]);
const open = tasks.filter((task) => !task.done).length; // not state
```

Ask yourself three questions. Does the value stay the same for ever? Does it come from the parent? Can it be calculated from other values? If one answer is yes, it is **not** state.

## Sharing state {#lifting}

Two components need the same value? Then it belongs to their nearest common parent. The parent passes the **value** down, and a **function** with which the children report a wish:

```jsx title="lifting.jsx" runnable
import { useState } from "react";

function SizeButtons({ size, onChange }) {
  return ["S", "M", "L"].map((option) => (
    <button key={option} disabled={option === size} onClick={() => onChange(option)}>
      {option}
    </button>
  ));
}

function Price({ size }) {
  const prices = { S: 10, M: 12, L: 15 };
  return <p>Price: {prices[size]} €</p>;
}

function App() {
  const [size, setSize] = useState("M");

  return (
    <>
      <SizeButtons size={size} onChange={setSize} />
      <Price size={size} />
    </>
  );
}
```

Data flow **down** as props, and wishes travel **up** as function calls. This is called lifting state up. There is only one place where the size is stored, so the buttons and the price always agree.

## Common mistakes {#mistakes}

:::mistake[Calling the function instead of passing it]
`onClick={setCount(count + 1)}` runs during rendering, which starts a new rendering, and so on without end. Write `onClick={() => setCount(count + 1)}`.
:::

:::mistake[Reading the new value straight away]
After `setCount(5)`, `count` still has the old value in this handler. If you need the new one, put it into a variable of your own first.
:::

:::mistake[Copying props into state]
`const [name, setName] = useState(props.name)` uses the prop only the **first** time. If the parent later passes a different name, nothing changes. Use the prop directly.
:::

:::mistake[Hooks in conditions]
`if (open) { useState(...) }` upsets the order by which React recognises the hooks. Always call them at the top of the component.
:::

## Practice {#practice}

The tests click on your buttons and then look at the page.

::exercise{slug="react-counter"}

::exercise{slug="react-predict-updates"}

::exercise{slug="react-fix-favourites"}

::exercise{slug="react-complete-state"}

::exercise{slug="react-what-is-state"}

::exercise{slug="react-accordion"}

## Check your knowledge {#check}

::knowledge-check
