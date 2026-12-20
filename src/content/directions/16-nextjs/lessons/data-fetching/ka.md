---
title: მონაცემების მიღება
summary: Server Component-ს თავის მონაცემებს უბრალოდ await-ით შეუძლია დაელოდოს. ამ გაკვეთილში ნახავ, როგორ ჩატვირთო მონაცემები ასე, როგორ დაიწყო რამდენიმე მოთხოვნა ერთდროულად, როგორ აჩვენო გვერდის სწრაფი ნაწილები ნელებზე ადრე და რა ხდება, როცა რაღაც ჩავარდება.
objectives:
  - მონაცემების ჩატვირთვა ასინქრონულ Server Component-ებში
  - ჩანჩქერების ამოცნობა და მოთხოვნების პარალელურად დაწყება
  - ნელი ნაწილების გაგზავნა მოგვიანებით Suspense-ითა და loading ფაილებით
  - შეცდომების დაჭერა error ფაილებით და მეორე მცდელობის შეთავაზება
---

## მონაცემები useEffect-ის გარეშე {#why}

React-ის გაკვეთილებში მონაცემებს ეფექტში ტვირთავდი: ჯერ ცარიელი გვერდი ჩნდებოდა, მერე JavaScript იტვირთებოდა, მერე მოთხოვნა იგზავნებოდა და მხოლოდ ამის შემდეგ ჩანდა რამე. გჭირდებოდა state ლოდინისა და შეცდომებისთვის და დაცვა დაგვიანებული პასუხებისგან. Server Component-ში ეს ყველაფერი ქრება. ის სერვერზე, ბაზასთან ახლოს მყოფი ფუნქციაა და შეუძლია უბრალოდ **დაელოდოს**.

:::beginner
წარმოიდგინე, რომ ამანათს უკვეთავ. `useEffect`-ით ჯერ ცარიელი ყუთი მოდის წარწერით: "შიგთავსი, გთხოვთ, ახლა თავად შეუკვეთოთ." Server Component-ით კი ამანათი გაგზავნამდე იფუთება.

```jsx title="orders.jsx" runnable
// app/page.jsx
import { getOrders } from "@/lib/db";

export default async function Page() {
  const orders = await getOrders();

  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>
          {order.item}: {order.price} €
        </li>
      ))}
    </ul>
  );
}

// lib/db.js
export async function getOrders() {
  await new Promise((resolve) => setTimeout(resolve, 300)); // the database
  return [
    { id: 1, item: "Tea", price: 4 },
    { id: 2, item: "Cake", price: 7 },
  ];
}
```

კომპონენტი `async`-ია, მონაცემები კი ჩვეულებრივ ცვლადშია. არც state, არც ეფექტი. ეს მხოლოდ Server Component-ებს შეუძლია.
:::

:::deep

## Streaming {#under-the-hood}

სერვერი HTML-ს ნაწილ-ნაწილ აგზავნის **ერთი** კავშირით, რომელიც ღია რჩება. ჯერ ყველაფერი მოდის, რაც მზადაა, ჯერ კიდევ მომლოდინე ადგილებზე კი დროებითი შიგთავსით. როგორც კი რომელიმე ნაწილი დასრულდება, ისიც მოჰყვება პაწაწინა სკრიპტთან ერთად, რომელიც მას სწორ ადგილას სვამს.

აქედან ერთი შედეგი გამოდის: სტატუსის კოდი სულ დასაწყისში იგზავნება. თუ `notFound()` მხოლოდ მაშინ გამოიძახება, როცა გვერდის ნაწილი უკვე გაგზავნილია, სტატუსი 200 რჩება. ამიტომ ის, რაც გვერდის არსებობას წყვეტს, პირველ `<Suspense>`-**მდე** შეამოწმე.

## ორჯერ ვითხოვთ, ერთხელ ვტვირთავთ {#memo}

თუ შესული მომხმარებელი თავსაც სჭირდება და გვერდსაც, თითოეულს შეუძლია მონაცემები თავისთვის ჩატვირთოს. ერთი და იმავე მისამართის `fetch` მოთხოვნები გვერდის ერთ ნახვაზე მხოლოდ ერთხელ იგზავნება. ბაზებისთვის იმავეს React-ის `cache` აკეთებს:

```js title="lib/user.js"
import { cache } from "react";

export const getUser = cache(async (id) => db.users.find(id));
```

ეს მეხსიერება მხოლოდ **ერთ** მოთხოვნაზე მოქმედებს. შემდეგი სტუმარი ცარიელით იწყებს. ნუ აურევ მას რამდენიმე მოთხოვნის საერთო ქეშში, რომელიც ერთ-ერთი მომდევნო გაკვეთილის თემაა.

## Promise-ის გადაცემა {#use}

Server Component-ს შეუძლია მოთხოვნა ლოდინის გარეშეც დაიწყოს და **promise** Client Component-ს გადასცეს. ის მას React-ის `use(promise)`-ით კითხულობს, `<Suspense>` კი ამასობაში სხვა რამეს აჩვენებს. ეს გამოსადეგია, თუ მონაცემები ინტერაქტიულ კომპონენტებს სჭირდება.
:::

## სხვა სერვისიდან {#fetch}

თუ მონაცემები ინტერნეტის სერვისიდან მოდის, `fetch` ჩვეულებრივ გამოიყენე. შეამოწმე `ok`, რადგან 404 ან 500 სტატუსზე `fetch` არ ვარდება:

```jsx title="app/rates/page.jsx"
export default async function Rates() {
  const response = await fetch("https://api.example.com/rates");
  if (!response.ok) throw new Error("The rates cannot be loaded");
  const rates = await response.json();

  return <p>1 € = {rates.gel} ₾</p>;
}
```

შენს საკუთარ ბაზას არც `fetch` სჭირდება და არც შემოვლითი გზა შენივე აპლიკაციის მისამართით. ფუნქცია პირდაპირ გამოიძახე: უკვე სერვერზე ხარ.

## ჩანჩქერები {#waterfall}

ყოველი `await` ელოდება, სანამ წინა დასრულდება. თუ ორი მოთხოვნა ერთმანეთზე არ არის დამოკიდებული, ეს დროის კარგვაა:

```jsx title="waterfall.jsx" runnable
// app/page.jsx
import { getAlbums, getArtist } from "@/lib/music";

export default async function Page() {
  // One after the other: 800 ms
  // const artist = await getArtist();
  // const albums = await getAlbums();

  // At the same time: 400 ms
  const [artist, albums] = await Promise.all([getArtist(), getAlbums()]);

  return (
    <p>
      {artist}: {albums.join(", ")}
    </p>
  );
}

// lib/music.js
async function slow(name, value) {
  console.log("start", name);
  await new Promise((resolve) => setTimeout(resolve, 400));
  console.log("end", name);
  return value;
}

export const getArtist = () => slow("artist", "Hamlet Gonashvili");
export const getAlbums = () => slow("albums", ["Orovela", "Georgian Voices"]);
```

შედეგიდან ჩანს, რომ ორივე იწყება, სანამ რომელიმე დამთავრდება. კომენტარებში ჩაწერილი ვარიანტით "start albums" მხოლოდ "end artist"-ის შემდეგ გამოჩნდებოდა. ამას **ჩანჩქერი** (waterfall) ჰქვია. `Promise.all`-ით ორივე ერთდროულად იწყება და მხოლოდ უფრო ნელს ელოდები.

თუ მეორე მოთხოვნას პირველის შედეგი სჭირდება, მაგალითად მომღერლის ნომერი, მაშინ ლოდინი სწორია.

## ჯერ სწრაფი ნაწილები {#suspense}

`Promise.all` ვერ გვშველის, თუ ერთი ნაწილი უბრალოდ ნელია. მაშინ მთელი გვერდი მას ელოდება. `<Suspense>`-ით მას გამოყოფ: დანარჩენი მაშინვე ჩანს, ნელი ნაწილი კი მოჰყვება.

```jsx title="suspense.jsx" runnable
// app/page.jsx
import { Suspense } from "react";

export default function Page() {
  return (
    <main>
      <h1>Green tea</h1>
      <p>From the hills of Guria</p>
      <Suspense fallback={<p>Loading reviews...</p>}>
        <Reviews />
      </Suspense>
    </main>
  );
}

async function Reviews() {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return <p>★★★★★ Wonderful!</p>;
}
```

ამისთვის ლოდინი საზღვრის **შიგნით**, ცალკე კომპონენტში უნდა ხდებოდეს. თავად `Page`-ს რომ დაეწერა `await getReviews()`, მთელი გვერდი დაელოდებოდა და `<Suspense>`-ს საქმე აღარ ექნებოდა.

## loading.jsx: საზღვარი გვერდის გარშემო {#loading}

თუ გვერდის მთელი შიგთავსი უნდა დაელოდოს, გვერდით ფაილი `loading.jsx` დაუდე. Next.js მაშინ გვერდს `<Suspense>`-ს თავად შემოავლებს:

```jsx title="loading.jsx" runnable
// app/layout.jsx
import Link from "next/link";

export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <Link href="/">Home</Link> | <Link href="/stats">Statistics</Link>
        {children}
      </body>
    </html>
  );
}

// app/page.jsx
export default function Home() {
  return <h1>Home</h1>;
}

// app/stats/loading.jsx
export default function Loading() {
  return <p>Counting...</p>;
}

// app/stats/page.jsx
export default async function Stats() {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  return <h1>1204 visitors</h1>;
}
```

დააჭირე `Statistics`-ს: დაჭერა **მაშინვე** მოქმედებს, თუმცა მონაცემებს დრო სჭირდება. layout გამოსაყენებელი რჩება. კარგი დროებითი შიგთავსი დაახლოებით მომავალი შიგთავსის ზომისაა, რომ არაფერი ახტეს.

## როცა რაღაც ჩავარდება {#errors}

თუ Server Component შეცდომას ისვრის, მას უახლოესი `error.jsx` იჭერს. მის ზემოთ მდებარე layout რჩება. ფაილი Client Component უნდა იყოს და იღებს შეცდომასა და ფუნქციას `retry`, რომელიც ამ ნაწილს სერვერზე თავიდან არენდერებს:

```jsx title="error.jsx" runnable
// app/page.jsx
let attempts = 0;

export default async function Page() {
  attempts += 1;
  if (attempts % 2 === 1) throw new Error("The database is asleep"); // error on purpose
  return <h1>Success at attempt {attempts}</h1>;
}

// app/error.jsx
"use client";

export default function ErrorPage({ error, retry }) {
  return (
    <div role="alert">
      <p>Sorry, that did not work: {error.message}</p>
      <button onClick={() => retry()}>Try again</button>
    </div>
  );
}
```

production-ში Next.js სერვერის შეცდომების ტექსტს **არ** აჩვენებს, რადგან მასში საიდუმლო შეიძლება ეწეროს. სტუმარი ზოგად შეტყობინებასა და ნომერს იღებს, დეტალებს კი ამ ნომრით სერვერის ჟურნალში პოულობ. ამიტომ სტუმრებისთვის საკუთარი ტექსტი დაწერე.

ერთმანეთისგან ორი სახის პრობლემა განასხვავე:

| პრობლემა                                       | გადაწყვეტა                              |
| ---------------------------------------------- | --------------------------------------- |
| **მოსალოდნელი**: პროდუქტი არ არსებობს          | `notFound()`                            |
| **მოსალოდნელი**: ძებნას შედეგი არ აქვს         | ჩვეულებრივი შეტყობინება `if`-ით         |
| **მოულოდნელი**: ბაზა არ პასუხობს               | `throw`, რომელსაც `error.jsx` იჭერს     |

## ხშირი შეცდომები {#mistakes}

:::mistake[await Suspense-ის გვერდით]
გვერდში დაწერილი `const reviews = await getReviews()` მთელ გვერდს აჩერებს, ქვემოთ `<Suspense>` რომც იყოს. `await` საზღვრის შიგნით მდგომ კომპონენტში გადაიტანე.
:::

:::mistake[ასინქრონული Client Component]
`async` მხოლოდ Server Component შეიძლება იყოს. თუ მონაცემები Client Component-ს სჭირდება, props-ად გადაეცი.
:::

:::mistake[საკუთარი აპლიკაციის fetch-ით დაკითხვა]
Server Component-ში `fetch("http://localhost:3000/api/orders")` ქსელში შემოვლითი გზაა. დააიმპორტე ფუნქცია, რომელიც მონაცემებს კითხულობს.
:::

:::mistake[error.jsx "use client"-ის გარეშე]
შეცდომის საზღვრები Client Component-ებია, რადგან ბრაუზერში უნდა იმოქმედონ. ამ შეცდომას Next.js აწყობისას გატყობინებს.
:::

## პრაქტიკა {#practice}

ტესტები გვერდს მაშინაც უყურებს, როცა ის ჯერ კიდევ ელოდება, და ამის შემდეგაც.

::exercise{slug="next-orders-page"}

::exercise{slug="next-predict-parallel"}

::exercise{slug="next-fix-waterfall"}

::exercise{slug="next-complete-streaming"}

::exercise{slug="next-where-to-load"}

::exercise{slug="next-dashboard"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
