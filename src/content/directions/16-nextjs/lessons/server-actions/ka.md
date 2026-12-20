---
title: Server Action-ები
summary: Server Action-ით ფორმა სერვერზე ფუნქციას პირდაპირ იძახებს, შუაში საკუთარი API-ის გარეშე. ამ გაკვეთილში ნახავ, როგორ შეინახო მონაცემები, განაახლო გვერდი, დააბრუნო შეტყობინებები არასწორ შეყვანაზე და რატომ უნდა შეამოწმოს ყოველმა action-მა, ვინ იძახებს მას.
objectives:
  - Server Action-ის დაწერა და ფორმასთან დაკავშირება
  - შეცვლილი მონაცემების ჩვენება refresh-ით, revalidatePath-ით ან redirect-ით
  - შეყვანილის შემოწმება და შეცდომების დაბრუნება useActionState-ით
  - action-ების დაცვა, როგორც საჯარო მისამართებისა
---

## წაკითხვიდან ჩაწერამდე {#why}

აქამდე შენი გვერდები მონაცემებს მხოლოდ კითხულობდა. ჩაწერას ბევრი ნაბიჯი სჭირდებოდა: ფორმა `onSubmit`-ით, `preventDefault`, `fetch` რომელიღაც მისამართზე, იქ ფუნქცია, რომელიც მოთხოვნას ხსნის, და ბოლოს გვერდის ხელით განახლება. **Server Action**-ით მხოლოდ ფუნქციას წერ. გზაზე Next.js ზრუნავს.

:::beginner
წარმოიდგინე ძველი ბანკის პნევმატური ფოსტა. კლიენტი ბლანკს მილში დებს და ის სწორ მაგიდასთან ხვდება. მილების გზა არავინ უნდა იცოდეს. გვერდის ფორმა ეს მილია, action კი მაგიდა.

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

1. ფუნქციის პირველ ხაზში `"use server"` მას action-ად აქცევს. ის `async` უნდა იყოს.
2. `<form action={addNote}>` მას ფორმასთან აკავშირებს. action ყველა ველს, რომელსაც `name` აქვს, `formData`-დ იღებს.
3. `refresh()` გვერდს სერვერზე თავიდან არენდერებს, რომ ახალი ჩანაწერი გამოჩნდეს.

გვერდს state არ აქვს და Client Component არ არის. ფორმა JavaScript-ის ჩატვირთვამდეც კი მუშაობს.
:::

:::deep

## რა ეგზავნება ბრაუზერს? {#under-the-hood}

თავად ფუნქცია სერვერზე რჩება. ბრაუზერი მხოლოდ მის დაშიფრულ **ნომერს** იღებს. გაგზავნისას router მიმდინარე მისამართზე `POST` მოთხოვნას აგზავნის ამ ნომრითა და არგუმენტებით. Next.js ფუნქციას ასრულებს და **ერთ** პასუხს აბრუნებს, რომელშიც ორი რამაა: დაბრუნებული მნიშვნელობა და თავიდან დარენდერებული გვერდი.

აქედან ორი შედეგი გამოდის. არგუმენტები და დაბრუნებული მნიშვნელობები ქსელით იგზავნება, ამიტომ იგივე წესები მოქმედებს, რაც საზღვარზე props-ისთვის. გარდა ამისა, action-ები **ერთმანეთის მიყოლებით** სრულდება: თუ ვინმე სამჯერ დააჭერს, მეორე პირველს ელოდება. ამიტომ action-ები ცვლილებებისთვისაა და არა ბევრი რამის ერთდროულად ჩასატვირთად.

## სერვერზე სწრაფად {#optimistic}

`useOptimistic`-ით შედეგს მანამდე აჩვენებ, სანამ სერვერი გიპასუხებს. React ნავარაუდევ მნიშვნელობას იყენებს, სანამ action მუშაობს, შემდეგ კი ნამდვილით ანაცვლებს. თუ action ჩავარდა, ძველი მნიშვნელობა თავისით ბრუნდება:

```jsx
"use client";

const [shown, addOptimistic] = useOptimistic(messages, (list, text) => [...list, text]);

async function send(formData) {
  addOptimistic(formData.get("text"));
  await saveMessage(formData);
}
```

ეს მოწონებას ან ჩატის შეტყობინებას უხდება, გადახდას კი არა.
:::

## Action-ები ცალკე ფაილში {#files}

თუ action რამდენიმე კომპონენტს ან Client Component-ს სჭირდება, ჩასვი ის ფაილში, რომლის **პირველ ხაზშიც** `"use server"` წერია. მაშინ მისი ყოველი დაექსპორტებული ფუნქცია action-ია:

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

`removeItem.bind(null, item.id)` action-ს პირველ არგუმენტს წინასწარ აძლევს. ფორმის მონაცემები მეორე არგუმენტად მოჰყვებოდა. ალტერნატივაა დამალული ველი, `<input type="hidden" name="id" value={item.id} />`.

## რა უნდა მოხდეს ამის შემდეგ? {#after}

| გამოძახება                 | შედეგი                                                              |
| -------------------------- | ------------------------------------------------------------------- |
| `refresh()`                | მიმდინარე გვერდს თავიდან არენდერებს                                 |
| `revalidatePath("/notes")` | ამ მისამართისთვის დაქეშილსაც შლის                                   |
| `updateTag("notes")`       | ამ ტეგით დაქეშილ მონაცემებს შლის, იხილე ქეშირების გაკვეთილი         |
| `redirect("/notes/7")`     | სხვა გვერდზე გადაჰყავს                                              |

`redirect` მოდულიდან `next/navigation` მოდის და ისე მუშაობს, რომ განსაკუთრებულ შეცდომას **ისვრის**. ამიტომ მის შემდეგ აღარაფერი სრულდება და ის არ უნდა იდგეს `try`-ში, რომლის `catch` ყველაფერს ყლაპავს. ჩაწერე სულ ბოლოს.

## შეყვანილის შემოწმება {#validation}

`required`-ის მსგავსი ატრიბუტები პატიოსანი სტუმრების დახმარებაა. მათი გვერდის ავლა ნებისმიერს შეუძლია. ამიტომ action თავიდან ამოწმებს და **აბრუნებს**, რა არის არასწორი. ამ პასუხს React-ის `useActionState` ინახავს:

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

- `useActionState`-თან action პირველ არგუმენტად **წინა state-ს** იღებს. ფორმის მონაცემები მეორე ადგილზე გადადის.
- `pending` ჭეშმარიტია, სანამ სერვერი მუშაობს. ამ დროს ღილაკი ჩაკეტე, რომ არავინ შეუკვეთოს ორჯერ.
- action-ის შემდეგ React ველებს ასუფთავებს. ამიტომ action აკრეფილსაც აბრუნებს, `defaultValue` კი უკან სვამს.

მოსალოდნელი შეცდომები **ბრუნდება**. `throw` მოულოდნელისთვისაა და `error.jsx`-თან მიდის. დიდი ფორმებისთვის Zod-ის მსგავსი ბიბლიოთეკა წესებს ერთ ადგილას აღწერს.

## ყოველი action საჯარო კარია {#security}

action კერძო ფუნქციას ჰგავს. სინამდვილეში მას `POST` მოთხოვნით **ნებისმიერი** მისწვდება, ვინც ნომერი იცის, და ნებისმიერ არგუმენტს გადასცემს. ღილაკი, რომელსაც მხოლოდ ადმინისტრატორები ხედავენ, არაფერს იცავს. ამიტომ ყოველი action სამ კითხვას სვამს:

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

და არასდროს დაუჯერო ფორმას ის, რაც თავად უკეთ იცი. პროდუქტის ფასი ბაზაშია. თუ ის დამალული ველიდან მოდის, ვიღაც მანქანას ერთ ევროდ იყიდის.

## ხშირი შეცდომები {#mistakes}

:::mistake[განახლების დავიწყება]
მონაცემები შენახულია, გვერდი კი ძველს აჩვენებს და სტუმარი თავიდან აგზავნის. დაამთავრე `refresh()`-ით, `revalidatePath()`-ით ან `redirect()`-ით.
:::

:::mistake[redirect try-ის შიგნით]
`try { ...; redirect("/done"); } catch { return { error: "Failed" }; }` გადამისამართებას შეცდომად იჭერს. `redirect` `try`-ის შემდეგ ჩაწერე.
:::

:::mistake[არგუმენტების არასწორი რიგი]
`useActionState`-თან action ასე გამოიძახება: `(previousState, formData)`. ვინც მხოლოდ `formData`-ს წერს, `get`-ს state-ზე იძახებს.
:::

:::mistake[შემოწმება მხოლოდ ინტერფეისში]
ღილაკის დამალვა შემოწმება არ არის. თავად action-მა უნდა იკითხოს, ვინ იძახებს.
:::

## პრაქტიკა {#practice}

ტესტები შენს ფორმებს ავსებს. ზოგი action-ს პირდაპირაც იძახებს, როგორც თავდამსხმელი მოიქცეოდა.

::exercise{slug="next-guestbook"}

::exercise{slug="next-predict-redirect"}

::exercise{slug="next-fix-order"}

::exercise{slug="next-complete-action"}

::exercise{slug="next-action-facts"}

::exercise{slug="next-registration"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
