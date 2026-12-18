---
title: Async და Await
summary: async-ისა და await-ის წყალობით კოდი, რომელიც promise-ებს ელოდება, თითქმის ჩვეულებრივი კოდივით იკითხება, ზემოდან ქვემოთ. ამ გაკვეთილში გაიგებ, როგორ მუშაობს ისინი, როგორ დაამუშავო შეცდომები try-ითა და catch-ით და როგორ არ ელოდო საჭიროზე დიდხანს.
objectives:
  - async ფუნქციის დაწერა და promise-ის ლოდინი await-ით
  - შეცდომების დამუშავება try-ით, catch-ითა და finally-ით
  - იმის გადაწყვეტა, ნაბიჯები ერთმანეთის მიყოლებით უნდა შესრულდეს თუ ერთდროულად
  - await-ის სწორად გამოყენება ციკლებში
---

## რატომ არის ეს მნიშვნელოვანი {#why}

`then`-ების ჯაჭვი ჩადგმულ callback-ებს ჯობია, მაგრამ პირობები, ციკლები და წინა ნაბიჯების მნიშვნელობები მას მალე უხერხულს ხდის. `async` და `await` ენის ჩვეულებრივ ხელსაწყოებს გიბრუნებს: ცვლადებს, `if`-ს, `for`-სა და `try`-ს. დღეს ასინქრონულ კოდს ჩვეულებრივ ასე წერენ, ამიტომ მათ თითქმის ყველა პროექტში შეხვდები.

:::beginner
`await` ნიშნავს: "დაელოდე აქ, სანამ promise-ს შედეგი ექნება, და მომეცი ეს შედეგი". მისი გამოყენება მხოლოდ იმ ფუნქციაში შეიძლება, რომელსაც `async` აწერია:

```js runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function makeTea() {
  console.log("heat water"); // heat water
  await wait(50);
  console.log("pour tea"); // pour tea
  return "tea";
}

makeTea().then((result) => console.log(result)); // tea
console.log("read the newspaper"); // read the newspaper
```

ელოდება მხოლოდ ფუნქცია `makeTea`. დანარჩენი პროგრამა აგრძელებს, ამიტომ `read the newspaper` უშუალოდ `heat water`-ის შემდეგ ჩნდება.

`async` ფუნქცია **ყოველთვის** promise-ს აბრუნებს. რასაც `return`-ის შემდეგ წერ, მისი შედეგი ხდება. თუ მნიშვნელობა გარეთ გინდა, იქაც `await` ან `then` გჭირდება.
:::

:::deep

## რას აკეთებს await სინამდვილეში {#mechanics}

`await`-ზე ფუნქცია ჩერდება და მისი მდგომარეობა ინახება. მართვა გამომძახებელს უბრუნდება, რომელიც ჯერ ისევ pending promise-ს იღებს. როცა მოსალოდნელი promise დასრულდება, ფუნქციის გაგრძელება microtask-ად დგება რიგში. ჩვეულებრივი მნიშვნელობის `await`-იც კი ფუნქციას microtask-ების ერთი წრით აჩერებს:

```js runnable
async function demo() {
  console.log("1"); // 1
  await null;
  console.log("3"); // 3
}

demo();
console.log("2"); // 2
```

პირველ `await`-მდე async ფუნქცია სინქრონულად სრულდება. ამ ნაწილში გაჩენილი შეცდომაც გამომძახებლამდე exception-ად კი არა, უარყოფილ promise-ად მიდის.

## return თუ return await {#return-await}

`return promise` და `return await promise`, როგორც წესი, ერთნაირ შედეგს იძლევა. განსხვავება `try`-ის შიგნითაა. მხოლოდ `await`-ის შემთხვევაში ელოდება ფუნქცია წარუმატებლობას ისე, რომ მისმა საკუთარმა `catch`-მა რეაგირება შეძლოს:

```js runnable
const fail = () => Promise.reject(new Error("failed"));

async function withoutAwait() {
  try {
    return fail();
  } catch {
    return "handled";
  }
}

async function withAwait() {
  try {
    return await fail();
  } catch {
    return "handled";
  }
}

withoutAwait().catch((error) => console.log(error.message)); // failed
withAwait().then((value) => console.log(value)); // handled
```

## მდგომარეობა შეიძლება შეცვლილიყო {#races}

`await`-ის შემდეგ დრო გასულია. ფუნქციის გარეთ მდებარე ცვლადები, გვერდი და მომხმარებლის არჩევანი შეიძლება უკვე სხვა იყოს. ტიპური შემთხვევაა ძებნა: ძველი მოთხოვნის პასუხი ახლისაზე გვიან მოდის და მას გადაეწერება. ლოდინის შემდეგ შეამოწმე, კიდევ საჭიროა თუ არა შედეგი, ან ძველი მოთხოვნა `AbortController`-ით გააუქმე.
:::

## ჯაჭვიდან await-მდე {#translation}

ორივე ფუნქცია ერთსა და იმავეს აკეთებს:

```js
function loadName(id) {
  return fetch(`/api/users/${id}`)
    .then((response) => response.json())
    .then((user) => user.name);
}

async function loadName(id) {
  const response = await fetch(`/api/users/${id}`);
  const user = await response.json();
  return user.name;
}
```

სარგებელი იზრდება, როცა გვიანდელ ნაბიჯს რამდენიმე წინა შედეგი სჭირდება. `await`-ის შემთხვევაში ისინი უბრალოდ ერთი ფუნქციის ცვლადებია.

## შეცდომების დამუშავება {#errors}

თუ მოსალოდნელი promise უარყოფილია, `await` შეცდომას იწვევს. მას ჩვეულებრივი `try`-ით იჭერ:

```js title="load.js" runnable
const load = (ok) => (ok ? Promise.resolve({ name: "Ana" }) : Promise.reject(new Error("offline")));

async function show(ok) {
  try {
    const user = await load(ok);
    return `Hello ${user.name}`;
  } catch (error) {
    return `Problem: ${error.message}`;
  } finally {
    console.log("loading finished"); // loading finished
  }
}

console.log(await show(true)); // Hello Ana
console.log(await show(false)); // Problem: offline
```

`try` იქ დაწერე, სადაც შეცდომაზე გონივრული რეაგირება შეგიძლია. ფუნქციამ, რომელსაც ეს არ შეუძლია, შეცდომა უნდა გაატაროს. მაშინ მისი promise უარყოფილი იქნება და გამომძახებელი გადაწყვეტს.

მაგალითში `await` ფუნქციის გარეთ წერია. ეს მოდულებში მუშაობს და **top-level await** ჰქვია.

## მიყოლებით თუ ერთდროულად {#parallel}

ყოველი `await` ელოდება. თუ ორი ნაბიჯი ერთმანეთზე დამოკიდებული არ არის, ეს დროის ფუჭი ხარჯვაა:

```js title="parallel.js" runnable
const wait = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

async function oneByOne() {
  const user = await wait(50, "user");
  const news = await wait(50, "news");
  return [user, news];
}

async function together() {
  const [user, news] = await Promise.all([wait(50, "user"), wait(50, "news")]);
  return [user, news];
}

let start = performance.now();
await oneByOne();
const slow = performance.now() - start;

start = performance.now();
await together();
const fast = performance.now() - start;

console.log(fast < slow); // true
```

`oneByOne`-ს დაახლოებით 100 მილიწამი სჭირდება, `together`-ს კი დაახლოებით 50. `Promise.all` უკვე გაშვებულ promise-ებს იღებს და ყველას ელოდება.

| სიტუაცია                                       | ფორმა                              |
| ---------------------------------------------- | ---------------------------------- |
| მეორე ნაბიჯს პირველის შედეგი სჭირდება          | `await` ერთმანეთის მიყოლებით       |
| ნაბიჯები დამოუკიდებელია                        | `await Promise.all([...])`         |
| სია, რიგის დაცვით, გადატვირთვის გარეშე         | `for...of` `await`-ით              |
| სია, ყველა ერთდროულად                          | `await Promise.all(list.map(...))` |

## await ციკლებში {#loops}

`for...of` ციკლში `await` ყოველ გავლაზე ელოდება. `forEach` კი არა, რადგან ის თავისი callback-ის დაბრუნებულ promise-ებს ყურადღებას არ აქცევს:

```js runnable
const save = (n) => new Promise((resolve) => setTimeout(() => resolve(n * 10), 10));

const results = [];
for (const n of [1, 2, 3]) {
  results.push(await save(n));
}
console.log(results.join(", ")); // 10, 20, 30

const quick = await Promise.all([1, 2, 3].map((n) => save(n)));
console.log(quick.join(", ")); // 10, 20, 30
```

`map`-ის შემთხვევაში შედეგების თანმიმდევრობა შენარჩუნებულია, რომელი promise-იც არ უნდა დასრულდეს პირველი.

## რეალური გამოყენება {#uses}

```js title="submit.js"
async function submit(form) {
  button.disabled = true;
  try {
    const response = await fetch("/api/orders", { method: "POST", body: new FormData(form) });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    const order = await response.json();
    showMessage(`Order ${order.id} received`);
  } catch (error) {
    showMessage("Please try again later");
    console.error(error);
  } finally {
    button.disabled = false;
  }
}
```

ღილაკი ყველა შემთხვევაში თავისუფლდება. მომხმარებელი გასაგებ შეტყობინებას იღებს, დეტალები კი კონსოლში მიდის.

## ხშირი შეცდომები {#mistakes}

:::mistake[await-ის დავიწყება]
`const user = loadUser()` `user`-ში promise-ს დებს და `user.name` არის `undefined`. პირობებში უარესია: `if (isAllowed())` async ფუნქციისთვის ყოველთვის სრულდება, რადგან promise truthy-ა.
:::

:::mistake[forEach-ის გამოყენება async-თან]
`list.forEach(async (x) => await save(x))` ყველაფერს ერთდროულად იწყებს და მომდევნო ხაზი არ ელოდება. გამოიყენე `for...of` ან `Promise.all`.
:::

:::mistake[საჭიროების გარეშე სათითაოდ ლოდინი]
სამი დამოუკიდებელი მოთხოვნა მიყოლებით იმდენ დროს იკავებს, რამდენსაც სამივე ერთად შეკრებილი. ჯერ დაიწყე ისინი და `Promise.all`-ით დაელოდე.
:::

:::mistake[async ფუნქციის გამოძახება შეცდომების დამუშავების გარეშე]
თუ promise-ს არავინ ელოდება და `catch` არავინ მიაბა, წარუმატებლობა unhandled rejection-ად იქცევა.
:::

## პრაქტიკა {#practice}

::exercise{slug="async-load-profile"}

::exercise{slug="async-predict-order"}

::exercise{slug="async-fix-foreach"}

::exercise{slug="async-complete-try"}

::exercise{slug="async-what-returns"}

::exercise{slug="async-first-available"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
