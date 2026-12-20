---
title: ავთენტიკაცია
summary: ვინ ზის ეკრანთან და რისი უფლება აქვს ამ ადამიანს? ამ გაკვეთილში ნახავ, როგორ შეიყვანო მომხმარებელი სესიის cookie-თი, როგორ დაიცვა გვერდები, action-ები და მისამართები და რატომ უნდა იდგეს გადამწყვეტი შემოწმება მონაცემებთან ახლოს.
objectives:
  - შესვლა და გამოსვლა Server Action-ებითა და სესიის cookie-თი
  - cookie-ების დაყენება უსაფრთხო პარამეტრებით
  - სესიის შემოწმება ერთ ადგილას, მონაცემებთან ახლოს
  - proxy-ის გამოყენება სწრაფი გადამისამართებისთვის მასზე დაყრდნობის გარეშე
---

## ორი კითხვა {#why}

აპლიკაციის დაცვა ორ სხვადასხვა კითხვაზე პასუხს ნიშნავს. **ავთენტიკაცია**: ვინ ხარ? **ავტორიზაცია**: გაქვს ამის უფლება? უსაფრთხოების ხვრელების უმეტესობა გაფუჭებული შესვლიდან კი არა, დავიწყებული მეორე კითხვიდან მოდის: ვიღაც სწორად შევიდა, მისამართში ნომერი 7-დან 8-ზე შეცვალა და სხვის ანგარიშს ხედავს.

:::beginner
წარმოიდგინე სასტუმრო. მიმღებში პასპორტს **ერთხელ** აჩვენებ. სანაცვლოდ გასაღების ბარათს იღებ. ამის შემდეგ მხოლოდ ბარათს აჩვენებ და ყოველი კარი თავად ამოწმებს, იღება თუ არა მისთვის. მეშვიდე ნომრის ბარათი მერვეს არ აღებს, თუმცა ნამდვილია.

- **შესვლა** მიმღებია: მოწმდება ელფოსტა და პაროლი.
- **სესია** სასტუმროს კომპიუტერის ჩანაწერია: ბარათი 4711 ნინოს ეკუთვნის.
- **Cookie** ბარათია. ბრაუზერი მას ყოველ მოთხოვნაზე თავისით აჩვენებს.
- ყოველი გვერდი და ყოველი action **კარია** და თავად უნდა შეხედოს.

```jsx title="session.jsx" runnable
// app/page.jsx
import { cookies } from "next/headers";
import { login, logout } from "./actions";
import { sessions } from "@/lib/sessions";

export default async function Page() {
  const token = (await cookies()).get("session")?.value;
  const user = sessions.get(token);

  if (!user) {
    return (
      <form action={login}>
        <input name="name" aria-label="Name" placeholder="Your name" required />{" "}
        <button>Check in</button>
      </form>
    );
  }
  return (
    <form action={logout}>
      Welcome, {user}! <button>Check out</button>
    </form>
  );
}

// app/actions.js
"use server";

import { cookies } from "next/headers";
import { sessions } from "@/lib/sessions";

export async function login(formData) {
  // A real login checks a password here.
  const token = crypto.getRandomValues(new Uint32Array(4)).join("-");
  sessions.set(token, formData.get("name"));
  (await cookies()).set("session", token, { httpOnly: true });
}

export async function logout() {
  const store = await cookies();
  sessions.delete(store.get("session")?.value);
  store.delete("session");
}

// lib/sessions.js
export const sessions = new Map(); // in reality a table in the database
```

action-ში cookie-ს დაყენება გვერდს თავისით არენდერებს თავიდან, ამიტომ `refresh()` საჭირო არ არის.
:::

:::deep

## სესია ბაზაში თუ cookie-ში? {#under-the-hood}

**ბაზის სესიის** დროს cookie-ში მხოლოდ შემთხვევითი ნომერია. სერვერი ყოველ მოთხოვნაზე ნახულობს, ვის ეკუთვნის ის. სესიის დასრულება ნებისმიერ დროს შეგიძლია, მაგალითად, თუ ტელეფონი მოიპარეს. **Stateless სესიის** დროს თავად მონაცემებია cookie-ში, ხელმოწერილი ან დაშიფრული. ეს ბაზის მოთხოვნას ზოგავს, მაგრამ ასეთ cookie-ს ვადის გასვლამდე ვეღარ გააუქმებ.

ორივე შემთხვევაში: შემთხვევითი ნომრები `crypto.randomUUID()`-იდან ან `crypto.getRandomValues()`-იდან მოდის და არასდროს `Math.random()`-იდან, რომლის შედეგების გამოცნობაც შეიძლება.

## რატომ არა layout-ში? {#layout}

მაცდურია, დაცული ნაწილის `layout.jsx`-ში შესვლა ერთხელ შეამოწმო. მაგრამ layout-ები თავიდან **არ** რენდერდება, როცა ვიღაც ამ ნაწილის შიგნით ბმულს მიჰყვება. ქვედა გვერდი კი layout-ისგან დამოუკიდებლად რენდერდება, მაშინაც, როცა layout სხვა რამეს აჩვენებს. ამიტომ layout-ს მომხმარებლის სახელის ჩვენება შეუძლია, მცველი კი არ უნდა იყოს.

## მზა გადაწყვეტები {#libraries}

შესვლის თავად დაწერა სასწავლოა, მაგრამ პაროლები, დამადასტურებელი წერილები, დავიწყებული პაროლი და Google-ით შესვლა ბევრი სამუშაოა, ყოველი შეცდომა კი ძვირი ჯდება. ნამდვილი პროექტებისთვის ნახე Better Auth, Auth.js, Clerk ან Supabase Auth. მეორე კითხვა, **ვის რა შეუძლია**, ყველასთან შენი საქმე რჩება.
:::

## შესვლა {#login}

შესვლა ჩვეულებრივი Server Action-ია. ის ამოწმებს, სესიას ქმნის და cookie-ს აყენებს:

```js title="app/login/actions.js"
"use server";

export async function login(previousState, formData) {
  const email = String(formData.get("email") ?? "").toLowerCase();
  const password = String(formData.get("password") ?? "");

  const user = await findUserByEmail(email);
  const valid = user && (await verifyPassword(password, user.passwordHash));
  if (!valid) return { error: "Email or password is wrong" };

  const token = await createSession(user.id);
  (await cookies()).set("session", token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // one week, in seconds
    path: "/",
  });
  redirect("/account");
}
```

შეტყობინება არასწორ მისამართსა და არასწორ პაროლზე **ერთნაირია**. თორემ უცხოები გაიგებდნენ, ვის აქვს ანგარიში. პაროლი ბაზაში მხოლოდ ჰეშადაა, Argon2-ით ან bcrypt-ით შექმნილი.

| პარამეტრი         | რისგან იცავს                                                             |
| ----------------- | ------------------------------------------------------------------------ |
| `httpOnly: true`  | გვერდის JavaScript-ი cookie-ს ვერ კითხულობს, მაგალითად XSS-ის შემდეგ     |
| `secure: true`    | cookie დაუშიფრავი კავშირით არ იგზავნება                                  |
| `sameSite: "lax"` | სხვა საიტები შენი cookie-თი მოქმედებებს ვერ იწვევენ (CSRF)               |
| `maxAge`          | დავიწყებული შესვლა სამუდამოდ არ რჩება ძალაში                             |

## ერთი ადგილი, რომელიც წყვეტს {#dal}

თუ ყოველი გვერდი cookie-ს თავად კითხულობს, ადრე თუ გვიან რომელიმე დაივიწყებს. ამიტომ შემოწმება **ერთხელ** დაწერე და იქ ჩასვი, სადაც მონაცემები იკითხება. Next.js ამას *data access layer*-ს უწოდებს:

```js title="lib/dal.js"
import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const getUser = cache(async () => {
  const token = (await cookies()).get("session")?.value;
  const user = token ? await findUserBySession(token) : null;
  return user && { id: user.id, name: user.name, role: user.role }; // no hash!
});

export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export async function getInvoice(id) {
  const user = await requireUser();
  const invoice = await db.invoices.find(id);
  if (!invoice || invoice.userId !== user.id) return null;
  return invoice;
}
```

ვისაც ანგარიში სჭირდება, `getInvoice`-ზე უნდა გაიაროს, ეს ფუნქცია კი ორივე კითხვას სვამს. გვერდს არაფრის დამახსოვრება არ სჭირდება: თუ `null` დაბრუნდა, `notFound()`-ს იძახებს. ის არ ამხელს, არსებობს თუ არა ანგარიში საერთოდ.

`cache` უზრუნველყოფს, რომ სესია გვერდის ერთ ნახვაზე მხოლოდ ერთხელ წაიკითხოს, ხუთმა კომპონენტმაც რომ იკითხოს.

## ყოველი სახის კარის დაცვა {#doors}

| კარი             | რა ხდება, თუ უფლება არ არის                                                 |
| ---------------- | --------------------------------------------------------------------------- |
| გვერდი           | შეუსვლელად `redirect("/login")`, სხვის ნივთებზე `notFound()`                |
| Server Action    | შეცდომის დაბრუნება ან `redirect`, სანამ რამე შეიცვლება                      |
| Route Handler    | შეუსვლელად სტატუსი **401**, უფლების გარეშე **403**. გადამისამართება არა     |
| Client Component | მხოლოდ ღილაკების დამალვა შეუძლია. ეს მოხერხებულობაა და არა დაცვა            |

## Proxy: მეკარე, რომელსაც ცოტა დრო აქვს {#proxy}

ფაილი `proxy.js` საქაღალდე `app`-ის გვერდით ყოველ მოთხოვნამდე სრულდება. მას შეუძლია გადაამისამართოს, სანამ გვერდი საერთოდ დაიწყება:

```jsx title="proxy.jsx" runnable
// proxy.js
import { NextResponse } from "next/server";

export function proxy(request) {
  if (!request.cookies.has("session")) {
    const login = new URL("/login", request.url);
    login.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
}

export const config = { matcher: ["/account/:path*"] };

// app/page.jsx
import Link from "next/link";

export default function Home() {
  return <Link href="/account/orders">My orders</Link>;
}

// app/account/orders/page.jsx
export default function Orders() {
  return <h1>Orders</h1>;
}

// app/login/page.jsx
export default async function Login({ searchParams }) {
  const { from } = await searchParams;
  return <h1>Please log in to see {from}</h1>;
}
```

`matcher` განსაზღვრავს, რომელ მისამართებზე სრულდება ის. `/account/:path*` ნიშნავს `/account`-სა და ყველაფერს მის ქვემოთ.

Proxy მხოლოდ იმას უყურებს, **არის** თუ არა ბარათი, და არა იმას, ნამდვილია თუ არა. ის სწრაფი უნდა იყოს და ამიტომ ბაზას არ ეკითხება. ანუ ის მოხერხებულობაა, რომელიც ზედმეტ სამუშაოს ზოგავს. ნამდვილი შემოწმება data access layer-ში რჩება. თუ ვინმეს `matcher`-ში მისამართი დაავიწყდა, კარი იქ მაინც დაკეტილია.

და სიფრთხილე `?from=`-თან: თუ შესვლის შემდეგ იქ გადაამისამართებ, მიიღე მხოლოდ საკუთარი მისამართები, რომლებიც ერთი `/`-ით იწყება. თორემ თავდამსხმელი შენი ბმულით სტუმრებს ყალბ გვერდზე გააგზავნის.

## ხშირი შეცდომები {#mistakes}

:::mistake[მხოლოდ იმის კითხვა, შესულია თუ არა ვინმე]
`/invoices/8` სხვას ეკუთვნის. ყოველთვის შეადარე მფლობელიც სესიის მომხმარებელს.
:::

:::mistake[ფორმიდან მოსული მომხმარებლის ნომრის დაჯერება]
`formData.get("userId")`-ის შეცვლა ნებისმიერს შეუძლია. ვინ იძახებს, მხოლოდ სესია ამბობს.
:::

:::mistake[მხოლოდ proxy-ზე დაყრდნობა]
`matcher`-ში ერთი ხვრელი კმარა და ყველაფერი ღიაა. შეამოწმე იქ, სადაც მონაცემები იკითხება და იწერება.
:::

:::mistake[სახელი cookie-დ]
`cookies().set("user", "ana")` ბრაუზერში ათ წამში ყალბდება. cookie-ში შემთხვევითი ნომერი უნდა იყოს ან ხელმოწერილი უნდა იყოს.
:::

## პრაქტიკა {#practice}

ტესტები შედის, მისამართებს ცვლის და action-ებს უფლების გარეშე იძახებს. ზოგ ტესტში cookie, მაგალითად `session=...`, პირდაპირ ყენდება.

::exercise{slug="next-login"}

::exercise{slug="next-predict-proxy"}

::exercise{slug="next-fix-invoice"}

::exercise{slug="next-complete-cookie"}

::exercise{slug="next-where-to-check"}

::exercise{slug="next-admin-area"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
