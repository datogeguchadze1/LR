---
title: Promise-ები
summary: Promise ობიექტია, რომელიც მოგვიანებით მოსულ შედეგს წარმოადგენს. ამ გაკვეთილში ისწავლი promise-ის მდგომარეობებს, ჯაჭვის აწყობას then-ით, შეცდომების ერთ ადგილას დამუშავებას და საკუთარი promise-ის შექმნას.
objectives:
  - promise-ის სამი მდგომარეობის აღწერა
  - ჯაჭვის აწყობა then-ით, catch-ითა და finally-ით
  - იმის ახსნა, რა შეიძლება დააბრუნოს then-ის callback-მა და რა მოჰყვება ამას
  - callback-ზე დაფუძნებული ფუნქციის promise-ად ქცევა
---

## რატომ არის promise მნიშვნელოვანი {#why}

Callback-ის შემთხვევაში შენს კოდს სხვა ფუნქციას აბარებ და იმედი გაქვს, რომ სწორად გამოიძახებს. Promise ამას აყირავებს. ფუნქცია **შენ** გაძლევს ობიექტს და შენ წყვეტ, რა მოუვა შედეგს. რადგან promise ჩვეულებრივი მნიშვნელობაა, შეგიძლია შეინახო, გადასცე და სხვებთან გააერთიანო. ბრაუზერის თითქმის ყველა ახალი ფუნქცია, მაგალითად `fetch`, promise-ს აბრუნებს, `async`/`await` კი მათზეა აგებული.

:::beginner
როცა დახლთან საჭმელს უკვეთავ, ნომერს გაძლევენ. ნომერი საჭმელი არ არის, მაგრამ გპირდება, რომ მას მიიღებ, ან გეტყვიან, რომ გათავდა. ამასობაში მაგიდა შეგიძლია მოძებნო.

**Promise** სწორედ ეს ნომერია. მას მითითებებს აბამ: რა გააკეთო, როცა საჭმელი მზად იქნება, და რა, თუ რაღაც არასწორად წავა.

```js runnable
function order(dish) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (dish === "soup") resolve("Your soup is ready");
      else reject(new Error("Sold out"));
    }, 50);
  });
}

order("soup")
  .then((message) => console.log(message)) // Your soup is ready
  .catch((error) => console.log(error.message));

console.log("looking for a table"); // looking for a table
```

- `.then(...)` შედეგს იღებს, როცა ყველაფერი კარგად წავიდა.
- `.catch(...)` შეცდომას იღებს, როცა რაღაც ჩაიშალა.

ბოლო ხაზი პირველი იბეჭდება, რადგან დახლთან არავინ დგას და ელოდება.
:::

:::deep

## რეაქციები microtask-ებია {#microtasks}

`then`-ის, `catch`-ისა და `finally`-ის callback-ები არასდროს სრულდება მაშინვე, მაშინაც კი, თუ promise დიდი ხანია შესრულებულია. ისინი microtask queue-ში თავსდება და მიმდინარე კოდის დასრულებისთანავე სრულდება, მომდევნო ტაიმერამდე.

```js runnable
const ready = Promise.resolve("value");

setTimeout(() => console.log("timer"), 0); // timer
ready.then((value) => console.log(value)); // value
console.log("sync"); // sync
```

Output არის `sync`, `value`, `timer`. ეს გარანტია აქრობს callback-ების გაურკვევლობას, რომლებიც შეიძლება ახლა გამოიძახონ ან მოგვიანებით.

## Resolved და fulfilled ერთი და იგივე არ არის {#resolved}

`resolve(x)` promise-ს პირდაპირ მხოლოდ მაშინ ასრულებს, თუ `x` ჩვეულებრივი მნიშვნელობაა. თუ `x` promise-ია, ან ნებისმიერი ობიექტი `then` მეთოდით (**thenable**), ახალი promise მას მიჰყვება. მაშინ ის **resolved** არის, ანუ მისი ბედი სხვა promise-ზეა მიბმული, მაგრამ ჯერ ისევ pending. ამიტომ promise-ის მნიშვნელობა ვერასდროს იქნება სხვა promise.

```js runnable
const inner = new Promise((resolve) => setTimeout(() => resolve("done"), 20));
const outer = new Promise((resolve) => resolve(inner));

outer.then((value) => console.log(value)); // done
```

## დაუმუშავებელი rejection-ები {#unhandled}

თუ promise უარყოფილია და მიმდინარე task-ის ბოლომდე მას handler არ მიაბეს, გარემო ამას ატყობინებს. ბრაუზერი უშვებს event-ს `unhandledrejection`, Node.js კი ნაგულისხმევად პროცესს ასრულებს. ეს event ჩანაწერებისთვის გამოიყენე და არა შეცდომების დასამუშავებლად.
:::

## სამი მდგომარეობა {#states}

| მდგომარეობა   | რას ნიშნავს                              | რა მოჰყვება                          |
| ------------- | ---------------------------------------- | ------------------------------------ |
| **pending**   | შედეგი ჯერ არ არის                       | გახდება fulfilled ან rejected        |
| **fulfilled** | შედეგი არსებობს                          | საბოლოოა                             |
| **rejected**  | ჩაიშალა და არსებობს მიზეზი               | საბოლოოა                             |

Promise-ს, რომელიც fulfilled ან rejected არის, **settled** ჰქვია. ის აღარასდროს იცვლება. `resolve`-ისა და `reject`-ის შემდგომ გამოძახებებს შედეგი არ აქვს:

```js runnable
const promise = new Promise((resolve, reject) => {
  resolve("first");
  resolve("second");
  reject(new Error("too late"));
});

promise.then((value) => console.log(value)); // first
```

## ჯაჭვად გადაბმა {#chaining}

`then` ყოველთვის **ახალ** promise-ს აბრუნებს. როგორ დასრულდება ის, ამას შენი callback-ის დაბრუნებული მნიშვნელობა წყვეტს:

| Callback                       | ახალი promise                                 |
| ------------------------------ | --------------------------------------------- |
| აბრუნებს მნიშვნელობას          | სრულდება ამ მნიშვნელობით                      |
| აბრუნებს promise-ს             | ელოდება მას და მის შედეგს იღებს               |
| შეცდომას იწვევს                | უარყოფილია ამ შეცდომით                        |
| არაფერს აბრუნებს               | სრულდება `undefined`-ით                       |

ამის წყალობით ჩადგმული callback-ების ნაცვლად ბრტყელ ჯაჭვს ვიღებთ:

```js title="chain.js" runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

wait(10, { id: 1, name: "Ana" })
  .then((user) => wait(10, [`order of ${user.name}`]))
  .then((orders) => orders[0].toUpperCase())
  .then((text) => console.log(text)); // ORDER OF ANA
```

პირველი callback promise-ს აბრუნებს და ჯაჭვი მას ელოდება. მეორე ჩვეულებრივ მნიშვნელობას აბრუნებს.

## შეცდომების დამუშავება {#errors}

შეცდომა ყველა მომდევნო `then`-ს გადაახტება, სანამ `catch`-მდე მივა. ამიტომ მთელი ჯაჭვისთვის ბოლოში ერთი `catch` საკმარისია:

```js runnable
Promise.resolve("{broken")
  .then((text) => JSON.parse(text))
  .then(() => console.log("never printed"))
  .catch((error) => {
    console.log(error.name); // SyntaxError
    return {};
  })
  .then((data) => console.log(Object.keys(data).length)) // 0
  .finally(() => console.log("finished")); // finished
```

`catch`-ის შემდეგ ჯაჭვი ჩვეულებრივად გრძელდება იმით, რაც `catch`-მა დააბრუნა. თუ შეცდომის შემდეგ გადაცემა გინდა, ხელახლა გამოიწვიე. `finally` ორივე შემთხვევაში სრულდება, მნიშვნელობას არ იღებს და შედეგს არ ცვლის.

## Promise-ის შექმნა {#creating}

ფუნქციას, რომელსაც `new Promise`-ს გადასცემ, **executor** ჰქვია. ის მაშინვე სრულდება. მხოლოდ იმისთვის გჭირდება, რომ callback-ებზე მომუშავე ფუნქცია შეფუთო:

```js title="wait.js" runnable
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

wait(20).then(() => console.log("20 ms later")); // 20 ms later
```

თუ promise უკვე გაქვს, ჯაჭვად გააგრძელე. არსებული promise-ის გარშემო დაწერილი `new Promise` ზედმეტია და ხშირად შეცდომებს კარგავს. `Promise.resolve(value)` და `Promise.reject(error)` თავიდანვე დასრულებულ promise-ებს ქმნის, რაც ტესტებში გამოდგება.

## რეალური გამოყენება {#uses}

```js title="fetch.js"
function loadUser(id) {
  return fetch(`/api/users/${id}`).then((response) => {
    if (!response.ok) {
      throw new Error(`Status ${response.status}`);
    }
    return response.json();
  });
}

loadUser(7)
  .then((user) => showUser(user))
  .catch((error) => showMessage(error.message));
```

`fetch` მხოლოდ მაშინ უარყოფს, როცა კავშირი არ არის. ისეთი პასუხი, როგორიცაა 404, მისთვის წარმატებაა, ამიტომ `response.ok`-ის შემოწმება აუცილებელია. ფუნქცია ჯაჭვს აბრუნებს და შეცდომების დამუშავებას გამომძახებელს უტოვებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ჯაჭვში return-ის დავიწყება]
`.then((user) => { loadOrders(user); })` მოთხოვნას იწყებს, მაგრამ ჯაჭვი მას არ ელოდება და მისი შეცდომები იკარგება. Promise დააბრუნე.
:::

:::mistake[ჩადგმა გადაბმის ნაცვლად]
`then` `then`-ის შიგნით პირამიდას აბრუნებს. შიდა promise დააბრუნე და გარე დონეზე გააგრძელე.
:::

:::mistake[catch-ის გამოტოვება]
ყველა ჯაჭვს სჭირდება ვინმე, ვინც შეცდომებს დაამუშავებს: ან `catch`, ან გამომძახებელი, რომელსაც promise-ს უბრუნებ.
:::

:::mistake[ნაადრევი დაჭერა]
შუაში მდგომი `catch`, რომელიც შეცდომას მხოლოდ ბეჭდავს, წარუმატებლობას წარმატებად აქცევს მნიშვნელობით `undefined`. მომდევნო ნაბიჯები ამის შემდეგ არარსებულ მონაცემთან მუშაობს.
:::

## პრაქტიკა {#practice}

::exercise{slug="promises-promisify"}

::exercise{slug="promises-predict-chain"}

::exercise{slug="promises-fix-return"}

::exercise{slug="promises-complete-chain"}

::exercise{slug="promises-state-facts"}

::exercise{slug="promises-retry"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
