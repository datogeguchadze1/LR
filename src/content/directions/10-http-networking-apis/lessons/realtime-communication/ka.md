---
title: კომუნიკაცია რეალურ დროში
summary: ჩვეულებრივ HTTP-ში საუბრის დაწყება მხოლოდ ბრაუზერს შეუძლია. ჩატს, ანგარიშსა და საერთო დოკუმენტს კი საპირისპირო სჭირდება, სიახლე სერვერიდან სწორედ მაშინ, როცა ის ხდება. ამ გაკვეთილში შევადარებთ polling-ს, server-sent events-სა და WebSocket-ს და ვნახავთ, რა არის მნიშვნელოვანი, როცა კავშირი წყდება.
objectives:
  - სწორი არჩევანი polling-ს, server-sent events-სა და WebSocket-ს შორის
  - event-ების მიღება EventSource-ით
  - შეტყობინებების გაგზავნა და მიღება WebSocket-ით
  - კავშირის გონივრულად აღდგენა
---

## რატომ არ არის ჩვეულებრივი მოთხოვნა საკმარისი {#why}

სერვერთან ჩატის შეტყობინება მივიდა. როგორ გაიგებს ამას მიმღები? მის ბრაუზერს არაფერი უკითხავს, სერვერს კი უბრალოდ დარეკვა არ შეუძლია. ერთი შესაძლებლობაა ყოველ წამს ხელახლა კითხვა, რაც ათი ათასი მომხმარებლის დროს წამში ათი ათასი მოთხოვნაა, თითქმის ყველა ტყუილად. ალტერნატივები კავშირს ღიად ტოვებს. მაგრამ ღია კავშირს ახალი კითხვები მოაქვს: რა ხდება გვირაბში, ლეპტოპის დახურვის შემდეგ, სერვერის განახლებისას?

:::beginner
მნიშვნელოვან წერილს ელოდები. სამი გზა არსებობს:

- **Polling**: ყოველ ხუთ წუთში საფოსტო ყუთთან მიდიხარ. მარტივია, მაგრამ უმეტესად ტყუილად დადიხარ.
- **Server-sent events (SSE)**: რადიოს რთავ. სადგური ლაპარაკობს, როცა რამე ახალია. შენ მხოლოდ მოსმენა შეგიძლია.
- **WebSocket**: ტელეფონზე საუბრობ. ორივეს ნებისმიერ დროს შეუძლია ლაპარაკი.

```js
// Radio: the server speaks, the browser listens
const news = new EventSource("/news");
news.onmessage = (event) => console.log(event.data);

// Telephone: both speak
const chat = new WebSocket("wss://chat.example");
chat.onmessage = (event) => console.log(event.data);
chat.onopen = () => chat.send("Hello everyone");
```

აირჩიე უმარტივესი, რომელიც საკმარისია. ამინდის ჩვენებისთვის ათ წუთში ერთხელ კითხვა სრულიად ყოფნის.
:::

:::deep

## როგორ იწყება WebSocket {#handshake}

კავშირი ჩვეულებრივი HTTP მოთხოვნით იწყება, header-ით `Upgrade: websocket`. თუ სერვერი `101 Switching Protocols`-ით პასუხობს, ორივე მხარე HTTP-ზე საუბარს წყვეტს და TCP კავშირი ორივე მიმართულებით პატარა შეტყობინებებისთვის გამოიყენება.

CORS აქ **არ** მოქმედებს. ნებისმიერ გვერდს შეუძლია შენს სერვერთან WebSocket გახსნას და ბრაუზერი cookie-ებსაც გაატანს. ამიტომ header `Origin` თავად სერვერმა უნდა შეამოწმოს, თორემ უცხო გვერდი შესული ადამიანის სახელით ილაპარაკებს (cross-site WebSocket hijacking).

## მკვდარი კავშირების ამოცნობა {#heartbeat}

თუ ტელეფონმა ქსელი დაკარგა, ამას თავიდან ვერცერთი მხარე ამჩნევს. ამიტომ სერვერი რეგულარულად აგზავნის **ping**-ს და კავშირს ხურავს, თუ **pong** არ დაბრუნდა. Proxy-ებიც ჭრის ჩუმ კავშირებს, ხშირად 60 წამის შემდეგ, heartbeat კი ამას გვაცილებს.

## ერთზე მეტი სერვერი {#scaling}

ღია კავშირები ერთი პროცესის მეხსიერებაში ცხოვრობს. თუ ანა პირველ სერვერთანაა დაკავშირებული, ლუკა კი მეორესთან, შეტყობინება ერთიდან მეორეში უნდა გადავიდეს. ამას ჩვეულებრივ **publish/subscribe** სისტემა აკეთებს, მაგალითად Redis, NATS ან PostgreSQL-ის `LISTEN/NOTIFY`.

## როცა მიმღები ძალიან ნელია {#slow-consumer}

`socket.send` არ ელოდება. თუ კლიენტი ნელა იღებს, შეტყობინებები მეხსიერებაში გროვდება. დააკვირდი `bufferedAmount`-ს და მოძველებული შუალედური მდგომარეობები გადააგდე. თამაშის ანგარიშისთვის მხოლოდ უახლესი ითვლება.
:::

## შედარება {#comparison}

|                               | Polling                     | SSE                              | WebSocket                         |
| ----------------------------- | --------------------------- | -------------------------------- | --------------------------------- |
| მიმართულება                   | ბრაუზერი კითხულობს          | სერვერიდან ბრაუზერამდე           | ორივე                             |
| პროტოკოლი                     | ჩვეულებრივი HTTP            | ჩვეულებრივი HTTP                 | დაწყების შემდეგ საკუთარი          |
| თავად უკავშირდება ხელახლა     | არ ეხება                    | კი                               | არა, შენ უნდა გააკეთო             |
| შიგთავსი                      | ნებისმიერი                  | ტექსტი                           | ტექსტი და ბაიტები                 |
| რას უხდება                    | იშვიათ ცვლილებებს           | სიახლეებს, პროგრესს, AI-ის პასუხებს | ჩატს, თამაშებს, საერთო დოკუმენტებს |

ხშირად SSE იქაც საკმარისია, სადაც WebSocket-ზე ფიქრობენ: სერვერი SSE-ით გვატყობინებს, ბრაუზერი კი ჩვეულებრივი `POST`-ით აგზავნის.

## Server-sent events {#sse}

სერვერი აგზავნის პასუხს, რომელიც არ სრულდება, ტიპით `text/event-stream`. ფორმატი უბრალო ტექსტია და თითოეულ შეტყობინებას ცარიელი ხაზი ასრულებს:

```text
id: 41
event: score
data: {"home":2,"away":1}

data: simple text

```

```js title="server.js"
response.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });

const send = (score) => response.write(`event: score\ndata: ${JSON.stringify(score)}\n\n`);
game.on("score", send);
request.on("close", () => game.off("score", send)); // do not forget to tidy up
```

```js title="browser.js"
const source = new EventSource("/game/7/events");
source.addEventListener("score", (event) => show(JSON.parse(event.data)));
```

თუ კავშირი გაწყდა, ბრაუზერი თავისით უკავშირდება ხელახლა და ბოლო ნომერს header `Last-Event-ID`-ში აგზავნის. სერვერს ამის შემდეგ გამოტოვებულის მიწოდება შეუძლია.

## WebSocket {#websocket}

შეტყობინება მხოლოდ ტექსტი ან ბაიტებია. მიეცი მათ საკუთარი სტრუქტურა, ტიპით:

```js title="protocol.js" runnable
const handlers = {
  message: ({ from, text }) => `${from}: ${text}`,
  typing: ({ from }) => `${from} is typing`,
};

function receive(raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return "ignored: not JSON";
  }
  const handler = Object.hasOwn(handlers, data?.type) ? handlers[data.type] : null;
  return handler ? handler(data) : "ignored: unknown type";
}

console.log(receive('{"type":"message","from":"Ana","text":"Hi"}')); // Ana: Hi
console.log(receive('{"type":"toString"}')); // ignored: unknown type
console.log(receive("rubbish")); // ignored: not JSON
```

ყოველი შეტყობინება უცხო მონაცემია, ზუსტად როგორც მოთხოვნის ტანი. ფორმა, სიგრძე და გამომგზავნის უფლებები **ყოველ შეტყობინებაზე** შეამოწმე და შეზღუდე, წამში რამდენის გაგზავნა შეუძლია ვინმეს. ყოველთვის გამოიყენე `wss://`, დაშიფრული ვარიანტი.

## ხელახლა დაკავშირება {#reconnect}

კავშირი **აუცილებლად** გაწყდება. კარგი ქცევა ასეთია:

1. სცადე ხელახლა, მაგრამ მზარდი პაუზებით: 1, 2, 4, 8 წამი, ზედა საზღვრამდე.
2. დაუმატე შემთხვევითობა. სერვერის გადატვირთვისას ათი ათასი კლიენტი სხვა შემთხვევაში ერთსა და იმავე წამს დაბრუნდებოდა და მას მაშინვე გადატვირთავდა (**thundering herd**).
3. წარმატებული დაკავშირების შემდეგ ისევ უმოკლესი პაუზით დაიწყე.
4. დაეწიე გამოტოვებულს: "გთხოვ, მომეცი ყველაფერი 41-ე შეტყობინების შემდეგ".
5. მომხმარებელს მდგომარეობა აჩვენე და ჩუმად ნუ ჩაიშლები.

```js title="backoff.js" runnable
const pause = (attempt, random = Math.random()) => {
  const longest = Math.min(1000 * 2 ** attempt, 30_000);
  return Math.round(longest / 2 + (longest / 2) * random);
};

console.log([0, 1, 2, 3].map((n) => pause(n, 1)).join(", ")); // 1000, 2000, 4000, 8000
console.log(pause(10, 0), pause(10, 1)); // 15000 30000
```

## ხშირი შეცდომები {#mistakes}

:::mistake[WebSocket ყველაფრისთვის]
ის თითო სტუმარზე ერთ ღია კავშირს ხარჯავს და შეცდომებისთვის, უფლებებისა და რამდენიმე სერვერისთვის საკუთარ ლოგიკას მოითხოვს. შეამოწმე, ხომ არ კმარა polling ან SSE.
:::

:::mistake[Origin-ის შეუმოწმებლობა]
CORS WebSocket-ს არ იცავს. შეადარე `Origin` ფიქსირებულ სიას.
:::

:::mistake[ციკლში მაშინვე ხელახლა დაკავშირება]
ახლახან ჩავარდნილ სერვერს ამით საკუთარი მომხმარებლები ესხმიან თავს. გამოიყენე მზარდი პაუზები შემთხვევითობით.
:::

:::mistake[listener-ების წაშლის დავიწყება]
თუ სტუმარი მიდის, სერვერმა მისი listener უნდა წაშალოს. სხვა შემთხვევაში მეხსიერება ყოველ სტუმრობაზე იზრდება.
:::

## პრაქტიკა {#practice}

::exercise{slug="realtime-parse-sse"}

::exercise{slug="realtime-predict-pauses"}

::exercise{slug="realtime-fix-broadcast"}

::exercise{slug="realtime-complete-events"}

::exercise{slug="realtime-which-technique"}

::exercise{slug="realtime-reconnect"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
