---
title: Web Worker-ები
summary: ასინქრონული კოდი დაბლოკვის გარეშე ელოდება, გრძელი გამოთვლა კი გვერდს მაინც ყინავს. Web worker JavaScript-ს მეორე ნაკადზე უშვებს. ამ გაკვეთილში ნახავ, როგორ გაუშვა ის, როგორ ცვლის ორი მხარე შეტყობინებებს და როდის ღირს ეს ძალისხმევა.
objectives:
  - იმის ახსნა, რატომ ვერ გვეხმარება async და await მძიმე გამოთვლებში
  - worker-ის გაშვება და მასთან შეტყობინებების გაცვლა
  - იმის ჩამოთვლა, რისი გაგზავნა შეიძლება worker-თან და რისი არა
  - იმის გადაწყვეტა, როდის ამართლებს worker თავის ფასს
---

## რატომ გვჭირდება worker {#why}

ბრაუზერში გვერდი და შენი JavaScript ერთ ნაკადს (thread) იზიარებს. სანამ გამოთვლა მიდის, სხვა არაფერი ხდება: ვერც გადაახვევ, ვერც აკრეფ, ანიმაციაც ჩერდება. ყველაფერი, რაც დაახლოებით 50 მილიწამს აღემატება, შესამჩნევია. ასი ათასი ხაზის მქონე ფაილი ან დიდი სურათის ფილტრაცია ადვილად იკავებს წამებს. `async` ამას არ ცვლის, რადგან ის მხოლოდ ლოდინს აწესრიგებს. აქ კი არაფერია დასალოდებელი. ვიღაცამ სამუშაო უნდა შეასრულოს.

:::beginner
წარმოიდგინე პატარა რესტორანი ერთი თანამშრომლით, რომელიც შეკვეთებსაც იღებს და საჭმელსაც ამზადებს. სანამ ის სამზარეულოშია, სტუმრებს არავინ პასუხობს. **Web worker** სამზარეულოში მდგომი მზარეულია. თანამშრომელი სარკმელში შეკვეთის ფურცელს აწვდის, სტუმრების მომსახურებას აგრძელებს და მზა კერძს მოგვიანებით იმავე სარკმლიდან იღებს.

სარკმლის გარდა მათ საერთო არაფერი აქვთ. ისინი მხოლოდ შეტყობინებებით ურთიერთობენ:

```js title="page.js"
const worker = new Worker("worker.js");

worker.postMessage(1000000); // pass in the order

worker.addEventListener("message", (event) => {
  console.log("result:", event.data); // receive the dish
});
```

```js title="worker.js"
self.addEventListener("message", (event) => {
  let sum = 0;
  for (let i = 1; i <= event.data; i++) sum += i;
  self.postMessage(sum);
});
```

გამოთვლა ცალკე ფაილშია. სანამ ის მიდის, გვერდი მოქმედებებზე პასუხს აგრძელებს.
:::

:::deep

## საკუთარი სამყარო {#isolation}

Worker-ს საკუთარი გლობალური ობიექტი, საკუთარი heap და საკუთარი event loop აქვს. იქ არ არის `window`, არ არის `document` და გვერდის ცვლადებთან წვდომა. ხელმისაწვდომია `fetch`, ტაიმერები, `crypto`, IndexedDB, `OffscreenCanvas` და თავად ენა. რადგან არაფერია საერთო, მრავალნაკადიანი პროგრამების ტიპური შეცდომები, როცა ორი ნაკადი ერთსა და იმავე ცვლადს ერთდროულად ცვლის, ვერ მოხდება.

## კოპირება და გადაცემა {#transfer}

`postMessage` მონაცემს **structured clone** ალგორითმით აკოპირებს. დიდი მონაცემის შემთხვევაში ეს ორივე მხარეს დროს ხარჯავს. `ArrayBuffer` ამის ნაცვლად შეიძლება **გადაეცეს** (transfer). მისი მეხსიერება მფლობელს კოპირების გარეშე იცვლის და გამგზავნ მხარეს მისი გამოყენება აღარ შეიძლება.

```js runnable
const buffer = new ArrayBuffer(8);
const moved = structuredClone(buffer, { transfer: [buffer] });

console.log(moved.byteLength); // 8
console.log(buffer.byteLength); // 0
```

`postMessage`-თანაც ასევე მუშაობს: `worker.postMessage(buffer, [buffer])`.

## საერთო მეხსიერება {#shared-memory}

`SharedArrayBuffer` ერთდროულად რამდენიმე ნაკადისთვის ჩანს. ამ დროს წვდომა `Atomics`-ით უნდა შეთანხმდეს. Spectre სისუსტის გამო ბრაუზერები ამას მხოლოდ იმ გვერდებზე უშვებენ, რომლებიც `Cross-Origin-Opener-Policy` და `Cross-Origin-Embedder-Policy` header-ებით იზოლირებულია. ჩვეულებრივ აპლიკაციას ეს იშვიათად სჭირდება.
:::

## რისი გაგზავნა შეიძლება {#what-can-be-sent}

| იგზავნება                                           | არ იგზავნება                            |
| --------------------------------------------------- | --------------------------------------- |
| ტექსტი, რიცხვი, მასივი, უბრალო ობიექტი              | ფუნქციები                               |
| `Date`, `Map`, `Set`, typed array, `Blob`, `File`   | DOM ელემენტები                          |
| ჩადგმული და წრიული სტრუქტურები                      | კლასის instance-ის მეთოდები             |

Worker ყოველთვის ასლს იღებს. იქ გაკეთებული ცვლილება საწყისზე არ მოქმედებს:

```js runnable
const original = { list: [1, 2] };
const received = structuredClone(original); // what postMessage does

received.list.push(3);
console.log(original.list.length); // 2

try {
  structuredClone({ run: () => 1 });
} catch (error) {
  console.log(error.name); // DataCloneError
}
```

## გაშვება, შეცდომები და გაჩერება {#lifecycle}

```js title="page.js"
const worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });

worker.addEventListener("error", (event) => {
  console.error(`${event.filename}:${event.lineno} ${event.message}`);
});

worker.terminate(); // stops immediately, even in the middle of a calculation
```

`type: "module"`-ის შემთხვევაში worker-ში `import`-ის გამოყენება შეგიძლია. ისეთი bundler-ები, როგორიცაა Vite, `new URL(...)`-იან ფორმას ცნობს და ფაილს სწორად ფუთავს. თავად worker-ის შიგნიდან მას `self.close()` ასრულებს.

## პასუხების კითხვებთან დაკავშირება {#protocol}

შეტყობინება ფუნქციის გამოძახება არ არის. თუ რამდენიმე შეკვეთა ერთდროულად მიმდინარეობს, პასუხი თავისთავად არ გვეუბნება, რომელს ეკუთვნის. ამას ნომერი აგვარებს, promise კი მოსახერხებელს ხდის:

```js title="client.js" runnable
function createClient(port) {
  const open = new Map();
  let nextId = 1;

  port.onmessage = ({ data }) => {
    open.get(data.id)(data.result);
    open.delete(data.id);
  };

  return (value) =>
    new Promise((resolve) => {
      const id = nextId++;
      open.set(id, resolve);
      port.postMessage({ id, value });
    });
}

// A stand-in for a worker that squares numbers
const port = {
  postMessage: ({ id, value }) => setTimeout(() => port.onmessage({ data: { id, result: value ** 2 } }), 5),
};

const square = createClient(port);
const results = await Promise.all([square(3), square(5)]);
console.log(results.join(", ")); // 9, 25
```

პატარა ბიბლიოთეკები, მაგალითად Comlink, ამას შენ მაგივრად აკეთებს და worker-ის გამოძახება async ფუნქციის გამოძახებას ემსგავსება.

## როდის ღირს? {#when}

Worker-ის გაშვებას რამდენიმე მილიწამი და მეხსიერება სჭირდება, ყოველი შეტყობინება კი კოპირდება. ამიტომ ორი კითხვა დასვი: ნამდვილად აკავებს თუ არა სამუშაო პროცესორს შესამჩნევი დროით და საკმარისად მცირეა თუ არა შეტყობინებაში აღსაწერად?

| უხდება                                            | არ უხდება                                            |
| ------------------------------------------------- | ---------------------------------------------------- |
| დიდი ფაილების წაკითხვა და ანალიზი                 | სერვერის ლოდინი, რასაც `fetch` ისედაც აკეთებს        |
| სურათის, ხმისა და ვიდეოს დამუშავება               | გვერდის შეცვლა, რადგან DOM იქ არ არის                |
| დაშიფვრა, შეკუმშვა, დიდ მონაცემებში ძებნა         | რამდენიმე მილიწამიანი გამოთვლა                       |

თუ worker განმეორებით გჭირდება, ცოცხალი დატოვე. ბევრი დავალებისთვის რამდენიმე worker საკმარისია, რომლებიც რიგრიგობით მუშაობს. `navigator.hardwareConcurrency` პროცესორის ბირთვების რაოდენობას გეუბნება.

## ალტერნატივა: მცირე პორციები {#chunks}

თუ worker ზედმეტი იქნებოდა, შეგიძლია სამუშაო დაყო და შუალედებში ბრაუზერს ამოსუნთქვის საშუალება მისცე:

```js title="chunks.js" runnable
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

async function sumInPortions(numbers, size = 1000) {
  let sum = 0;
  for (let i = 0; i < numbers.length; i += size) {
    for (const n of numbers.slice(i, i + size)) sum += n;
    await pause(); // clicks and drawing get their turn
  }
  return sum;
}

console.log(await sumInPortions(Array.from({ length: 5000 }, (_, i) => i + 1))); // 12502500
```

## ხშირი შეცდომები {#mistakes}

:::mistake[გვერდთან მიმართვა worker-იდან]
Worker-ში `document` განსაზღვრული არ არის. შედეგი უკან გაგზავნე და გვერდმა აჩვენოს.
:::

:::mistake[რწმენა, რომ async სამუშაოს სხვა ნაკადზე გადაიტანს]
`async` ფუნქცია გრძელი ციკლით გვერდს ისევე ბლოკავს, როგორც ნებისმიერი სხვა. მეორე ნაკადს მხოლოდ worker იყენებს.
:::

:::mistake[ყოველი პატარა დავალებისთვის ახალი worker-ის შექმნა]
ამ დროს გაშვებას გამოთვლაზე მეტი დრო სჭირდება. ერთი worker ხელახლა გამოიყენე და დაასრულე, როცა აღარ არის საჭირო.
:::

:::mistake[ზედმეტად ბევრი მონაცემის გაგზავნა]
თუ პაწაწინა გამოთვლისთვის უზარმაზარ ობიექტს აგზავნი, კოპირება გამოთვლაზე დიდხანს გრძელდება. მხოლოდ საჭირო გააგზავნე ან buffer-ები transfer-ით გადაეცი.
:::

## პრაქტიკა {#practice}

::exercise{slug="workers-split-work"}

::exercise{slug="workers-predict-clone"}

::exercise{slug="workers-fix-answers"}

::exercise{slug="workers-complete-messages"}

::exercise{slug="workers-when-useful"}

::exercise{slug="workers-request-ids"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
