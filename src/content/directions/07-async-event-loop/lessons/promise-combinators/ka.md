---
title: Promise-ების გაერთიანება
summary: პროგრამა ხშირად ერთდროულად რამდენიმე რამეს ელოდება. Promise.all, allSettled, any და race promise-ების ჯგუფზე სხვადასხვა კითხვას პასუხობს. ამ გაკვეთილში ნახავ, რომელი რომელ სიტუაციას ერგება და როგორ არ გადატვირთო სერვერი დიდი ჯგუფით.
objectives:
  - სწორი არჩევანი all-ს, allSettled-ს, any-სა და race-ს შორის
  - შედეგის განსაზღვრა, როცა რამდენიმე promise-იდან ერთ-ერთი ჩაიშალა
  - ოპერაციისთვის დროის ლიმიტის დამატება
  - ერთდროულად გაშვებული ოპერაციების რაოდენობის შეზღუდვა
---

## რატომ არის ეს მნიშვნელოვანი {#why}

საწყის გვერდს მომხმარებელი, სიახლეები და ამინდი სჭირდება. მათი მიყოლებით ჩატვირთვა დროს ხარჯავს. ერთად ჩატვირთვა კი ახალ კითხვებს აჩენს: რა ვქნათ, თუ ამინდის სერვისი ჩაიშალა? თუ ერთ პასუხს ათი წამი სჭირდება? ოთხი კომბინატორი მზა პასუხებია. არასწორის არჩევა ხშირი მიზეზია იმისა, რომ გვერდი მცირე პრობლემის გამო ცარიელი რჩება.

:::beginner
წარმოიდგინე, რომ შენ და შენი სამი მეგობარი კინოში მიდიხართ.

- **`Promise.all`**: შედიხართ მხოლოდ მაშინ, როცა **ყველა** მოვა. თუ ერთმა უარი თქვა, საღამო ჩაშლილია.
- **`Promise.allSettled`**: ელოდები, სანამ ყველასგან პასუხს მიიღებ, მოდის თუ არა. შემდეგ წყვეტ.
- **`Promise.any`**: მხოლოდ **ერთი** თანამგზავრი გჭირდება. პირველი მოსული საკმარისია.
- **`Promise.race`**: ითვლება ის, რაც **პირველი** მოხდება, უარიც კი.

```js runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

const all = await Promise.all([wait(30, "Ana"), wait(10, "Luka")]);
console.log(all.join(", ")); // Ana, Luka

const first = await Promise.any([wait(30, "Ana"), wait(10, "Luka")]);
console.log(first); // Luka
```

`all` იძლევა შედეგების მასივს იმ თანმიმდევრობით, რომლითაც promise-ები გადაეცი, და არა იმით, რომლითაც დასრულდა.
:::

:::deep

## კომბინატორი არაფერს იწყებს {#already-running}

Promise უკვე დაწყებულ სამუშაოს წარმოადგენს. `Promise.all([loadA(), loadB()])` ორივე ჩატვირთვას მასივის აწყობისას იწყებს. კომბინატორი მხოლოდ უყურებს. ამავე მიზეზით ვერც ვერაფერს აუქმებს. თუ ერთი promise ჩაიშალა, `Promise.all` მაშინვე უარყოფს, დანარჩენები კი მუშაობას აგრძელებს და მათი შედეგები უგულებელყოფილია. თუ გინდა, რომ გაჩერდნენ, თითოეულ ოპერაციას `AbortSignal` გადაეცი.

## ნებისმიერი iterable, ნებისმიერი მნიშვნელობა {#inputs}

ოთხივე ნებისმიერ iterable-ს იღებს და მასში მყოფ ჩვეულებრივ მნიშვნელობებს შესრულებული promise-ებივით ექცევა. ცარიელი iterable-ის შედეგი განსხვავებულია და კითხვის შინაარსიდან გამომდინარეობს:

| გამოძახება               | შედეგი ცარიელი სიისთვის                |
| ------------------------ | -------------------------------------- |
| `Promise.all([])`        | სრულდება `[]`-ით                       |
| `Promise.allSettled([])` | სრულდება `[]`-ით                       |
| `Promise.any([])`        | უარყოფილია `AggregateError`-ით         |
| `Promise.race([])`       | სამუდამოდ pending                      |

## AggregateError {#aggregate-error}

`Promise.any` მხოლოდ მაშინ იშლება, როცა ყველა ჩაიშალა. ამიტომ მისი შეცდომა ყველა მიზეზს property-ში `errors` აგროვებს:

```js runnable
try {
  await Promise.any([Promise.reject(new Error("a")), Promise.reject(new Error("b"))]);
} catch (error) {
  console.log(error.name); // AggregateError
  console.log(error.errors.map((e) => e.message).join(", ")); // a, b
}
```
:::

## ოთხივე ერთად {#overview}

| კომბინატორი  | სრულდება, როცა                      | უარყოფილია, როცა               | შედეგი                        |
| ------------ | ----------------------------------- | ------------------------------ | ----------------------------- |
| `all`        | ყველა შესრულდა                      | პირველი ჩაიშალა                | მნიშვნელობების მასივი         |
| `allSettled` | ყველა დასრულდა                      | არასდროს                       | ანგარიშების მასივი            |
| `any`        | პირველი შესრულდა                    | ყველა ჩაიშალა                  | ერთი მნიშვნელობა              |
| `race`       | პირველი დასრულებული წარმატებულია    | პირველი დასრულებული ჩაიშალა    | ერთი მნიშვნელობა ან შეცდომა   |

## ყველაფერი ან არაფერი {#all}

`Promise.all` მაშინ გვჭირდება, როცა ყველა შედეგის გარეშე ვერაფერ სასარგებლოს ვაკეთებთ:

```js runnable
const ok = (value) => Promise.resolve(value);
const fail = (message) => Promise.reject(new Error(message));

const [user, settings] = await Promise.all([ok("Ana"), ok("dark")]);
console.log(user, settings); // Ana dark

try {
  await Promise.all([ok("Ana"), fail("no connection")]);
} catch (error) {
  console.log(error.message); // no connection
}
```

მეორე შემთხვევაში შედეგი `"Ana"` იკარგება, თუმცა ეს ნაწილი წარმატებული იყო.

## აიღე, რაც გაქვს {#all-settled}

`Promise.allSettled` არასდროს იშლება. თითოეული promise-ისთვის ის ერთ ანგარიშს იძლევა, რომელშიც არის `status` და ან `value`, ან `reason`:

```js title="partial.js" runnable
const results = await Promise.allSettled([
  Promise.resolve("news"),
  Promise.reject(new Error("weather offline")),
]);

for (const result of results) {
  if (result.status === "fulfilled") console.log(`show ${result.value}`); // show news
  else console.log(`skip, ${result.reason.message}`); // skip, weather offline
}
```

ეს სწორი არჩევანია გვერდისთვის, რომელიც დამოუკიდებელი ნაწილებისგან შედგება. ერთმა ჩაშლილმა ნაწილმა დანარჩენები თან არ უნდა გაიყოლოს.

## დროის ლიმიტი {#timeout}

`Promise.race` ოპერაციას ტაიმერს ეჯიბრება:

```js title="timeout.js" runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timeout after ${ms} ms`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

const slow = wait(200).then(() => "finished");

try {
  await withTimeout(slow, 30);
} catch (error) {
  console.log(error.message); // Timeout after 30 ms
}
```

თავად ნელი ოპერაცია ფონზე გრძელდება. ქსელური მოთხოვნის შემთხვევაში ჯობია, ისიც გააუქმო: `fetch(url, { signal: AbortSignal.timeout(5000) })`.

## არც ისე ბევრი ერთდროულად {#limit}

`Promise.all(urls.map(load))` ათასი მისამართით ათას მოთხოვნას იწყებს. სერვერი ამ დროს პასუხზე უარს ამბობს, ბრაუზერი კი მათ ისედაც რიგში აყენებს. მარტივი გამოსავალი ჯგუფებად მუშაობაა:

```js title="batches.js" runnable
const load = (n) => new Promise((resolve) => setTimeout(() => resolve(n * 2), 5));

async function inBatches(items, size, task) {
  const results = [];
  for (let i = 0; i < items.length; i += size) {
    const batch = items.slice(i, i + size);
    results.push(...(await Promise.all(batch.map(task))));
  }
  return results;
}

console.log((await inBatches([1, 2, 3, 4, 5], 2, load)).join(", ")); // 2, 4, 6, 8, 10
```

თითოეული ჯგუფი თავის ყველაზე ნელ წევრს ელოდება. **Pool**, რომელიც მომდევნო დავალებას ერთ-ერთის დასრულებისთანავე იწყებს, დროს უკეთ იყენებს. ასეთს ბოლო სავარჯიშოში ააწყობ.

## რეალური გამოყენება {#uses}

```js title="start-page.js"
async function loadStartPage(id) {
  const user = await loadUser(id); // without the user, nothing works

  const [orders, news] = await Promise.allSettled([
    withTimeout(loadOrders(user.id), 3000),
    withTimeout(loadNews(), 3000),
  ]);

  return {
    user,
    orders: orders.status === "fulfilled" ? orders.value : null,
    news: news.status === "fulfilled" ? news.value : [],
  };
}
```

კოდიდან ჩანს, რომელი მონაცემია აუცილებელი და რომელი დამატებითი.

## ხშირი შეცდომები {#mistakes}

:::mistake[ფუნქციების გადაცემა promise-ების ნაცვლად]
`Promise.all([loadA, loadB])` მაშინვე სრულდება თავად ორი ფუნქციით. გამოიძახე ისინი: `Promise.all([loadA(), loadB()])`.
:::

:::mistake[await მასივის შიგნით]
`Promise.all([await loadA(), await loadB()])` მიყოლებით ტვირთავს. `await`-ის ადგილი `Promise.all`-ის წინაა.
:::

:::mistake[allSettled-ის status-ის დავიწყება]
`allSettled` შეცდომას არასდროს იწვევს, ამიტომ მის გარშემო დაწერილი `try` ვერაფერს იჭერს. თუ `status`-ს არ შეამოწმებ, წარუმატებლობა შეუმჩნეველი დარჩება.
:::

:::mistake[race-ისა და any-ს არევა]
`race` პირველ შედეგად წარუმატებლობასაც იღებს. თუ პირველი წარმატება გინდა, გამოიყენე `any`.
:::

## პრაქტიკა {#practice}

::exercise{slug="combinators-dashboard"}

::exercise{slug="combinators-predict-results"}

::exercise{slug="combinators-fix-sequential"}

::exercise{slug="combinators-complete-choice"}

::exercise{slug="combinators-which-fits"}

::exercise{slug="combinators-pool"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
