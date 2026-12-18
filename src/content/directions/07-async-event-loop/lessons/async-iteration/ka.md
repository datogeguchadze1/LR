---
title: ასინქრონული იტერაცია
summary: ზოგი მონაცემი ნაწილ-ნაწილ მოდის, მაგალითად გრძელი სიის გვერდები ან დიდი ფაილის ხაზები. Async generator ასეთ მიმდევრობას ქმნის, for await კი გადის მას. ამ გაკვეთილში ნახავ, როგორ დაამუშავო მონაცემი, სანამ დანარჩენი ჯერ კიდევ გზაშია.
objectives:
  - ასინქრონული მიმდევრობის გავლა for await-ით
  - async generator-ის დაწერა, რომელიც მონაცემს საჭიროებისამებრ ტვირთავს
  - stream-ის ნაწილებად დამუშავება
  - სწორი არჩევანი for await-ს, Promise.all-სა და ჩვეულებრივ ციკლს შორის
---

## რატომ არის ეს მნიშვნელოვანი {#why}

სერვერი იშვიათად გადმოგვცემს ათი ათას ჩანაწერს ერთად. ის ასეულებისგან შემდგარ გვერდებს გვაწვდის. თუ ყველას ჩატვირთავ, სანამ რამეს აჩვენებ, მომხმარებელი დიდხანს იცდის, მას კი, შესაძლოა, მხოლოდ პირველი ათი უნდოდა. ასინქრონული იტერაცია საშუალებას გაძლევს, "ყველა ჩანაწერზე" მარტივი ციკლი დაწერო, ფონზე კი მხოლოდ იმდენი გვერდი ჩაიტვირთება, რამდენიც ნამდვილად საჭიროა.

:::beginner
ორ იდეას უკვე იცნობ: **generator** მნიშვნელობებს ერთმანეთის მიყოლებით ქმნის, **`await`** კი შედეგს ელოდება. **Async generator** მათ აერთიანებს. ის მნიშვნელობებს ქმნის და თითოეულის წინ ლოდინი შეუძლია.

```js runnable
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function* deliveries() {
  yield "bread";
  await wait(20);
  yield "milk";
  await wait(20);
  yield "eggs";
}

for await (const item of deliveries()) {
  console.log(item); // bread, then milk, then eggs
}

console.log("all delivered"); // all delivered
```

`for await` თითოეულ მიწოდებას ელოდება და შემდეგ თავის ბლოკს ასრულებს. პროგრამა ციკლის ქვემოთ მხოლოდ მაშინ გრძელდება, როცა მეტი აღარაფერი მოდის.

რადგან ის ელოდება, `for await`-ის გამოყენება მხოლოდ `async` ფუნქციაში ან მოდულის ზედა დონეზე შეიძლება.
:::

:::deep

## პროტოკოლი {#protocol}

Async iterable-ს მეთოდი აქვს გასაღებით `Symbol.asyncIterator`. მისი iterator-ის `next()` აბრუნებს **promise**-ს `{ value, done }`-ისთვის. `for await` ჯერ ამ მეთოდს ეძებს. თუ ის არ არის, ჩვეულებრივ `Symbol.iterator`-ს იყენებს და თითოეულ მნიშვნელობას `await`-ით ელოდება. ამიტომ ის promise-ების მასივთანაც მუშაობს.

```js runnable
const list = [Promise.resolve("a"), "b"];

for await (const value of list) {
  console.log(value); // a, then b
}
```

თუმცა ასეთ მასივში შეცდომებს მოერიდე. თუ მეორე promise უარყოფილი გახდა, სანამ ციკლი ჯერ კიდევ პირველს ელოდება, rejection დაუმუშავებლად ითვლება. უკვე გაშვებული promise-ებისთვის სწორი ხელსაწყო `Promise.all`-ია.

## ერთმანეთის მიყოლებით {#sequential}

Async generator `next()`-ის გამოძახებებს მკაცრად რიგრიგობით ამუშავებს. თუ `next()`-ს ლოდინის გარეშე რამდენჯერმე გამოიძახებ, მოთხოვნები რიგში დგება. ტემპს, შესაბამისად, მომხმარებელი განსაზღვრავს. სანამ ციკლის ბლოკი დაკავებულია, generator არ აგრძელებს. ამ ქცევას **backpressure** ჰქვია და ის მეხსიერებაში მონაცემის დაგროვებას გვაცილებს.

## დასუფთავება {#cleanup}

თუ ციკლს `break`-ით, `return`-ით ან შეცდომის გამო ტოვებ, `for await` generator-ზე `return()`-ს იძახებს და მას ელოდება. ამიტომ კავშირების დასახურად სწორი ადგილი `finally` ბლოკია:

```js runnable
async function* readings() {
  try {
    let n = 0;
    while (true) yield n++;
  } finally {
    console.log("connection closed"); // connection closed
  }
}

for await (const n of readings()) {
  if (n === 2) break;
}
```
:::

## გვერდების ჩატვირთვა {#pagination}

ტიპური გამოყენებაა სია, რომელსაც სერვერი გვერდებად გვაწვდის. Generator გვერდებს მალავს, მომხმარებელი კი მხოლოდ ჩანაწერებს ხედავს:

```js title="pages.js" runnable
const pages = { 1: { items: ["a", "b"], next: 2 }, 2: { items: ["c", "d"], next: 3 }, 3: { items: ["e"], next: null } };
let requests = 0;

async function loadPage(number) {
  requests++;
  return pages[number];
}

async function* allItems() {
  let number = 1;
  while (number !== null) {
    const page = await loadPage(number);
    yield* page.items;
    number = page.next;
  }
}

const firstThree = [];
for await (const item of allItems()) {
  firstThree.push(item);
  if (firstThree.length === 3) break;
}

console.log(firstThree.join(", ")); // a, b, c
console.log(requests); // 2
```

მესამე გვერდი არასდროს მოგვითხოვია, რადგან ციკლი მანამდე დასრულდა. `Promise.all`-ის ან მასივის შემთხვევაში ჯერ ყველაფრის ჩატვირთვა მოგვიწევდა.

## Stream-ის დამუშავება {#streams}

`fetch`-ის პასუხის ტანი stream-ია. მისი წაკითხვა მაშინაც შეგიძლია, როცა დანარჩენი ჯერ კიდევ გადმოდის:

```js title="progress.js"
async function* readChunks(response) {
  const reader = response.body.getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return;
      yield value;
    }
  } finally {
    reader.releaseLock();
  }
}

const response = await fetch("/big-file.csv");
const total = Number(response.headers.get("content-length"));
let received = 0;

for await (const chunk of readChunks(response)) {
  received += chunk.length;
  showProgress(received / total);
}
```

Node.js-სა და ახალ ბრაუზერებში თავად stream არის async iterable, ამიტომ საკმარისია `for await (const chunk of response.body)`.

## ჯაჭვად გადაბმული ნაბიჯები {#pipeline}

Async generator-ების გადაბმა ისევე შეიძლება, როგორც ჩვეულებრივისა. თითოეული ნაბიჯი მიმდევრობას იღებს და ახალს ქმნის:

```js title="pipeline.js" runnable
async function* numbers() {
  for (let n = 1; n <= 6; n++) yield n;
}

async function* filter(source, test) {
  for await (const value of source) if (test(value)) yield value;
}

async function* map(source, change) {
  for await (const value of source) yield change(value);
}

const even = filter(numbers(), (n) => n % 2 === 0);
const labels = map(even, (n) => `#${n}`);

const result = [];
for await (const label of labels) result.push(label);
console.log(result.join(" ")); // #2 #4 #6
```

გზაში ყოველთვის მხოლოდ ერთი მნიშვნელობაა. მილიონობით ხაზთანაც ეს ისევე კარგად მუშაობს.

## როდის რომელი ხელსაწყო? {#choice}

| სიტუაცია                                                       | რა უხდება                   |
| -------------------------------------------------------------- | --------------------------- |
| დამოუკიდებელი მოთხოვნების ცნობილი რაოდენობა                    | `Promise.all`               |
| სია, სადაც ყოველი ნაბიჯი წინას ელოდება                         | `for...of` `await`-ით       |
| მიმდევრობა, რომლის მნიშვნელობებიც დროთა განმავლობაში მოდის     | `for await`                 |
| გვერდები, stream-ები, შეტყობინებები, იმდენი, რამდენიც საჭიროა  | Async generator             |
| დაწკაპუნება და კლავიშის დაჭერა                                 | `addEventListener`          |

## ხშირი შეცდომები {#mistakes}

:::mistake[for await-ის გამოყენება მოთხოვნების დასაჩქარებლად]
`for await (const r of urls.map(load))` ყველაფერს იწყებს, მაგრამ შედეგებს რიგით ამუშავებს და შეცდომები შეიძლება დაიკარგოს. ერთდროული მოთხოვნებისთვის გამოიყენე `Promise.all`.
:::

:::mistake[Async generator-ის გაშლა]
`[...allItems()]` `TypeError`-ს იწვევს, რადგან spread-მა მხოლოდ სინქრონული პროტოკოლი იცის. მნიშვნელობები `for await` ციკლით შეაგროვე ან გამოიყენე `Array.fromAsync`.
:::

:::mistake[ციკლში await-ის დავიწყება]
`for (const x of asyncGenerator())` ასევე `TypeError`-ს იწვევს. სიტყვა `await` `for`-ის შემდეგ იწერება.
:::

:::mistake[ნაწილის მთლიან ხაზად ჩათვლა]
Stream-ის ნაწილები ნებისმიერ ადგილას სრულდება, შუა სიტყვაშიც კი. დაუსრულებელი ნარჩენი შეინახე, სანამ მომდევნო ნაწილი მოვა.
:::

## პრაქტიკა {#practice}

::exercise{slug="async-iteration-pages"}

::exercise{slug="async-iteration-predict-pace"}

::exercise{slug="async-iteration-fix-collect"}

::exercise{slug="async-iteration-complete-loop"}

::exercise{slug="async-iteration-choose"}

::exercise{slug="async-iteration-lines"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
