---
title: Testing React Components
summary: A good test uses your component as a person would. It looks for buttons by their name, clicks, types and then looks at the page. This lesson shows how to do this with Testing Library, how to wait for asynchronous results and why tests should know nothing about the inside of a component.
objectives:
  - Render a component in a test and find elements as a user would
  - Click and type with user-event
  - Distinguish getBy, queryBy and findBy
  - Write tests that survive a rebuilding and notice real errors
---

## Testing what people see {#why}

You change a component, everything looks right, and a week later somebody reports that the reset button no longer does anything. Tests find this within seconds. But tests can also be a nuisance: if they check class names and state, they break with every rebuilding, although the page works perfectly. The solution is a simple principle of Testing Library: **the more a test resembles the way in which your software is used, the more confidence it gives you.**

:::beginner
Imagine you are testing a coffee machine. You do not unscrew it and check whether the pump is turning. You press the button **Espresso** and look into the cup. If somebody builds in a different pump later, your test is still right.

A test of a component has the same three steps:

```jsx title="Counter.test.jsx"
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { Counter } from "./Counter";

test("counts clicks", async () => {
  // 1. Prepare: show the component
  const user = userEvent.setup();
  render(<Counter />);

  // 2. Act: do what a person would do
  await user.click(screen.getByRole("button", { name: "Add" }));

  // 3. Check: look at the page
  expect(screen.getByText("Count: 1")).toBeTruthy();
});
```

- `render` puts the component into a page.
- `screen` is your eye: you use it to look for things on this page.
- `user` is your hand: it clicks and types.

By the way, the exercises in this course have been testing your components in exactly this way all along.
:::

:::deep

## Where do the tests run? {#under-the-hood}

Vitest and Jest run in Node.js, where there is no page. **jsdom** imitates one: it knows elements, events and forms but paints nothing. Sizes are always 0 there, and layout, real scrolling and CSS cannot be tested. For these you need a real browser, for example with Vitest Browser Mode or Playwright.

## What act does {#act}

React collects updates and runs effects later. In a test you want to check only when everything is finished. `act(...)` ensures this. `render`, `user` and `findBy` already use it, so you seldom need it yourself. If the warning "not wrapped in act(...)" appears, something usually changed **after** your test had finished looking. The right answer is normally to wait for the result, and not to write `act` around everything.

## user-event or fireEvent? {#events}

`fireEvent.click` sends a single event. A real click consists of many: `pointerdown`, `mousedown`, the focus, `pointerup`, `click`. `user.click` triggers them all. It refuses to click on an element with `pointer-events: none`, and a disabled button does not react. So `user` finds errors that `fireEvent` overlooks.
:::

## Finding elements {#queries}

Look for elements by what people perceive. This is the order in which you should try:

| Query                                   | Finds                             | When                                  |
| --------------------------------------- | --------------------------------- | ------------------------------------- |
| `getByRole("button", { name: "Save" })` | by role and name                  | nearly always                         |
| `getByLabelText("Email")`               | fields by their label             | forms                                 |
| `getByText("No results")`               | by the visible text               | paragraphs and messages               |
| `getByTestId("chart")`                  | by the attribute `data-testid`    | only if nothing else is possible      |

The **role** comes from the HTML: `<button>` has the role `button`, `<h1>` has `heading`, `<li>` has `listitem`, `<a href>` has `link`. The **name** is usually the text or the label. If `getByRole` does not find your button, this is often a real error: a `<div onClick>` is not a button, and screen readers do not recognise it either. So your tests check accessibility along the way.

## get, query or find? {#variants}

Every query exists in three variants. They differ in what happens if nothing is there:

| Variant   | Nothing found       | Waits?             | Use it for                       |
| --------- | ------------------- | ------------------ | -------------------------------- |
| `getBy`   | error               | no                 | what must be there now           |
| `queryBy` | `null`              | no                 | checking that something is **absent** |
| `findBy`  | error after 1 second | yes, with `await` | what will appear soon            |

If there are several matches, all three report an error. For lists there are `getAllBy`, `queryAllBy` and `findAllBy`, which give an array.

```jsx
expect(screen.queryByRole("alert")).toBe(null); // no error message
expect(screen.getAllByRole("listitem")).toHaveLength(3);
expect(await screen.findByText("Saved")).toBeTruthy(); // appears later
```

If you want to wait for something other than an element, use `await waitFor(() => expect(...))`. It repeats the check until it succeeds.

## Asynchronous components and fake data {#async}

A test must not depend on a real server: it would be slow, and it would fail if the network is down. The easiest way is for the component to receive the function for loading as a prop. The test then hands over its own:

```jsx title="UserList.test.jsx"
test("shows the users", async () => {
  const load = async () => [{ id: 1, name: "Ana" }];
  render(<UserList load={load} />);

  expect(screen.getByText("Loading...")).toBeTruthy();
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(screen.queryByText("Loading...")).toBe(null);
});

test("shows an error", async () => {
  const load = async () => {
    throw new Error("No connection");
  };
  render(<UserList load={load} />);

  expect((await screen.findByRole("alert")).textContent).toBe("No connection");
});
```

So you can also test cases that rarely happen with a real server. If the component calls `fetch` itself, the library **MSW** can answer the requests instead of the network.

## What is worth testing? {#what}

Test **behaviour**: what can a user do, and what do they see then? Good candidates are:

- the normal way: fill in, send, success
- the edges: empty list, limit reached, very long text
- failures: the server reports an error
- every error that has already occurred once

Do not test what React itself guarantees, nor the state, the names of functions or the number of renderings. And extract complicated calculations into ordinary functions and reducers. You can test these without a page, quickly and in many variants.

Does your test really notice errors? Try it: damage the component on purpose and see whether the test goes red. A test that has never failed has proved nothing yet.

## Common mistakes {#mistakes}

:::mistake[Forgetting await]
`user.click(...)` returns a promise. Without `await`, the test checks before the click has happened. Sometimes it passes by chance, and that is the worst thing about it.
:::

:::mistake[Looking for class names]
`container.querySelector(".btn-primary")` breaks if the design changes, and still works if the button has lost its text. Use the role and the name.
:::

:::mistake[getBy for absent things]
`expect(screen.getByText("Error")).toBe(null)` can never pass: `getBy` throws an error before `expect` is reached. Use `queryBy`.
:::

:::mistake[Fixed waiting times]
`await new Promise((r) => setTimeout(r, 2000))` makes tests slow and still unreliable. `findBy` and `waitFor` go on as soon as the result is there.
:::

## Practice {#practice}

Now the tables are turned: **you** write the tests. The exercises run them against a correct component and against damaged ones. A good test accepts the correct one and unmasks the others.

Your test function receives everything it needs as an object, so you do not have to import anything.

::exercise{slug="react-test-counter"}

::exercise{slug="react-predict-queries"}

::exercise{slug="react-fix-fragile-test"}

::exercise{slug="react-complete-test"}

::exercise{slug="react-good-queries"}

::exercise{slug="react-test-weather"}

## Check your knowledge {#check}

::knowledge-check
