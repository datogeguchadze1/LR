---
title: Components and JSX
summary: In React you describe how a page should look, and React takes care of the DOM. This lesson shows how to write components, how JSX differs from HTML, how to show values, conditions and lists, and why every entry of a list needs a key.
objectives:
  - Explain what it means to describe an interface instead of changing it step by step
  - Write components and nest them
  - Use JSX correctly with values, conditions and lists
  - Choose suitable keys for lists
---

## Describe instead of giving orders {#why}

With the DOM you give orders: find this element, change its text, add a class, remove the third entry. With every new feature there are more orders, and somewhere one of them is forgotten: the cart shows three products, but the number beside it still says two. React turns this round. You write **one description** of how the page looks for certain data. If the data change, React compares the new description with the old one and changes the DOM by itself. The number and the list can no longer contradict each other, because both are calculated from the same data.

:::beginner
Imagine a taxi. With the DOM you are the driver: turn left, brake, second street on the right. With React you are the passenger: "To the station, please." You name the **destination**, and somebody else takes care of the way.

The parts from which you put the page together are called **components**. A component is simply a function that returns a piece of the page:

```jsx title="hello.jsx" runnable
function Greeting() {
  return <p>Good morning!</p>;
}

function App() {
  return (
    <main>
      <h1>My page</h1>
      <Greeting />
      <Greeting />
    </main>
  );
}
```

Run the example. Below the code you see the finished page. `<Greeting />` is used like an HTML element of your own, as often as you like.

Two rules from the beginning:

1. The name of a component begins with a **capital letter**. This is how React distinguishes your `<Button />` from the HTML element `<button>`.
2. A component returns **one** element. If there are several, put something around them.

In this course the component that is shown is always called `App`.
:::

:::deep

## What JSX really is {#under-the-hood}

Browsers do not understand JSX. Before it runs, a tool translates it into ordinary function calls. `<h1 className="big">Hi</h1>` becomes roughly `jsx("h1", { className: "big", children: "Hi" })`. The result is a simple object, called a **React element**: a description and not a DOM node. Creating thousands of them is cheap. That is why JSX is also an **expression**: you can store it in a variable, return it from a function or put it into an array.

## Reconciliation {#reconciliation}

When a component is calculated again, React compares the new tree of elements with the previous one. A general comparison of two trees would be far too slow, so React uses two assumptions. Elements of a **different type** create a new tree: if `<div>` becomes `<section>`, everything below is thrown away and built anew, including the state. And with lists, `key` says which entry is the same as before. Both together make the comparison linear.

## Why components must be pure {#purity}

React may call a component at any time, several times, or interrupt it. So during the calculation it must not change anything outside itself. In development, `<StrictMode>` deliberately calls every component twice to make such mistakes visible.
:::

## JSX is not quite HTML {#jsx}

JSX looks like HTML but is JavaScript. Hence a few differences:

| HTML                        | JSX                              | Why                                        |
| --------------------------- | -------------------------------- | ------------------------------------------ |
| `class="card"`              | `className="card"`               | `class` is a word of JavaScript            |
| `<label for="name">`        | `<label htmlFor="name">`         | `for` as well                              |
| `<br>`, `<img src="...">`   | `<br />`, `<img src="..." />`    | Every element must be closed               |
| `onclick="save()"`          | `onClick={save}`                 | Camel case, and a function instead of text |
| `style="color: red"`        | `style={{ color: "red" }}`       | An object instead of text                  |

If you need several elements side by side without an additional `<div>`, use a **fragment**: `<>...</>`. It leaves no trace in the DOM.

## Curly braces: back to JavaScript {#expressions}

Within JSX, `{ }` opens a window to JavaScript. Every **expression** may stand there:

```jsx title="expressions.jsx" runnable
function App() {
  const user = { name: "Nino", photo: "N", visits: 41 };
  const color = "royalblue";

  return (
    <section>
      <h1 style={{ color }}>Hello, {user.name.toUpperCase()}!</h1>
      <p title={`Visits: ${user.visits}`}>This is visit number {user.visits + 1}.</p>
    </section>
  );
}
```

Expressions are things that have a value: variables, calculations, function calls. `if` and `for` are statements and have none, so they are not allowed there. An object cannot be displayed either: `{user}` leads to an error, `{user.name}` does not.

## Passing data on {#props}

A component becomes useful when it can show different things. You pass data in like attributes, and the component receives them as an object:

```jsx title="props.jsx" runnable
function Product({ name, price }) {
  return (
    <li>
      {name}: <strong>{price.toFixed(2)} €</strong>
    </li>
  );
}

function App() {
  return (
    <ul>
      <Product name="Tea" price={4.5} />
      <Product name="Cake" price={7} />
    </ul>
  );
}
```

These data are called **props**. Texts stand in quotation marks, everything else in curly braces. You will learn more about them in the next lesson.

## Showing something only sometimes {#conditions}

As `if` is not allowed inside JSX, there are three ways:

```jsx title="conditions.jsx" runnable
function Status({ online, messages }) {
  if (messages === undefined) return <p>Loading...</p>;

  return (
    <p>
      {online ? "Online" : "Offline"}
      {messages > 0 && <strong> ({messages} new)</strong>}
    </p>
  );
}

function App() {
  return (
    <>
      <Status online={true} messages={3} />
      <Status online={false} messages={0} />
      <Status online={true} />
    </>
  );
}
```

- **Return early** if the whole component looks different.
- **`a ? b : c`** for one or the other.
- **`condition && something`** for something or nothing.

React shows nothing for `true`, `false`, `null` and `undefined`. But beware: it does show the number `0`. `{messages && <p>...</p>}` displays a lonely 0 if there are no messages. That is why the example says `messages > 0`.

## Lists and keys {#lists}

A list is an array of elements, and you create it with `map`:

```jsx title="list.jsx" runnable
const tasks = [
  { id: "t1", text: "Water the plants", done: true },
  { id: "t2", text: "Call Luka", done: false },
];

function App() {
  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>
          {task.done ? "✓" : "○"} {task.text}
        </li>
      ))}
    </ul>
  );
}
```

`key` is the name badge of an entry. If you insert something at the beginning, React recognises by the badges that all the others are the same as before, and it changes only what is new. Without keys it compares by position, and then every entry seems to have changed. With input fields, a text can even end up in the wrong row.

A good key is **unique among its siblings** and **never changes**: the `id` from the database. The position in the array is a bad key as soon as the list is sorted or something is inserted. `Math.random()` is the worst, because every entry is new each time.

## Common mistakes {#mistakes}

:::mistake[A lower-case component]
`<product />` is an unknown HTML element for React. Your function is never called.
:::

:::mistake[Forgetting return]
`tasks.map((task) => { <li>...</li> })` returns nothing. With curly braces you need `return`, with round brackets you do not.
:::

:::mistake[A number before &&]
`{items.length && <List />}` shows a 0 for an empty list. Write `items.length > 0`.
:::

:::mistake[Defining a component inside another one]
Then a new function is created each time, and React throws away everything inside it, including texts typed in. Always define components at the top level of the file.
:::

## Practice {#practice}

The tests in these exercises display your component and look at the result, as a person would. After each run you see your `App` below the tests.

::exercise{slug="react-profile-page"}

::exercise{slug="react-predict-text"}

::exercise{slug="react-fix-cart"}

::exercise{slug="react-complete-jsx"}

::exercise{slug="react-valid-jsx"}

::exercise{slug="react-course-list"}

## Check your knowledge {#check}

::knowledge-check
