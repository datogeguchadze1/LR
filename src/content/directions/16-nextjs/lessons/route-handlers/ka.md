---
title: Route Handler-ები
summary: შენი აპლიკაციისგან მხოლოდ ბრაუზერიან ადამიანებს კი არა, მობილურ აპებს, გადახდის სერვისებსა და სხვა პროგრამებსაც უნდათ რაღაც. მათთვის Route Handler-ებს წერ, რომლებიც მოთხოვნას გვერდის ნაცვლად მონაცემებით პასუხობს. ამ გაკვეთილში ნახავ, როგორ წაიკითხო მოთხოვნები, უპასუხო სწორი სტატუსით და როდის არ გჭირდება handler საერთოდ.
objectives:
  - მისამართის შექმნა, რომელიც JSON-ით პასუხობს
  - მოთხოვნის პარამეტრების, header-ებისა და body-ს წაკითხვა
  - პასუხის გაცემა შესაფერისი სტატუსის კოდით და არასწორი შეყვანის უარყოფა
  - არჩევანი Server Component-ს, Server Action-სა და Route Handler-ს შორის
---

## შესასვლელი პროგრამებისთვის {#why}

გვერდები თვალისთვისაა შექმნილი. მობილური აპი HTML-ს ვერაფერს მოუხერხებს, გადახდის სერვისი კი, რომელსაც უნდა გაცნობოს "ფული მოვიდა", ღილაკს არ აჭერს. ორივეს სჭირდება მისამართი, რომელსაც **მოთხოვნას** უგზავნის და რომლისგანაც მონაცემებს იღებს. Next.js-ში ეს ფაილია სახელად `route.js`.

:::beginner
წარმოიდგინე მაღაზია ორი კარით. წინა კარიდან მყიდველები შედიან და ლამაზ ვიტრინას ხედავენ: ეს გვერდებია. უკან მიწოდების შესასვლელია: დეკორაციის გარეშე, მხოლოდ ფურცლები მკაფიო გრაფებით. აქედან პროგრამები შემოდიან.

```jsx title="first-route.jsx" runnable
// app/page.jsx
export default function Home() {
  return (
    <main>
      <h1>Tea House</h1>
      <a href="/api/products">The data for programs</a>
    </main>
  );
}

// app/api/products/route.js
const products = [
  { id: 1, name: "Tea", price: 4 },
  { id: 2, name: "Cake", price: 7 },
];

export async function GET() {
  return Response.json(products);
}
```

გაუშვი მაგალითი და გადადი ბმულზე. გვერდის ნაცვლად შიშველ მონაცემებს ხედავ.

- მისამართს **საქაღალდე** განსაზღვრავს, ისევე როგორც გვერდებთან. სახელი `api` მხოლოდ ჩვეულებაა.
- **ფუნქციის სახელი** HTTP მეთოდია: `GET` წასაკითხად, `POST` შესაქმნელად, `PATCH` შესაცვლელად, `DELETE` წასაშლელად.
- `Response.json(...)` მონაცემებს პასუხად აქცევს.
:::

:::deep

## მხოლოდ სტანდარტები {#under-the-hood}

`Request` და `Response` Next.js-ის გამოგონება კი არა, იგივე ობიექტებია, რომლებსაც `fetch`-იდან იცნობ, ოღონდ მეორე მხრიდან დანახული. Next.js ამას უმატებს `NextRequest`-ს მოსახერხებელი თვისებებით, როგორიცაა `request.nextUrl.searchParams` და `request.cookies`, და `NextResponse`-ს `cookies.set`-ით. რასაც აქ სწავლობ, Deno-ს, Bun-სა და ბევრ სხვა სერვერსაც ეხება.

თუ ფაილში რომელიმე მეთოდი აკლია, Next.js თავისით პასუხობს სტატუსით **405** და `Allow`-ში ნებადართულებს ასახელებს. `HEAD` და `OPTIONS` არსებულიდან გამოჰყავს.

## ეს გვერდი არ არის {#no-page}

Route Handler-ებს layout არ აქვს და `<Link>`-ს მათთან ვერ მიჰყავხარ. ჩამოსატვირთად ჩვეულებრივი `<a>` გამოიყენე. საქაღალდეში ერთდროულად `page.jsx` და `route.js` ვერ იქნება, რადგან გაურკვეველი გახდებოდა, ვინ პასუხობს.

## პასუხი ნაკადად {#streaming}

პასუხი ნაკადიც შეიძლება იყოს. ასე დიდ ფაილებს მეხსიერებაში მთლიანად ჩატვირთვის გარეშე გასცემ ან AI მოდელის სიტყვებს ერთმანეთის მიყოლებით აგზავნი:

```js
const stream = new ReadableStream({
  async start(controller) {
    for await (const word of generateText()) controller.enqueue(encoder.encode(word));
    controller.close();
  },
});
return new Response(stream, { headers: { "Content-Type": "text/plain" } });
```
:::

## მოთხოვნის წაკითხვა {#request}

მოთხოვნას მონაცემები ოთხ ადგილას შეიძლება მოჰქონდეს:

| ადგილი                  | მაგალითი                    | წაკითხვა                                  |
| ----------------------- | --------------------------- | ----------------------------------------- |
| მისამართში              | `/api/products/7`           | `const { id } = await params`             |
| კითხვის ნიშნის შემდეგ   | `/api/products?max=5`       | `request.nextUrl.searchParams.get("max")` |
| header-ებში             | `Authorization: Bearer ...` | `request.headers.get("authorization")`    |
| body-ში                 | `{ "name": "Tea" }`         | `await request.json()`                    |

```js title="app/api/products/[id]/route.js"
export async function GET(request, { params }) {
  const { id } = await params;
  const product = await findProduct(Number(id));

  if (!product) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(product);
}
```

მოთხოვნა პირველი არგუმენტია, `params` კი მეორეშია. როგორც გვერდებთან, ის promise-ია და ყველა მისი მნიშვნელობა ტექსტია.

## მკაფიო პასუხი {#status}

პროგრამა შეცდომის შეტყობინებებს არ კითხულობს, ის **სტატუსს** უყურებს. ამიტომ `200` ტექსტით `{ error: "..." }` შეცდომაში შეჰყავს. სტატუსს `Response.json`-ის მეორე არგუმენტი აყენებს:

| სტატუსი | მნიშვნელობა                              | მაგალითი                                              |
| ------- | ---------------------------------------- | ----------------------------------------------------- |
| 200     | ყველაფერი რიგზეა                         | აი მონაცემები                                         |
| 201     | შეიქმნა                                  | წარმატებული `POST`-ის შემდეგ                          |
| 204     | შესრულდა, შიგთავსის გარეშე               | `DELETE`-ის შემდეგ, `new Response(null, { status: 204 })` |
| 400     | მოთხოვნას აზრი არ აქვს                   | გაფუჭებული JSON, გამოტოვებული ველი                    |
| 401     | ვინ ხარ?                                 | გასაღები არ არის ან არასწორია                         |
| 403     | გიცნობ, მაგრამ ამის უფლება არ გაქვს      | სხვისი შეკვეთა                                        |
| 404     | არ არსებობს                              | უცნობი ნომერი                                         |
| 500     | ჩვენი შეცდომა                            | ამას Next.js `throw`-ის შემდეგ აგზავნის               |

## არასდროს ენდო body-ს {#validation}

body გარედან მოდის, ამიტომ მასში ნებისმიერი რამ შეიძლება იყოს, ისეთი ტექსტიც, რომელიც JSON არ არის. მაშინ `request.json()` შეცდომას ისვრის და გამგზავნი 500-ს იღებს, თუმცა შეცდომა მისი იყო:

```jsx title="create.jsx" runnable
// app/page.jsx
import Tester from "./tester";

export default function Page() {
  return <Tester />;
}

// app/tester.jsx
"use client";

import { useState } from "react";

export default function Tester() {
  const [answer, setAnswer] = useState("");

  async function send(body) {
    const response = await fetch("/api/products", { method: "POST", body });
    setAnswer(`${response.status}: ${await response.text()}`);
  }

  return (
    <main>
      <button onClick={() => send('{ "name": "Juice", "price": 3 }')}>Right</button>{" "}
      <button onClick={() => send('{ "name": "" }')}>Field missing</button>{" "}
      <button onClick={() => send("{ name: ")}>Broken</button>
      <p>{answer}</p>
    </main>
  );
}

// app/api/products/route.js
export async function POST(request) {
  const body = await request.json().catch(() => null);

  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return Response.json({ error: "name is missing" }, { status: 400 });
  }
  if (typeof body.price !== "number" || body.price < 0) {
    return Response.json({ error: "price must be a positive number" }, { status: 400 });
  }

  // Take over only known fields, never the whole body.
  const product = { id: 3, name: body.name.trim(), price: body.price };
  return Response.json(product, { status: 201 });
}
```

`{ ...body }` საშიში იქნებოდა: გამგზავნს შეეძლო `isAdmin: true` ან საკუთარი `id` დაემატებინა. ველები სათითაოდ ამოარჩიე.

## მჭირდება საერთოდ handler? {#when}

ძველ პროექტებში ყოველი გვერდი საკუთარ API-ს ეკითხება. App Router-ში ეს ჩვეულებრივ ზედმეტია:

| ამოცანა                                          | გადაწყვეტა       |
| ------------------------------------------------ | ---------------- |
| გვერდი მონაცემებს აჩვენებს                       | Server Component |
| ფორმა ან ღილაკი მონაცემებს ცვლის                 | Server Action    |
| მონაცემები მობილურ აპს ან სხვა საიტს სჭირდება    | Route Handler    |
| სერვისი მოვლენას გვატყობინებს (**webhook**)      | Route Handler    |
| ჩამოტვირთვები, RSS, მოთხოვნისას შექმნილი ფაილი   | Route Handler    |
| Client Component კრეფის დროს ტვირთავს            | Route Handler    |

Webhook საპირისპირო მიმართულების ზარია: გადახდის სერვისს მისამართს აძლევ და როცა რაღაც ხდება, ის იქ `POST`-ს აგზავნის. ასეთი მისამართები საჯაროა, ამიტომ შეამოწმე ხელმოწერა ან საიდუმლო გასაღები. და გაითვალისწინე, რომ ერთი და იგივე შეტყობინება შეიძლება **ორჯერ** მოვიდეს, რადგან სერვისები ხელახლა აგზავნის, თუ პასუხი ვერ მიიღო.

## ხშირი შეცდომები {#mistakes}

:::mistake[Default export]
`export default function handler()` ძველ Pages Router-ს ეკუთვნის. აქ ფუნქციებს `GET`, `POST` და ა.შ. ჰქვია და სახელით ექსპორტდება.
:::

:::mistake[return-ის დავიწყება]
handler `return`-ის გარეშე შეცდომას იწვევს: "No response is returned from route handler". ყოველ განშტოებას პასუხი სჭირდება.
:::

:::mistake[შეცდომა სტატუსით 200]
მიმღები `response.ok`-ს ამოწმებს და შეცდომის შეტყობინება მონაცემები ჰგონია. ყოველთვის შესაფერისი სტატუსი დააყენე.
:::

:::mistake[handler მხოლოდ საკუთარი გვერდისთვის]
თუ მისამართს მხოლოდ შენი Server Component იძახებს, ამოიღე და ფუნქცია პირდაპირ გამოიძახე.
:::

## პრაქტიკა {#practice}

ტესტები შენს მისამართებს მოთხოვნებს უგზავნის. `GET` მისამართებს preview-ში მისამართის ველით გახსნი.

::exercise{slug="next-products-api"}

::exercise{slug="next-predict-status"}

::exercise{slug="next-fix-review-api"}

::exercise{slug="next-complete-handler"}

::exercise{slug="next-which-tool"}

::exercise{slug="next-payment-webhook"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
