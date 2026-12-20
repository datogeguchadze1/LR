---
title: Events and Forms
summary: Clicks, keys and texts are the way in which people talk to your page. This lesson shows how to handle events in React, how a field and the state stay the same, how to check input and how to send a form without the page loading again.
objectives:
  - Pass event handlers correctly and use the event object
  - Control text fields, checkboxes and selection lists with state
  - Check input and show helpful messages
  - Choose between controlled fields and FormData
---

## The page listens {#why}

A form looks simple, but a lot happens in it: the button should remain locked until everything is filled in, a message should appear beside the wrong field, a counter should show how many characters are left. With the DOM you would collect all the values from the fields and distribute the results by hand. With React, what was typed lies in the **state**, and everything else is calculated from it, as you already know.

:::beginner
Imagine a waiter with a notepad. Whatever you order is written down at once. Whoever wants to know what table 5 is getting looks at the **notepad** and does not ask the guests again. In a React form the state is the notepad: every key press is written down, and the field shows what is on the pad.

```jsx title="greeting.jsx" runnable
import { useState } from "react";

function App() {
  const [name, setName] = useState("");

  return (
    <>
      <label>
        Your name: <input value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <p>Hello, {name || "stranger"}!</p>
    </>
  );
}
```

Type something. Two things belong together here:

1. `value={name}`: the field shows the state.
2. `onChange={...}`: with every change, the new text goes into the state. `event.target` is the field, and `event.target.value` is its text.

Such a field is called **controlled**, because the state decides what it contains.
:::

:::deep

## Synthetic events {#under-the-hood}

React does not attach a listener to every button. It registers listeners once at the **root** of your application and finds out which components an event concerns. Your handler receives a `SyntheticEvent`, which behaves like the event of the browser. You find the original in `event.nativeEvent`.

One name is misleading: `onChange` corresponds to the DOM event `input` and not to `change`. It fires with every key press and not only when the field is left.

## Actions {#actions}

Since React 19 a form can receive a function as its `action`. React calls it with a `FormData` object, prevents the page from loading again, and empties uncontrolled fields after success. `useActionState` adds the result and the waiting time:

```jsx title="action.jsx" runnable
import { useActionState } from "react";

async function subscribe(previous, formData) {
  await new Promise((resolve) => setTimeout(resolve, 800)); // the network
  const email = formData.get("email");
  return email.endsWith("@example.com") ? `Welcome, ${email}` : "Only example.com is allowed";
}

function App() {
  const [message, action, isPending] = useActionState(subscribe, "");

  return (
    <form action={action}>
      <input name="email" type="email" aria-label="Email" required />
      <button disabled={isPending}>{isPending ? "Sending..." : "Subscribe"}</button>
      <p role="status">{message}</p>
    </form>
  );
}
```

In Next.js such a function can even run on the server. You will meet it there again.
:::

## Passing handlers {#handlers}

A handler is a function that you **pass** and do not call:

| Code                               | What happens                                     |
| ---------------------------------- | ------------------------------------------------ |
| `onClick={save}`                   | `save` runs on a click                           |
| `onClick={() => save(task.id)}`    | `save` runs on a click, with an argument         |
| `onClick={save()}`                 | `save` runs at once, during rendering. Wrong!    |

Events travel upwards from the inside, just as in the DOM. With `event.stopPropagation()` you stop them, and with `event.preventDefault()` you prevent what the browser would otherwise do:

```jsx title="bubbling.jsx" runnable
function App() {
  return (
    <div onClick={() => console.log("card")} style={{ border: "1px solid gray", padding: 12 }}>
      <button onClick={() => console.log("like")}>Like</button>{" "}
      <button
        onClick={(event) => {
          event.stopPropagation();
          console.log("delete");
        }}
      >
        Delete
      </button>
    </div>
  );
}
```

`Like` also reaches the card, `Delete` does not.

## All kinds of fields {#fields}

Every kind of field has a property for its value. With a checkbox it is `checked` and not `value`:

```jsx title="fields.jsx" runnable
import { useState } from "react";

function App() {
  const [order, setOrder] = useState({ drink: "tea", note: "", takeaway: false });

  function change(event) {
    const { name, type, value, checked } = event.target;
    setOrder({ ...order, [name]: type === "checkbox" ? checked : value });
  }

  return (
    <form>
      <p>
        <label>
          Drink:{" "}
          <select name="drink" value={order.drink} onChange={change}>
            <option value="tea">Tea</option>
            <option value="coffee">Coffee</option>
          </select>
        </label>
      </p>
      <p>
        <label>
          Note: <textarea name="note" value={order.note} onChange={change} />
        </label>
      </p>
      <p>
        <label>
          <input name="takeaway" type="checkbox" checked={order.takeaway} onChange={change} /> To take away
        </label>
      </p>
      <p>{JSON.stringify(order)}</p>
    </form>
  );
}
```

One handler is enough for all the fields, because each one carries its `name`. `[name]` in square brackets uses the **content** of the variable as the key.

`event.target.value` is always a **text**, even with `type="number"`. If you want to calculate, convert it with `Number(...)`.

## Sending and checking {#submit}

Put the handler on the **form** and not on the button. Then it also works with the Enter key:

```jsx title="submit.jsx" runnable
import { useState } from "react";

function App() {
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);

  const error = email.includes("@") ? "" : "Please enter an email address with @.";

  function submit(event) {
    event.preventDefault();
    setTried(true);
    if (!error) setSent(true);
  }

  if (sent) return <p role="status">Thank you! We will write to {email}.</p>;

  return (
    <form onSubmit={submit} noValidate>
      <label>
        Email:{" "}
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={tried && error !== ""}
        />
      </label>{" "}
      <button>Send</button>
      {tried && error && <p role="alert">{error}</p>}
    </form>
  );
}
```

Three details:

- Without `event.preventDefault()` the browser loads the page again, and everything in the state is gone.
- `error` is **calculated** and not stored. It is always right, whatever happens to `email`.
- The message only appears after the first attempt. Nobody likes to be told off while still typing.

`role="alert"` causes screen readers to read the message aloud. And as always: checking in the browser is a service to the user. The server must check everything again.

## Controlled or not? {#uncontrolled}

You do not need state for every field. If you are only interested in the values when sending, leave them to the browser and read them with `FormData`:

```jsx title="form-data.jsx" runnable
import { useState } from "react";

function App() {
  const [guests, setGuests] = useState([]);

  function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setGuests([...guests, data.get("guest")]);
    event.currentTarget.reset();
  }

  return (
    <form onSubmit={submit}>
      <input name="guest" aria-label="Guest" required /> <button>Invite</button>
      <p>Guests: {guests.join(", ") || "none yet"}</p>
    </form>
  );
}
```

| Controlled                                            | Uncontrolled                              |
| ----------------------------------------------------- | ----------------------------------------- |
| `value` and `onChange`                                | `name` and perhaps `defaultValue`         |
| You react while somebody is typing                    | You only need the values at the end       |
| Search, character counter, dependent fields           | Simple forms with many fields             |

Do not mix them: one field has either `value` or `defaultValue`.

## Common mistakes {#mistakes}

:::mistake[value without onChange]
The field then always shows the same state, and it is impossible to type. React warns about it in the console.
:::

:::mistake[undefined as the initial value]
`useState()` with `value={name}` begins uncontrolled and becomes controlled with the first key press. React warns. Begin with `""`.
:::

:::mistake[Buttons that send by accident]
Within a form, every `<button>` is a submit button. If it is to do something else, write `type="button"`.
:::

:::mistake[Fields without a label]
A `placeholder` disappears while typing and is not a label. Use `<label>`: screen readers need it, and a click on it selects the field.
:::

## Practice {#practice}

The tests type and click like a person, and they find fields by their label.

::exercise{slug="react-signup-form"}

::exercise{slug="react-predict-bubbling"}

::exercise{slug="react-fix-search"}

::exercise{slug="react-complete-form"}

::exercise{slug="react-field-facts"}

::exercise{slug="react-todo-app"}

## Check your knowledge {#check}

::knowledge-check
