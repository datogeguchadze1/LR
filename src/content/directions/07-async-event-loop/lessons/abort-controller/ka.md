---
title: სამუშაოს გაუქმება
summary: Promise-ის გაუქმება შეუძლებელია, მის უკან მდგომი სამუშაოსი კი ხშირად შეიძლება. AbortController გაჩერების სიგნალს უგზავნის მოთხოვნებს, ტაიმერებსა და event listener-ებს. ამ გაკვეთილში ნახავ, როგორ გამოიყენო ის და როგორ დაწერო საკუთარი ფუნქცია, რომელიც მასზე რეაგირებს.
objectives:
  - მოთხოვნის ან საკუთარი ოპერაციის გაუქმება AbortController-ით
  - გაუქმების გარჩევა ნამდვილი შეცდომისგან
  - signal-ის მიმღები ფუნქციის დაწერა
  - იმის თავიდან აცილება, რომ მოძველებული პასუხი ახალს გადაეწეროს
---

## რატომ არის გაუქმება მნიშვნელოვანი {#why}

მომხმარებელი საძიებო ველში კრეფს "tea". ყოველი ასოს შემდეგ მოთხოვნა იგზავნება, სულ სამი. თუ "t"-ს პასუხი ბოლო მოვა, ის სწორ შედეგს გადაეწერება. ან ვიღაცამ გვერდი გახსნა, გადაიფიქრა და წავიდა, დიდი ფაილი კი ფონზე ისევ იტვირთება. ორივე შემთხვევაში ვიღაცამ უნდა თქვას: "გაჩერდი, ეს აღარ მჭირდება".

:::beginner
**AbortController** ერთღილაკიან პულტს ჰგავს. მას ორი ნაწილი აქვს:

- **signal**, რომელსაც ოპერაციას აძლევ, რომ უსმენდეს
- მეთოდი **`abort()`**, ანუ ღილაკი

```js runnable
const controller = new AbortController();
const { signal } = controller;

console.log(signal.aborted); // false

signal.addEventListener("abort", () => console.log("stopping")); // stopping
controller.abort();

console.log(signal.aborted); // true
```

`fetch`-ს ასეთი signal ესმის. გადასცემ მას და მოთხოვნის გაჩერება ნებისმიერ დროს შეგიძლია:

```js
const controller = new AbortController();

fetch("/big-file", { signal: controller.signal });

cancelButton.addEventListener("click", () => controller.abort());
```

ღილაკი მხოლოდ ერთხელ მუშაობს. ახალი ოპერაციისთვის ახალი controller გჭირდება.
:::

:::deep

## მიზეზი {#reason}

`abort(reason)`-ს შეუძლია მნიშვნელობა გადასცეს, რომელიც შემდეგ `signal.reason`-შია. არგუმენტის გარეშე ეს არის `DOMException` სახელით `AbortError`. ფუნქციები, რომლებიც შეთანხმებებს იცავს, თავის promise-ს ზუსტად ამ მიზეზით უარყოფს. `signal.throwIfAborted()` მას შეცდომად იწვევს, რაც გრძელი ფუნქციის ნაბიჯებს შორის შემოწმებას ძალიან ამოკლებს.

```js runnable
const controller = new AbortController();
controller.abort(new Error("user left the page"));

try {
  controller.signal.throwIfAborted();
} catch (error) {
  console.log(error.message); // user left the page
}

const plain = AbortSignal.abort();
console.log(plain.reason.name); // AbortError
```

## მზა და გაერთიანებული signal-ები {#combining}

`AbortSignal.timeout(ms)` გარკვეული დროის შემდეგ თავისით ამოქმედდება, მიზეზად კი `TimeoutError` აქვს. `AbortSignal.any([a, b])` მაშინ ამოქმედდება, როცა რამდენიმე signal-იდან ერთ-ერთი ამოქმედდება. ერთად ისინი გამოხატავს: "მაქსიმუმ ხუთი წამი, ან სანამ მომხმარებელი გააუქმებს":

```js
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);
const response = await fetch(url, { signal });
```

## გაუქმება თხოვნაა {#cooperative}

გაუქმებული signal არაფერს აიძულებს. ის მხოლოდ ატყობინებს. გაშვებული JavaScript კოდის გარედან შეწყვეტა შეუძლებელია, ამიტომ ყოველმა ფუნქციამ თავად უნდა მოახდინოს რეაგირება. `fetch`-ის შემთხვევაში ბრაუზერი კავშირს ხურავს, მაგრამ სერვერს დავალება შეიძლება უკვე შესრულებული ჰქონდეს. გაუქმება არასდროს გამოიყენო რამის უკან დასაბრუნებლად.
:::

## გაუქმებული არ ნიშნავს ჩაშლილს {#abort-error}

თუ ოპერაცია გაუქმდა, მისი promise უარყოფილია. მომხმარებლისთვის კი ეს შეცდომა არ არის, რადგან თავად უნდოდა. სანამ შეტყობინებას აჩვენებ, სახელი შეამოწმე:

```js title="load.js" runnable
function load(signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve("data"), 200);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

const controller = new AbortController();
setTimeout(() => controller.abort(), 20);

try {
  await load(controller.signal);
} catch (error) {
  if (error.name === "AbortError") console.log("cancelled, nothing to do"); // cancelled, nothing to do
  else console.log(`real problem: ${error.message}`);
}
```

## signal-ის მიმღები ფუნქციის დაწერა {#own-functions}

ამას ოთხი ნაბიჯი სჭირდება:

1. თუ signal უკვე გაუქმებულია, საერთოდ ნუ დაიწყებ.
2. როცა `abort` მოვა, დაალაგე: გააუქმე ტაიმერები, დახურე კავშირები.
3. Promise `signal.reason`-ით უარყავი.
4. როცა სამუშაო ჩვეულებრივად დასრულდება, listener წაშალე.

```js title="wait.js" runnable
function wait(ms, { signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(signal.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve("done");
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

console.log(await wait(10)); // done

const early = wait(1000, { signal: AbortSignal.timeout(20) });
console.log(await early.catch((error) => error.name)); // TimeoutError
```

Signal არასავალდებულოა და, როგორც `fetch`-ში, პარამეტრების ობიექტის ნაწილია. თუ შენი ფუნქცია მხოლოდ signal-ის მიმღებ სხვა ფუნქციებს იძახებს, საკმარისია signal გადასცე.

## Listener-ების ერთიანად წაშლა {#listeners}

`addEventListener`-იც იღებს signal-ს. ამ დროს ერთი `abort()` ნებისმიერი რაოდენობის listener-ს შლის და `removeEventListener`-ისთვის ფუნქციების შენახვა აღარ გჭირდება:

```js title="dialog.js"
function openDialog(dialog) {
  const controller = new AbortController();
  const { signal } = controller;

  document.addEventListener("keydown", onKey, { signal });
  window.addEventListener("resize", onResize, { signal });
  dialog.addEventListener("click", onClick, { signal });

  return () => controller.abort(); // removes all three
}
```

## მხოლოდ ბოლო პასუხი ითვლება {#latest}

დასაწყისში ნახსენებ ძებნაში ყოველი ახალი მოთხოვნა წინას აუქმებს:

```js title="search.js"
let current;

async function search(text) {
  current?.abort();
  current = new AbortController();

  try {
    const response = await fetch(`/search?q=${encodeURIComponent(text)}`, { signal: current.signal });
    showResults(await response.json());
  } catch (error) {
    if (error.name !== "AbortError") showError(error);
  }
}
```

მოძველებული პასუხი დაგვიანებით ვეღარ მოვა, რადგან მისი მოთხოვნა გაჩერებულია. Debounce-თან ერთად ზედმეტი მოთხოვნა საერთოდ არ იგზავნება.

## ხშირი შეცდომები {#mistakes}

:::mistake[Controller-ის ხელახლა გამოყენება]
`abort()`-ის შემდეგ signal გაუქმებული რჩება. იმავე signal-ით მეორე `fetch` მაშინვე იშლება. ყოველი ოპერაციისთვის ახალი controller შექმენი.
:::

:::mistake[გაუქმების შემდეგ შეცდომის ჩვენება]
"გაუქმებაზე" დაჭერის შემდეგ "რაღაც არასწორად წავიდა" ადამიანს აბნევს. `AbortError` ცალკე დაამუშავე.
:::

:::mistake[signal-ის მხოლოდ დასაწყისში შემოწმება]
`signal.aborted` მხოლოდ მიმდინარე მომენტს აჩვენებს. გრძელ ფუნქციაში ყოველი `await`-ის შემდეგ ხელახლა შეამოწმე, ან signal შემდეგ გადაეცი.
:::

:::mistake[ისეთი დავალების გაუქმება, რომელიც რაღაცას ცვლის]
გაუქმებული `POST` შეიძლება მაინც შესრულებულიყო. ნუ ჩათვლი, რომ არაფერი მომხდარა, სერვერს მდგომარეობა ჰკითხე.
:::

## პრაქტიკა {#practice}

::exercise{slug="abort-cancellable-wait"}

::exercise{slug="abort-predict-state"}

::exercise{slug="abort-fix-reuse"}

::exercise{slug="abort-complete-listener"}

::exercise{slug="abort-what-is-true"}

::exercise{slug="abort-latest-only"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
