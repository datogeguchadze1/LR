---
title: HTTP სერვერი
summary: Node.js-ის რამდენიმე ხაზი საკმარისია სერვერისთვის, რომელიც ბრაუზერებს პასუხობს. ამ გაკვეთილში ავაწყობთ მას framework-ის გარეშე, route-ებით, JSON-ით, შემოწმებული მონაცემებითა და შეცდომების დამუშავებით, და შემდეგ ვნახავთ, რას ამატებს Express-ის მსგავსი framework.
objectives:
  - მოთხოვნებზე პასუხი node:http-ით
  - მეთოდისა და path-ის გარჩევა და სწორი სტატუსის არჩევა
  - JSON ტანის უსაფრთხოდ წაკითხვა
  - middleware-ისა და შეცდომების ცენტრალური დამუშავების ახსნა
---

## რატომ ავაწყოთ თავად {#why}

პრაქტიკაში ჩვეულებრივ framework-ს გამოიყენებ. მაგრამ ყოველი framework ერთსა და იმავე მარტივ რამეს მალავს: ფუნქციას, რომელიც მოთხოვნას იღებს და პასუხს იძლევა. ვისაც ის ერთხელ დაუწერია, ამ სქემას Express-შიც ცნობს, Fastify-შიც და Next.js-შიც და ისეთი შეტყობინებებიც ესმის, როგორიცაა "Cannot set headers after they are sent". გარდა ამისა, სერვერი ის ადგილია, სადაც უცხო მონაცემი შენსას ხვდება. აქ გაიგებ, რომელი შემოწმებები არასდროს უნდა გამოგრჩეს.

:::beginner
წარმოიდგინე მისაღები. ვიღაც მოდის და ამბობს, რა უნდა. იქ მდგომი ადამიანი მოთხოვნას დახედავს, წყვეტს, ვინ არის პასუხისმგებელი, და პასუხს აძლევს. შემდეგ მომდევნო მოდის.

```js title="server.js"
import { createServer } from "node:http";

const server = createServer((request, response) => {
  console.log(request.method, request.url); // GET /

  response.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  response.end("Welcome to the Tea House");
});

server.listen(3000, () => console.log("http://localhost:3000"));
```

გაუშვი `node --watch server.js`-ით და მისამართი ბრაუზერში გახსენი.

- **`request`** ის არის, რაც სტუმარს უნდა.
- **`response`** ფურცელია, რომელზეც პასუხს წერ.
- **`end`** მას გადასცემს. თუ დაგავიწყდა, სტუმარი სამუდამოდ იცდის.
- **`listen(3000)`** ამბობს, რომელ კართან (port) ელოდები.

ფუნქცია ყოველ მოთხოვნაზე თავიდან გამოიძახება.
:::

:::deep

## საზღვრები სერვერს იცავს {#limits}

საჯარო სერვერს ნებისმიერს შეუძლია ნებისმიერი რამ გაუგზავნოს. ყველა პროექტს სამი საზღვარი სჭირდება:

- **ტანის ზომა**: საზღვრის გარეშე ერთი მოთხოვნა მეხსიერებას ავსებს.
- **დრო**: `server.requestTimeout` წყვეტს მოთხოვნებს, რომლებიც ძალიან ნელა მოდის. სხვა შემთხვევაში თავდამსხმელი ათასი ნახევრად დასრულებული მოთხოვნით ყველა კავშირს იკავებს (Slowloris).
- **რაოდენობა თითო მისამართზე**: rate limiting, უპირველესად შესვლისთვის.

## Stream-ები ტანად {#stream-body}

`request` წასაკითხი stream-ია, `response` კი ჩასაწერი. ამიტომ დიდ ფაილებს მეხსიერება არ სჭირდება: `await pipeline(createReadStream(file), response)`. პირველი ბაიტის გაგზავნის შემდეგ სტატუსის შეცვლა აღარ შეიძლება. თუ შეცდომა ამის მერე მოხდა, მხოლოდ კავშირის გაწყვეტა რჩება.

## Proxy-ის უკან {#proxy}

Production-ში წინ ჩვეულებრივ reverse proxy დგას, მაგალითად nginx ან თავად პლატფორმა. ის HTTPS-ზე, შეკუმშვასა და რამდენიმე ეგზემპლარზე ზრუნავს. ამ დროს `request.socket.remoteAddress` proxy-ის მისამართია. ნამდვილი `X-Forwarded-For`-ში წერია. ამ header-ს მხოლოდ მაშინ ენდე, თუ ის მართლა შენი proxy-იდან მოდის, რადგან მისი გაგზავნა ნებისმიერს შეუძლია.

## კავშირები ღია რჩება {#keep-alive}

Keep-alive-ით რამდენიმე მოთხოვნა ერთსა და იმავე კავშირს იყენებს. `server.close()` ახლებს აღარ იღებს და მიმდინარეებს ელოდება. `server.closeIdleConnections()` ხურავს მათ, რომლებიც მხოლოდ ელოდება. ორივე სუფთა გამორთვის ნაწილია.
:::

## იმის გარჩევა, რა უნდათ {#routing}

მოთხოვნას **მეთოდი და path** ერთად აღწერს. `GET /teas` და `POST /teas` ორი სხვადასხვა რამეა:

```js title="routes.js"
const { pathname, searchParams } = new URL(request.url, "http://localhost");

if (request.method === "GET" && pathname === "/teas") {
  sendJson(response, 200, teas);
} else {
  sendJson(response, 404, { error: "Not found" });
}
```

`request.url` მხოლოდ path-სა და query-ს შეიცავს. ამიტომ სჭირდება `new URL`-ს მეორე არგუმენტი.

დამხმარე ფუნქცია გამეორებას გვაცილებს:

```js title="send-json.js"
function sendJson(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}
```

## სწორი სტატუსი {#status}

| სტატუსი | როდის                                                             |
| ------- | ----------------------------------------------------------------- |
| `200`   | გამოვიდა, შიგთავსით                                               |
| `201`   | შეიქმნა რაღაც ახალი                                               |
| `204`   | გამოვიდა, შიგთავსის გარეშე, მაგალითად წაშლის შემდეგ               |
| `400`   | მოთხოვნა შეცდომიანია, მაგალითად დაზიანებული JSON                  |
| `401`   | შესული არ არის                                                    |
| `403`   | შესულია, მაგრამ უფლება არ აქვს                                    |
| `404`   | არ არსებობს                                                       |
| `405`   | path არსებობს, მაგრამ ამ მეთოდით არა                              |
| `413`   | ტანი ზედმეტად დიდია                                               |
| `500`   | შეცდომა შენს პროგრამაში                                           |

## ტანის წაკითხვა {#body}

ტანი ნაწილ-ნაწილ მოდის. შეაგროვე, მაგრამ მხოლოდ საზღვრამდე:

```js title="read-json.js" runnable
async function readJson(request, limit = 100_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("Body too large"), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(await new Blob(chunks).text());
  } catch {
    throw Object.assign(new Error("Invalid JSON"), { status: 400 });
  }
}

// A stand-in for a request that arrives in two pieces
async function* fakeRequest() {
  yield new TextEncoder().encode('{"name":');
  yield new TextEncoder().encode('"Sencha"}');
}

console.log((await readJson(fakeRequest())).name); // Sencha
console.log(await readJson(fakeRequest(), 5).catch((error) => error.status)); // 413
```

სწორი JSON ჯერ კიდევ არ ნიშნავს სწორ მონაცემს. წაკითხვის შემდეგ ყოველი ველი შეამოწმე: ტექსტია თუ არა `name`, საკმარისად მოკლეა თუ არა, დადებითი რიცხვია თუ არა `price`?

## შეცდომები ერთ ადგილას {#errors}

თუ სერვერში `async` ფუნქცია ჩაიშალა, არავინ პასუხობს ან პროცესი სრულდება. ამიტომ ყველაფრის გარშემო დამზღვევი ბადე გაშალე:

```js title="app.js"
createServer(async (request, response) => {
  try {
    await handle(request, response);
  } catch (error) {
    const status = error.status ?? 500;
    if (status === 500) console.error(error); // details only in the log
    const message = status === 500 ? "Internal error" : error.message;
    if (!response.headersSent) sendJson(response, status, { error: message });
    else response.destroy();
  }
}).listen(3000);
```

მოულოდნელი შეცდომისას სტუმარი მხოლოდ "Internal error"-ს იგებს. შეცდომის ტექსტი და stack trace ფაილების სახელებს, ცხრილებსა და ვერსიებს ამხელს.

## Middleware {#middleware}

ბევრი ნაბიჯი ყველა route-ისთვის ერთნაირია: log-ში ჩაწერა, შესვლის შემოწმება, ტანის წაკითხვა. **Middleware** ფუნქციების ჯაჭვია. თითოეულს შეუძლია რაღაც გააკეთოს, თავად უპასუხოს ან `next()`-ით მომდევნოს გადასცეს:

```js title="express-app.js"
import express from "express";

const app = express();

app.use(express.json({ limit: "100kb" })); // reads and checks the body
app.use((request, response, next) => {
  console.log(request.method, request.path);
  next();
});

app.get("/teas/:id", async (request, response) => {
  const tea = await findTea(request.params.id);
  if (!tea) return response.status(404).json({ error: "Not found" });
  response.json(tea);
});

app.use((error, request, response, next) => {
  response.status(error.status ?? 500).json({ error: "Something went wrong" });
});

app.listen(3000);
```

ახლა ყველა ნაწილს ცნობ: router-ს, ტანის წაკითხვას, სტატუსსა და შეცდომების ცენტრალურ დამუშავებას. თანმიმდევრობას მნიშვნელობა აქვს. რაც პირველი დარეგისტრირდა, პირველი ეშვება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ორჯერ პასუხი]
`ERR_HTTP_HEADERS_SENT` ნიშნავს, რომ პასუხი უკვე გაგზავნილი იყო. ხშირად პირველი `sendJson`-ის შემდეგ `return` აკლია.
:::

:::mistake[საერთოდ არპასუხი]
რომელიღაც შტოში `end` აკლია. ბრაუზერი დროის ლიმიტამდე ტვირთავს. ყველა გზას დასასრული სჭირდება.
:::

:::mistake[შემოსული მონაცემის ნდობა]
URL-ში, header-ებსა და ტანში ყველაფრის გაყალბება შეიძლება. ტიპი, სიგრძე და უფლება სერვერზე შეამოწმე.
:::

:::mistake[შეცდომის შეტყობინების სტუმრისთვის გაგზავნა]
`response.end(error.stack)` შენი პროგრამის შიგთავსს ამხელს. ჩაწერე log-ში.
:::

## პრაქტიკა {#practice}

::exercise{slug="server-route-request"}

::exercise{slug="server-predict-middleware"}

::exercise{slug="server-fix-double-answer"}

::exercise{slug="server-complete-basic"}

::exercise{slug="server-right-status"}

::exercise{slug="server-middleware"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
