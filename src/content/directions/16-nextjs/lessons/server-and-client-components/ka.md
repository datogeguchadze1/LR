---
title: Server და Client Component-ები
summary: Next.js-ში ზოგი კომპონენტი მხოლოდ სერვერზე სრულდება, ზოგი კი ბრაუზერშიც. ამ გაკვეთილში ნახავ, რომელი რისთვის გამოდგება, სად გადის მათ შორის საზღვარი, რას შეუძლია მისი გადაკვეთა და როგორ დატოვო საიდუმლოებები სერვერზე.
objectives:
  - გადაწყვეტა, კომპონენტი სერვერს ეკუთვნის თუ კლიენტს
  - საზღვრის გავლება "use client"-ით ხეში რაც შეიძლება ღრმად
  - იმის ცოდნა, რომელ props-ს შეუძლია საზღვრის გადაკვეთა
  - სერვერის შიგთავსის ჩადგმა Client Component-ში და საიდუმლოებების დაცვა
---

## ორი ადგილი შენი კოდისთვის {#why}

მარტო React-ით ყველა კომპონენტი ბრაუზერში სრულდება. ამიტომ ბრაუზერმა მათი მთელი კოდი უნდა ჩატვირთოს, ბაზის წაკითხვა კი არ შეუძლია, რადგან პაროლს ყველა დაინახავდა. Next.js ამას აბრუნებს: კომპონენტები თავდაპირველად **სერვერზე** სრულდება და ბრაუზერში მხოლოდ ის მიდის, რამაც დაჭერასა და კრეფაზე უნდა მოახდინოს რეაგირება.

:::beginner
წარმოიდგინე რესტორანი. **სამზარეულო** სერვერია: იქ მარაგი და საიდუმლო რეცეპტებია, სტუმრები კი შიგნით არ შედიან. **მაგიდა** ბრაუზერია: აქ სტუმარს თავად შეუძლია მოქმედება, მაგალითად, სამარილით. სამზარეულო მზა თეფშებს აგზავნის. მაცივარს არ აგზავნის.

```jsx title="kitchen.jsx" runnable
// app/page.jsx
import Salt from "./salt";

const recipe = { name: "Khachapuri", secret: "a pinch of nutmeg" };

export default function Page() {
  console.log("cooking", recipe.secret);
  return (
    <main>
      <h1>{recipe.name}</h1>
      <Salt />
    </main>
  );
}

// app/salt.jsx
"use client";

import { useState } from "react";

export default function Salt() {
  const [shakes, setShakes] = useState(0);
  return <button onClick={() => setShakes(shakes + 1)}>Salt: {shakes}</button>;
}
```

გაუშვი მაგალითი და შეხედე შედეგს. `[server]` აღნიშნავს იმას, რაც სერვერზე მოხდა. ბრაუზერი სათაურს იღებს, მაგრამ არც ცვლადს `recipe` და არც მასში ჩაწერილ საიდუმლოს.

- განსაკუთრებული ნიშნის გარეშე კომპონენტი **Server Component**-ია.
- ფაილის პირველ ხაზში `"use client"` მას **Client Component**-ად აქცევს. მხოლოდ იქ მუშაობს `useState`, `useEffect` და `onClick`.
:::

:::deep

## რა გადადის ქსელში? {#under-the-hood}

სერვერი Server Component-ებს კოდად კი არა, **შედეგად** აგზავნის: ელემენტების აღწერად, რომელსაც RSC payload ჰქვია. Client Component-ების ადგილას მასში JavaScript ფაილზე მიმთითებელი ადგილის დამჭერი და props წერია. ორივეს ერთად ბრაუზერში React აწყობს.

პირველი შესვლისას სერვერი Client Component-ებსაც ერთხელ არენდერებს, რომ მზა HTML გააგზავნოს. ანუ "client" ნიშნავს: ბრაუზერში**ც**. ამიტომ კოდი, რომელიც რენდერისას `window`-ს იყენებს, სერვერზე ვარდება. ჩასვი ის ეფექტში ან დამმუშავებელში, რადგან ისინი მხოლოდ ბრაუზერში სრულდება.

## ორი მოდულების სამყარო {#graphs}

`"use client"` ორ სამყაროს შორის **საზღვარს** ავლებს. ყველაფერი, რასაც Client Component აიმპორტებს, კლიენტს ეკუთვნის, საკუთარი ნიშნის გარეშეც. ფაილი, რომელსაც ორივე მხარე აიმპორტებს, მაგალითად `lib/format.js`, ორჯერ არსებობს, თითო სამყაროში თითო. ამიტომ მასში მყოფი ცვლადი სერვერსა და ბრაუზერს შორის საერთო არ არის.
:::

## რომელი რისთვის? {#which}

| რა გჭირდება                                   | სახე   |
| --------------------------------------------- | ------ |
| `useState`, `useEffect` და მსგავსი hook-ები   | Client |
| `onClick`, `onChange` და სხვა დამმუშავებლები  | Client |
| `localStorage`, `window`, მდებარეობა          | Client |
| მონაცემები ბაზიდან ან ფაილიდან                | Server |
| გასაღებები და პაროლები                        | Server |
| მხოლოდ ჩვენება, ტექსტები და განლაგება         | Server |

დაიწყე სერვერით. Client Component მხოლოდ მაშინ გჭირდება, როცა პირველი სამი სტრიქონიდან რამეა საჭირო.

## საზღვარი რაც შეიძლება ღრმად {#deep}

თუ ბევრტექსტიან გვერდზე მოწონების ერთადერთი ღილაკია, `"use client"`-ით **გვერდი** კი არა, მხოლოდ **ღილაკი** მონიშნე. თორემ მთელი გვერდი და ყველაფერი, რასაც ის აიმპორტებს, ბრაუზერში გადადის, მონაცემებს კი მასში პირდაპირ ვეღარ წაიკითხავ.

```jsx title="border.jsx" runnable
// app/page.jsx
import LikeButton from "./like-button";
import { findArticle } from "@/lib/articles";

export default async function Page() {
  const article = await findArticle(1);
  return (
    <article>
      <h1>{article.title}</h1>
      <p>{article.text}</p>
      <LikeButton initialLikes={article.likes} />
    </article>
  );
}

// app/like-button.jsx
"use client";

import { useState } from "react";

export default function LikeButton({ initialLikes }) {
  const [likes, setLikes] = useState(initialLikes);
  return <button onClick={() => setLikes(likes + 1)}>Likes: {likes}</button>;
}

// lib/articles.js
const articles = [{ id: 1, title: "Tea from Guria", text: "Grown by hand...", likes: 12 }];

export async function findArticle(id) {
  return articles.find((article) => article.id === id);
}
```

გვერდი მონაცემებს კითხულობს და მხოლოდ ერთ რიცხვს გადასცემს.

## რას შეუძლია საზღვრის გადაკვეთა {#props}

Server Component-იდან Client Component-ში props ქსელით მოგზაურობს. ამიტომ ის ტექსტად უნდა იქცეს და შემდეგ უკან აღდგეს. ეს მუშაობს ტექსტებზე, რიცხვებზე, ლოგიკურ მნიშვნელობებზე, `null`-ზე, მასივებზე, მარტივ ობიექტებზე, `Date`-ზე, `Map`-ზე, `Set`-სა და promise-ებზე. **არ** მუშაობს:

- **ფუნქციებზე**, მაგალითად `format={(x) => x + " €"}`. გამონაკლისია Server Action-ები, რომლებსაც მოგვიანებით გაიცნობ.
- **შენი კლასების ობიექტებზე**.

```jsx title="border-error.jsx"
// Server Component: both lines fail
<Price format={(value) => `${value} €`} />
<button onClick={() => alert("hi")}>Hi</button>
```

მეორე ხაზიც ვარდება, რადგან დამმუშავებელი ბრაუზერში უნდა სრულდებოდეს. ფუნქციის ნაცვლად გადაეცი მარტივი მნიშვნელობა, მაგალითად `currency="EUR"`, დაფორმატება კი Client Component-ს მიანდე.

და გაითვალისწინე: რასაც გადასცემ, სტუმრისთვის **ხილულია**, მაშინაც, როცა გვერდზე არ ჩანს. არასდროს გადასცე ბაზიდან მთელი `user`, გადაეცი მხოლოდ საჭირო ველები.

## სერვერის შიგთავსი Client Component-ში {#children}

Client Component-ს Server Component-ის იმპორტი არ შეუძლია. მაგრამ შეუძლია მზა სერვერის შიგთავსი **მიიღოს**, `children`-ად ან სხვა prop-ად:

```jsx title="children.jsx" runnable
// app/page.jsx
import Panel from "./panel";
import Reviews from "./reviews";

export default function Page() {
  return (
    <Panel title="Reviews">
      <Reviews />
    </Panel>
  );
}

// app/panel.jsx
"use client";

import { useState } from "react";

export default function Panel({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{title}</button>
      {open && children}
    </section>
  );
}

// app/reviews.jsx
export default async function Reviews() {
  console.log("reading reviews from the database");
  return <p>★★★★★ Wonderful tea!</p>;
}
```

`Panel` მხოლოდ იმას წყვეტს, ჩანს **თუ არა** მისი შიგთავსი. რა არის ის, არ იცის. `Reviews` სერვერზე ერთხელ სრულდება და გახსნა-დახურვა მას არ იმეორებს.

ასევე აწვდი კონტექსტს მთელ აპლიკაციას: Client Component `ThemeProvider`-ით, რომელსაც `children` აქვს და რომელსაც root layout გვერდს შემოავლებს. თავად Server Component-ებს კონტექსტის წაკითხვა არ შეუძლია.

## საიდუმლოებების დაცვა {#server-only}

ადვილად ხდება: ვიღაც ბაზის მოთხოვნიან ფაილს Client Component-ში აიმპორტებს. ერთი ხაზით ამას აწყობის შეცდომად აქცევ:

```js title="lib/orders.js"
import "server-only";

export async function getOrders() {
  return query("select * from orders", process.env.DATABASE_URL);
}
```

გარემოს ცვლადებიც დაცულია. ბრაუზერამდე მხოლოდ ისინი აღწევს, რომელთა სახელიც `NEXT_PUBLIC_`-ით იწყება. ყველა სხვა იქ ცარიელია.

## ხშირი შეცდომები {#mistakes}

:::mistake["use client" ყველგან]
მაშინ Next.js-ის უპირატესობებს თმობ: ბრაუზერმა ყველაფერი უნდა ჩატვირთოს, მონაცემებს კი შემოვლითი გზა სჭირდება. მონიშნე მხოლოდ ის, რაც ინტერაქტიულია.
:::

:::mistake["use client" იმპორტების ქვემოთ]
დირექტივა ფაილის **პირველი** ხაზი უნდა იყოს. უფრო ქვემოთ ის ჩვეულებრივი ტექსტია და არაფერს აკეთებს.
:::

:::mistake[window რენდერისას]
Client Component-ში `const width = window.innerWidth` სერვერზე ვარდება, სადაც პირველი HTML იქმნება. წაიკითხე ის ეფექტში.
:::

:::mistake[მთელი ჩანაწერის გადაცემა]
`<Profile user={user} />` ბრაუზერში ყველა სვეტს აგზავნის, პაროლის ჰეშის ჩათვლით. ამოარჩიე: `<Profile name={user.name} />`.
:::

## პრაქტიკა {#practice}

სერვერიდან მოსული შედეგი `[server]`-ით არის აღნიშნული.

::exercise{slug="next-like-button"}

::exercise{slug="next-predict-environment"}

::exercise{slug="next-fix-border"}

::exercise{slug="next-complete-border"}

::exercise{slug="next-server-or-client"}

::exercise{slug="next-server-inside-client"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
