---
title: Server Actions
summary: With Server Actions a form calls a function on the server directly, without an API of your own in between. This lesson shows how to save data, refresh the page, return messages about wrong input, and why every action has to check who is calling it.
objectives:
  - Write a Server Action and connect it to a form
  - Show the changed data with refresh, revalidatePath or redirect
  - Check input and return errors with useActionState
  - Protect actions like public addresses
---

## From reading to writing {#why}

So far your pages have only read data. Writing used to take many steps: a form with `onSubmit`, `preventDefault`, a `fetch` to an address, a function there that unpacks the request, and finally updating the page by hand. With a **Server Action** you write just the function. Next.js takes care of the way there.

:::beginner
Think of the pneumatic post in an old bank. The customer puts a form into a tube, and it lands at the right desk. Nobody has to know the way through the pipes. The form on the page is the tube, and the action is the desk.

```jsx title="notes.jsx" runnable
// app/page.jsx
import { refresh } from "next/cache";
import { notes } from "@/lib/notes";

export default function Page() {
  async function addNote(formData) {
    "use server";
    notes.push(formData.get("text"));
    refresh();
  }

  return (
    <main>
      <form action={addNote}>
        <input name="text" aria-label="Note" required /> <button>Save</button>
      </form>
      <ul>
        {notes.map((note, index) => (
          <li key={index}>{note}</li>
        ))}
      </ul>
    </main>
  );
}

// lib/notes.js
export const notes = ["Buy tea"]; // stands for the database
```

1. `"use server"` in the first line of the function makes it an action. It must be `async`.
2. `<form action={addNote}>` connects it to the form. The action receives all the fields that have a `name` as `formData`.
3. `refresh()` has the page rendered again on the server, so that the new note appears.

The page has no state and is not a Client Component. The form even works before the JavaScript has been loaded.
:::

:::deep

## What is sent to the browser? {#under-the-hood}

The function itself stays on the server. The browser receives only an encrypted **number** for it. On sending, the router makes a `POST` request to the current address with this number and the arguments. Next.js runs the function and sends back **one** answer that contains two things: the return value and the newly rendered page.

Two consequences follow. Arguments and return values have to be sent over the network, so the same rules apply as for props at the border. And actions run **one after the other**: if somebody clicks three times, the second waits for the first. So actions are for changing and not for loading many things at once.

## Faster than the server {#optimistic}

With `useOptimistic` you show the result before the server has answered. React uses the assumed value while the action is running and then replaces it with the real one. If the action fails, the old value returns by itself:

```jsx
"use client";

const [shown, addOptimistic] = useOptimistic(messages, (list, text) => [...list, text]);

async function send(formData) {
  addOptimistic(formData.get("text"));
  await saveMessage(formData);
}
```

This is suitable for a like or a chat message, but not for a payment.
:::

## Actions in a file of their own {#files}

If several components need an action, or a Client Component, put it into a file with `"use server"` in the **first line**. Then every exported function in it is an action:

```jsx title="delete.jsx" runnable
// app/page.jsx
import { items } from "@/lib/items";
import { removeItem } from "./actions";

export default function Page() {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>
          {item.name}
          <form action={removeItem.bind(null, item.id)} style={{ display: "inline" }}>
            {" "}
            <button>Delete</button>
          </form>
        </li>
      ))}
    </ul>
  );
}

// app/actions.js
"use server";

import { refresh } from "next/cache";
import { items } from "@/lib/items";

export async function removeItem(id) {
  const index = items.findIndex((item) => item.id === id);
  if (index >= 0) items.splice(index, 1);
  refresh();
}

// lib/items.js
export const items = [
  { id: 1, name: "Tea" },
  { id: 2, name: "Cake" },
];
```

`removeItem.bind(null, item.id)` gives the action its first argument in advance. The form data would follow as the second one. The alternative is a hidden field, `<input type="hidden" name="id" value={item.id} />`.

## What should happen afterwards? {#after}

| Call                        | Effect                                                              |
| --------------------------- | ------------------------------------------------------------------- |
| `refresh()`                 | Renders the current page again                                      |
| `revalidatePath("/notes")`  | Also throws away what was cached for this address                   |
| `updateTag("notes")`        | Throws away cached data with this tag, see the lesson on caching    |
| `redirect("/notes/7")`      | Leads to another page                                               |

`redirect` comes from `next/navigation` and works by **throwing** a special error. So nothing after it is carried out, and it must not be inside a `try` whose `catch` swallows everything. Put it at the very end.

## Checking input {#validation}

Attributes such as `required` are a help for honest visitors. Anybody can circumvent them. So the action checks again, and **returns** what is wrong. `useActionState` from React stores this answer:

```jsx title="validation.jsx" runnable
// app/page.jsx
import TicketForm from "./ticket-form";

export default function Page() {
  return (
    <main>
      <h1>Tickets</h1>
      <TicketForm />
    </main>
  );
}

// app/ticket-form.jsx
"use client";

import { useActionState } from "react";
import { orderTickets } from "./actions";

export default function TicketForm() {
  const [state, action, pending] = useActionState(orderTickets, {});

  return (
    <form action={action}>
      <label>
        How many? <input name="count" defaultValue={state.count} />
      </label>{" "}
      <button disabled={pending}>{pending ? "Ordering..." : "Order"}</button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}

// app/actions.js
"use server";

export async function orderTickets(previousState, formData) {
  const text = String(formData.get("count") ?? "");
  const count = Number(text);

  if (!Number.isInteger(count) || count < 1 || count > 10) {
    return { error: "Please enter a number from 1 to 10", count: text };
  }

  await new Promise((resolve) => setTimeout(resolve, 700)); // saving
  return { success: `${count} tickets are reserved` };
}
```

- With `useActionState` the action receives the **previous state** as its first argument. The form data move to the second place.
- `pending` is true while the server is working. Lock the button then, so that nobody orders twice.
- After the action React empties the fields. So the action also returns what was typed in, and `defaultValue` puts it back.

Expected errors are **returned**. `throw` is for the unexpected and leads to `error.jsx`. For larger forms a library such as Zod describes the rules in one place.

## Every action is a public door {#security}

An action looks like a private function. In truth it can be reached by a `POST` request, by **anybody** who knows the number, with any arguments they like. A button that only administrators see protects nothing. So every action asks three questions:

```js title="app/actions.js"
"use server";

export async function deleteComment(id) {
  // 1. Who is calling?
  const user = await getCurrentUser();
  if (!user) return { error: "Please log in" };

  // 2. May this person do it?
  const comment = await findComment(id);
  if (!comment || comment.authorId !== user.id) return { error: "Not allowed" };

  // 3. Is the input valid? (here: id has been found)
  await removeComment(id);
  refresh();
}
```

And never believe the form what you know better yourself. The price of a product is in the database. If it comes from a hidden field, somebody will buy a car for one euro.

## Common mistakes {#mistakes}

:::mistake[Forgetting to refresh]
The data are saved, but the page shows the old state, and the visitor sends again. End with `refresh()`, `revalidatePath()` or `redirect()`.
:::

:::mistake[redirect inside try]
`try { ...; redirect("/done"); } catch { return { error: "Failed" }; }` catches the redirection as an error. Put `redirect` after the `try`.
:::

:::mistake[The wrong order of the arguments]
With `useActionState` the action is called with `(previousState, formData)`. Whoever writes only `formData` calls `get` on the state.
:::

:::mistake[Checks only in the interface]
Hiding a button is not a check. The action itself must ask who is calling.
:::

## Practice {#practice}

The tests fill in your forms. Some also call an action directly, as an attacker would.

::exercise{slug="next-guestbook"}

::exercise{slug="next-predict-redirect"}

::exercise{slug="next-fix-order"}

::exercise{slug="next-complete-action"}

::exercise{slug="next-action-facts"}

::exercise{slug="next-registration"}

## Check your knowledge {#check}

::knowledge-check
