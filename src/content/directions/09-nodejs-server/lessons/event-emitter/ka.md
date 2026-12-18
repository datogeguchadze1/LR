---
title: Event Emitter
summary: Node.js-ში ბევრი ობიექტი იუწყება, რა ხდება მასთან, მაგალითად სერვერები, stream-ები და პროცესები. ყველა მათგანი EventEmitter კლასს ეფუძნება. ამ გაკვეთილში ნახავ, როგორ გამოიყენო ის, როგორ დაწერო საკუთარი და რომელმა ორმა ხაფანგმა ჩააგდო უკვე ბევრი სერვერი.
objectives:
  - event-ების რეგისტრაცია, წაშლა და გაშვება EventEmitter-ით
  - იმის ახსნა, რომ listener-ები სინქრონულად და რიგით ეშვება
  - განსაკუთრებული event error-ის დამუშავება
  - listener-ებით გამოწვეული მეხსიერების გაჟონვის თავიდან აცილება
---

## რატომ event-ები სერვერზე {#why}

შეკვეთა გადახდილია. ახლა ელფოსტა უნდა გაიგზავნოს, მარაგი შემცირდეს და სტატისტიკა განახლდეს. თუ შეკვეთის ფუნქცია ამ ყველაფერს თავად იძახებს, თითოეულ ნაწილს უნდა იცნობდეს და ყოველ ახალ სურვილზე იზრდება. Event-ებით კი უბრალოდ ამბობს: "შეკვეთა გადახდილია". ვისაც აინტერესებს, უსმენს. თავად Node.js-იც ამ პრინციპით მუშაობს: `server.on("request")`, `stream.on("data")`, `process.on("SIGTERM")`.

:::beginner
წარმოიდგინე რადიოსადგური. ის ახალ ამბებს გადასცემს და არ იცის, ვინ უსმენს. შენ რადიოს რთავ და სადგურს ირჩევ. თუ არავინ უსმენს, ის მაინც გადასცემს.

```js
import { EventEmitter } from "node:events";

const shop = new EventEmitter();

shop.on("paid", (order) => {
  console.log(`Send an email for order ${order.id}`);
});

shop.emit("paid", { id: 7 }); // Send an email for order 7
```

- **`on`** სადგურს ირჩევს: "როცა `paid` მოვა, ეს ფუნქცია გამოიძახე".
- **`emit`** გადასცემს და ინფორმაციას აწვდის.

Event-ების სახელებს თავად ირჩევ. ბრაუზერისგან განსხვავებით, event ობიექტი აქ არ არის. Listener-ები პირდაპირ იმ მნიშვნელობებს იღებს, რომლებიც `emit`-ს გადაეცა.
:::

:::deep

## ასინქრონული listener-ები {#async-listeners}

`emit` promise-ებს არ ელოდება. თუ `async` listener ჩაიშალა, მისი promise შეუმჩნევლად უარყოფილია და პროცესი დაუმუშავებელი rejection-ით სრულდება. ან შეცდომები listener-ის შიგნით დაიჭირე, ან emitter ასე შექმენი: `new EventEmitter({ captureRejections: true })`. ამ დროს rejection `error` event-ს იწვევს.

თუ პროგრამა listener-ების შედეგზეა დამოკიდებული, event-ები არასწორი ხელსაწყოა. ფუნქციები პირდაპირ გამოიძახე და `await`-ით დაელოდე.

## Event-ები promise-ებად და მიმდევრობებად {#once-and-on}

`node:events` ორ ხიდს გვთავაზობს:

```js
import { on, once } from "node:events";

const [order] = await once(shop, "paid"); // wait for the next event

for await (const [order] of on(shop, "paid", { signal })) {
  // go through all future events
}
```

`once` უარყოფილი ხდება, თუ ჯერ `error` event მოვიდა. სწორედ ეს ქცევა გვინდა, როცა "დაკავშირებულია"-ს ველოდებით.

## EventEmitter და EventTarget {#event-target}

`EventTarget` ბრაუზერის სტანდარტია და Node.js-შიც არსებობს. ის event ობიექტს გადასცემს, ცალკეული listener-ის შეცდომას იჭერს და `{ signal }`-ს იცნობს. `EventEmitter` უფრო ძველი და სწრაფია და Node.js-ის ბირთვში ყველაფერი მას იყენებს. კოდისთვის, რომელმაც ორივე სამყაროში უნდა იმუშაოს, `EventTarget` უკეთესი არჩევანია.
:::

## მეთოდები {#methods}

| მეთოდი                    | შედეგი                                                              |
| ------------------------- | ------------------------------------------------------------------- |
| `on(name, fn)`            | listener-ის რეგისტრაცია                                             |
| `once(name, fn)`          | listener, რომელიც პირველი გამოძახების შემდეგ იშლება                 |
| `off(name, fn)`           | listener-ის წაშლა. იგივე ფუნქცია უნდა იყოს                          |
| `emit(name, ...values)`   | ყველა listener-ის გამოძახება. აბრუნებს `true`-ს, თუ ერთი მაინც იყო  |
| `listenerCount(name)`     | listener-ების რაოდენობა                                             |

## სინქრონულად და რიგით {#synchronous}

`emit` listener-ებს მაშინვე იძახებს, ერთმანეთის მიყოლებით, რეგისტრაციის თანმიმდევრობით. მომდევნო ხაზი მხოლოდ ამის შემდეგ სრულდება. მინიმალური emitter გვიჩვენებს, რატომ:

```js title="mini.js" runnable
class MiniEmitter {
  #listeners = new Map();

  on(name, fn) {
    if (!this.#listeners.has(name)) this.#listeners.set(name, []);
    this.#listeners.get(name).push(fn);
  }

  emit(name, ...values) {
    for (const fn of this.#listeners.get(name) ?? []) fn(...values);
  }
}

const steps = [];
const shop = new MiniEmitter();
shop.on("paid", (id) => steps.push(`email ${id}`));
shop.on("paid", (id) => steps.push(`stock ${id}`));

steps.push("before");
shop.emit("paid", 7);
steps.push("after");

console.log(steps.join(", ")); // before, email 7, stock 7, after
```

ორი შედეგი: ნელი listener აყოვნებს ყველას, ვინც `emit` გამოიძახა. და თუ listener შეცდომას იწვევს, მომდევნოები აღარ გამოიძახება, შეცდომა კი `emit`-ის გამომძახებლამდე მიდის.

## განსაკუთრებული event error {#error}

სახელს `error` განსაკუთრებული მნიშვნელობა აქვს. თუ ის გაეშვა და **არავინ უსმენს**, Node.js შეცდომას იწვევს და პროცესი სრულდება:

```js
shop.emit("error", new Error("Payment service unreachable")); // crash without a listener
```

ეს განზრახაა, რადგან შეცდომები შეუმჩნეველი არ უნდა დარჩეს. მაგრამ ეს ნიშნავს: ყველაფერს, რაც `EventEmitter`-ის მემკვიდრეა, `error`-ის listener სჭირდება, მათ შორის stream-ებს, socket-ებსა და ბაზასთან კავშირებს. ასეთი listener-ის გარეშე ერთმა გაწყვეტილმა კავშირმა შეიძლება მთელი სერვერი გააჩეროს.

## საკუთარი emitter-ები {#own}

ჩვეულებრივ კლასი `EventEmitter`-ის მემკვიდრეა:

```js title="order-service.js"
import { EventEmitter } from "node:events";

export class OrderService extends EventEmitter {
  async pay(order) {
    await charge(order);
    this.emit("paid", order); // first the action, then the report
  }
}

const orders = new OrderService();
orders.on("paid", sendReceipt);
orders.on("paid", updateStock);
orders.on("error", logError);
```

შენი event-ების სახელები და მნიშვნელობები აღწერე. ისინი კლასის ინტერფეისის ნაწილია, ისევე როგორც მისი მეთოდები.

## დავიწყებული listener-ები {#leaks}

```js
function handle(request) {
  shop.on("paid", () => notify(request)); // one more for each request
}
```

აქ ყოველი მოთხოვნა ამატებს listener-ს, რომელიც არასდროს იშლება. ის მთელ `request`-საც მეხსიერებაში ინარჩუნებს. ერთი event-ის მეთერთმეტე listener-იდან Node.js გვაფრთხილებს:

```text
MaxListenersExceededWarning: Possible EventEmitter memory leak detected.
11 paid listeners added to [EventEmitter].
```

ეს გაფრთხილება თითქმის ყოველთვის მართალია. ზღვრის `setMaxListeners`-ით გაზრდა მას მხოლოდ აჩუმებს. წაშალე listener `off`-ით, როცა აღარ არის საჭირო, ან გამოიყენე `once`.

## ხშირი შეცდომები {#mistakes}

:::mistake[error-ის listener-ის არქონა]
`error` event listener-ის გარეშე პროცესს ასრულებს. ყოველ emitter-ზე დაარეგისტრირე.
:::

:::mistake[emit კონსტრუქტორში]
ამ მომენტში დარეგისტრირება ჯერ ვერავინ მოასწრო, ამიტომ event იკარგება. გადადე, მაგალითად `queueMicrotask`-ით.
:::

:::mistake[მოლოდინი, რომ emit დაელოდება]
`await shop.emit(...)` არაფერს ელოდება. შედეგი მხოლოდ `true` ან `false`-ია.
:::

:::mistake[Event-ების ყველაფრისთვის გამოყენება]
Event-ების ჯაჭვს ძნელად გაჰყვები, რადგან კოდში არ ჩანს, ვინ რეაგირებს. თუ ზუსტად ერთი მიმღებია და მისი შედეგი გჭირდება, ფუნქცია პირდაპირ გამოიძახე.
:::

## პრაქტიკა {#practice}

::exercise{slug="emitter-build"}

::exercise{slug="emitter-predict-order"}

::exercise{slug="emitter-fix-leak"}

::exercise{slug="emitter-complete-service"}

::exercise{slug="emitter-true-statements"}

::exercise{slug="emitter-once-promise"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
