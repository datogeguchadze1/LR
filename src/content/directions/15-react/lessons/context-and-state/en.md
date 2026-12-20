---
title: Context and State Management
summary: As an application grows, state becomes more complicated and is needed in many places. With useReducer you collect all the changes in one function, and with Context you make a value available to a whole tree without passing it through every component. This lesson shows both, how they work together and when you need something else.
objectives:
  - Describe changes as actions and write a reducer
  - Provide a value with Context and read it in any depth
  - Combine Context, a reducer and a custom hook
  - Choose the right place for every kind of state
---

## Two growing pains {#why}

In a small application `useState` and props are enough. If it grows, two problems appear. First: ten handlers in different places change the same cart, and nobody knows any more which changes are possible. Second: the language of the user is needed in the header, in every button and in the footer. It is passed on through eight components, seven of which do not need it. This is called **prop drilling**.

There is one tool for each: `useReducer` for complicated changes, Context for long distances.

:::beginner
Imagine a house with a radio. Without Context, a message is passed from room to room until it arrives at the right person. With Context there is a **loudspeaker**: whoever is in the house and wants to listen hears it directly.

```jsx title="theme.jsx" runnable
import { createContext, useContext, useState } from "react";

const ThemeContext = createContext("light");

function Button({ children, onClick }) {
  const theme = useContext(ThemeContext);
  const dark = theme === "dark";
  return (
    <button onClick={onClick} style={{ background: dark ? "#333" : "#eee", color: dark ? "#fff" : "#111" }}>
      {children}
    </button>
  );
}

function Toolbar() {
  return (
    <p>
      <Button>Save</Button> <Button>Print</Button>
    </p>
  );
}

function App() {
  const [theme, setTheme] = useState("light");

  return (
    <ThemeContext value={theme}>
      <Toolbar />
      <Button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Theme: {theme}</Button>
    </ThemeContext>
  );
}
```

There are three steps:

1. `createContext("light")` creates the channel. The value in brackets applies if nobody is transmitting.
2. `<ThemeContext value={theme}>` transmits to everything inside it.
3. `useContext(ThemeContext)` listens.

`Toolbar` knows nothing about the theme, and yet its buttons have the right colour.
:::

:::deep

## How Context works {#under-the-hood}

`useContext` looks upwards in the tree for the **nearest** provider of this context. Providers can therefore be nested, and an inner one overrides the outer one for its part of the tree. The component that calls `useContext` also subscribes: if the value changes according to `Object.is`, React renders it again, even if the components in between are skipped.

This results in the most common problem with speed. `value={{ user, logout }}` creates a new object with every rendering of the provider, and **all** the listeners render again. Remedies: remember the object with `useMemo`, or divide it into two contexts, one for the value and one for the functions. `dispatch` from `useReducer` is always the same function and therefore ideal for a context of its own.

## Why reducers must be pure {#purity}

React may call a reducer twice, and does so deliberately in `StrictMode`. If it changes the old state, the change happens twice. A reducer therefore calculates only: no requests, no random numbers, no `Date.now()`. Such values come in with the action.

## use instead of useContext {#use}

React 19 has the function `use(ThemeContext)`. It does the same but may also stand in conditions and after an early `return`. It is the only exception to the rules of hooks.
:::

## All the changes in one place: useReducer {#reducer}

With `useState` the handlers say **how** the state changes. With `useReducer` they only report **what happened**, and a function calculates the new state from it:

```jsx title="reducer.jsx" runnable
import { useReducer } from "react";

function seatsReducer(seats, action) {
  switch (action.type) {
    case "reserved":
      return [...seats, { id: action.id, name: action.name }];
    case "cancelled":
      return seats.filter((seat) => seat.id !== action.id);
    case "cleared":
      return [];
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

function App() {
  const [seats, dispatch] = useReducer(seatsReducer, []);
  const nextId = Math.max(0, ...seats.map((seat) => seat.id)) + 1;

  return (
    <>
      <button onClick={() => dispatch({ type: "reserved", id: nextId, name: `Guest ${nextId}` })}>
        Reserve
      </button>{" "}
      <button onClick={() => dispatch({ type: "cleared" })}>Clear</button>
      <ul>
        {seats.map((seat) => (
          <li key={seat.id}>
            {seat.name} <button onClick={() => dispatch({ type: "cancelled", id: seat.id })}>Cancel</button>
          </li>
        ))}
      </ul>
    </>
  );
}
```

- An **action** is an object with a `type` that describes what happened, and with the data for it.
- The **reducer** receives the old state and the action and returns the **new** state. It changes nothing, exactly as with the method `reduce` of arrays, from which it has its name.
- `dispatch` sends the action to the reducer.

The reducer is an ordinary function without React. You can test it with a single line: `seatsReducer([], { type: "cleared" })`.

| `useState`                                | `useReducer`                                     |
| ----------------------------------------- | ------------------------------------------------ |
| Independent, simple values                | Several values that change together              |
| Few places that change something          | Many events, in many places                      |
| Less code                                 | All the possible changes can be read in one list |

## Both together {#together}

Large areas of an application often have this pattern: a reducer holds the state, Context distributes it, and a custom hook makes access convenient and safe:

```jsx title="together.jsx" runnable
import { createContext, useContext, useReducer } from "react";

const CartContext = createContext(null);

function cartReducer(cart, action) {
  if (action.type === "added") return { ...cart, [action.name]: (cart[action.name] ?? 0) + 1 };
  if (action.type === "emptied") return {};
  throw new Error(`Unknown action: ${action.type}`);
}

function CartProvider({ children }) {
  const [cart, dispatch] = useReducer(cartReducer, {});
  return <CartContext value={{ cart, dispatch }}>{children}</CartContext>;
}

function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart needs a <CartProvider>");
  return context;
}

function Product({ name }) {
  const { dispatch } = useCart();
  return <button onClick={() => dispatch({ type: "added", name })}>{name}</button>;
}

function CartInfo() {
  const { cart, dispatch } = useCart();
  const count = Object.values(cart).reduce((sum, n) => sum + n, 0);
  return (
    <p>
      In the cart: {count} <button onClick={() => dispatch({ type: "emptied" })}>Empty</button>
    </p>
  );
}

function App() {
  return (
    <CartProvider>
      <CartInfo />
      <Product name="Tea" /> <Product name="Cake" />
    </CartProvider>
  );
}
```

The check in `useCart` pays off. If somebody forgets the provider, they read a clear message and not "Cannot read properties of null".

Because `CartProvider` receives its content as `children`, only the listeners are rendered again when the cart changes, and not everything inside it.

## Which state belongs where? {#where}

Context is not a place to store everything. Before you reach for it, try something simpler: pass props through two or three levels, or hand over finished elements as `children`. For everything else this overview helps:

| Kind of state                             | Place                                           |
| ----------------------------------------- | ----------------------------------------------- |
| Only for one component                    | `useState` there                                |
| For neighbours                            | Common parent                                   |
| Rarely changes, needed everywhere         | Context: language, theme, signed-in user        |
| Filter, page, selected tab                | The address (URL), so that links and Back work  |
| Data from the server                      | TanStack Query or the framework                 |
| Large, changes often, needed in many places | A library such as Zustand or Redux Toolkit    |

The libraries in the last row solve a problem of Context: their listeners subscribe to a **part** of the state and are only rendered again if this part changes.

## Common mistakes {#mistakes}

:::mistake[Changing the state in the reducer]
`state.items.push(item); return state;` returns the same object. React sees no change and renders nothing again. Return a new one.
:::

:::mistake[Creating the context inside a component]
Then there is a new channel with every rendering, and nobody finds the provider. `createContext` always stands at the top level of a file.
:::

:::mistake[Reading beside the provider]
`useContext` in `App` does not see a provider that `App` itself returns. It only looks **upwards**.
:::

:::mistake[Everything in one context]
If the theme and the text of a search field are in the same object, every key press renders all the buttons again. Separate things that change at different times.
:::

## Practice {#practice}

::exercise{slug="react-cart-reducer"}

::exercise{slug="react-predict-context"}

::exercise{slug="react-fix-language"}

::exercise{slug="react-complete-context"}

::exercise{slug="react-where-state"}

::exercise{slug="react-messages"}

## Check your knowledge {#check}

::knowledge-check
