---
title: ES მოდულები
summary: მოდული არის ფაილი, რომელიც თავად წყვეტს, რისი გამოყენება შეუძლიათ სხვებს. ამ გაკვეთილში ნახავ export-სა და import-ს ყველა ფორმით, რა არის live binding, რა თანმიმდევრობით ეშვება მოდულები და როგორ ჩატვირთო კოდი მხოლოდ საჭიროებისას.
objectives:
  - კოდის გაზიარება named და default export-ით
  - იმის ახსნა, რით განსხვავდება მოდული კლასიკური სკრიპტისგან
  - მოდულების გაშვების თანმიმდევრობის განსაზღვრა
  - მოდულების საჭიროებისამებრ ჩატვირთვა dynamic import-ით
---

## რატომ გვჭირდება მოდულები {#why}

ხუთი ათასი ხაზის მქონე ერთ ფაილში ყველაფერს ყველაფრის შეცვლა შეუძლია. ფუნქციის წაშლას ვერავინ ბედავს, რადგან შეიძლება სადმე გამოიყენებოდეს. ადრე რამდენიმე `<script>` ფაილს ერთი გლობალური სივრცე ჰქონდა და ორი ერთნაირი სახელის ცვლადი ერთმანეთს ჩუმად გადაეწერებოდა. მოდულები ორივე პრობლემას აგვარებს. თითოეულ ფაილს საკუთარი სივრცე აქვს, მის საზღვარზე კი ნათლად წერია, რა შედის და რა გამოდის.

:::beginner
წარმოიდგინე სახელოსნო დახლით. უკან ბევრი ხელსაწყო და ნახევრად მზა ნაწილია. მომხმარებელი მხოლოდ იმას ხედავს, რაც დახლზე დევს.

ფაილი ასეთი სახელოსნოა. `export` რაღაცას დახლზე დებს:

```js title="price.js"
const TAX = 0.18; // stays inside

export function withTax(price) {
  return price * (1 + TAX);
}
```

`import` კი იქიდან იღებს:

```js title="shop.js"
import { withTax } from "./price.js";

console.log(withTax(100)); // 118
```

`TAX`-ს გარედან ვერავინ ხედავს. თუ მას შეცვლი ან სახელს გადაარქმევ, სხვა არცერთი ფაილი არ გაფუჭდება.

რომ ბრაუზერმა ფაილი მოდულად აღიქვას, წერ:

```html
<script type="module" src="shop.js"></script>
```
:::

:::deep

## Live binding {#live-bindings}

Import ასლი კი არა, სხვა მოდულის ცვლადთან **ცოცხალი, მხოლოდ წასაკითხი კავშირია**. თუ მას ექსპორტის მოდული ცვლის, ახალ მნიშვნელობას ყველა იმპორტის მოდული ხედავს. თავად მათ მისთვის მნიშვნელობის მინიჭება არ შეუძლიათ:

```js title="counter.js"
export let count = 0;
export function increase() {
  count++;
}
```

```js title="main.js"
import { count, increase } from "./counter.js";

console.log(count); // 0
increase();
console.log(count); // 1
count = 5; // TypeError: Assignment to constant variable.
```

## სამი ფაზა {#phases}

სანამ რომელიმე ხაზი შესრულდება, ძრავა ყველა ფაილს კითხულობს და მათ import-ებს მიჰყვება (**construction**), export-ებს import-ებთან აკავშირებს (**linking**) და მხოლოდ ამის შემდეგ უშვებს კოდს (**evaluation**). ამიტომ მუშაობს `import` მხოლოდ ფიქსირებული ტექსტით და ზედა დონეზე, და ამიტომ გვატყობინებს შეცდომით დაწერილ სახელზე პროგრამის დაწყებამდე. ეს ფიქსირებული სტრუქტურა bundler-ებს გამოუყენებელი export-ების გამოტოვების საშუალებასაც აძლევს, რასაც **tree shaking** ჰქვია.

## წრეები {#cycles}

თუ `a.js` `b.js`-იდან აიმპორტებს და `b.js` `a.js`-იდან, ერთ-ერთი პირველი ეშვება და მეორის ცვლადებს ჯერ ინიციალიზებულს ვერ პოულობს. `function`-ით გამოცხადებული ფუნქციები მუშაობს, რადგან hoisting მოქმედებს, `const` და `class` კი `ReferenceError`-ს იწვევს. სანამ მნიშვნელობები მხოლოდ მოგვიანებით, ფუნქციების შიგნით გამოიყენება, წრე უწყინარია. თუმცა ის ჩვეულებრივ იმას ნიშნავს, რომ საერთო ნაწილის ადგილი მესამე ფაილშია.

## Top-level await {#top-level-await}

მოდულში `await`-ის გამოყენება ფუნქციის გარეთაც შეგიძლია. ყველა, ვინც ამ მოდულს აიმპორტებს, მას ელოდება. კონფიგურაციისთვის ეს მოსახერხებელია, მაგრამ მთელი აპლიკაციის გაშვება შეიძლება დააყოვნოს.
:::

## export-ისა და import-ის ფორმები {#forms}

```js title="math.js"
export const PI = 3.14159; // directly with the declaration
export function area(radius) {
  return PI * radius ** 2;
}

function helper() {}
export { helper as internalHelper }; // later, under a different name

export default class Circle {} // at most one per file
```

```js title="use.js"
import Circle from "./math.js"; // default: choose the name freely, without brackets
import { PI, area } from "./math.js"; // named: exactly this name
import { area as circleArea } from "./math.js"; // renamed
import * as math from "./math.js"; // everything as one object: math.PI
import "./styles-setup.js"; // only run it, without importing anything
```

| Named export                                | Default export                                      |
| ------------------------------------------- | --------------------------------------------------- |
| ფაილში ნებისმიერი რაოდენობა                 | ფაილში ერთი                                         |
| სახელი ფიქსირებულია, ბეჭდვის შეცდომა ჩანს   | ყველას შეუძლია სხვა სახელი დაარქვას                 |
| რედაქტორს import-ის თავისით დამატება შეუძლია | გავრცელებულია, როცა ფაილში ზუსტად ერთი რამაა       |

ბევრი გუნდი named export-ს ამჯობინებს, რადგან ასე ერთ რამეს ყველგან ერთი სახელი ჰქვია.

## რა არის მოდულში სხვანაირად {#differences}

| კლასიკური სკრიპტი                     | მოდული                                             |
| ------------------------------------- | -------------------------------------------------- |
| ზედა დონის ცვლადები გლობალურია        | ცვლადები ფაილს ეკუთვნის                            |
| Strict mode მხოლოდ მოთხოვნით          | ყოველთვის strict mode                              |
| ზედა დონეზე `this` არის `window`      | ზედა დონეზე `this` არის `undefined`                |
| გვერდის წაკითხვას ბლოკავს             | წაკითხვის შემდეგ ეშვება, თითქოს `defer` ჰქონდეს    |
| ყოველ ჩართვაზე ეშვება                 | **ერთხელ** ეშვება, რამდენჯერაც არ უნდა დააიმპორტო  |

ბოლო ხაზი მნიშვნელოვანია. მოდული მხოლოდ ერთხელ სრულდება და ყველა ფაილი ერთსა და იმავე შედეგს იზიარებს. ამიტომ მასში არსებული ცვლადი საერთო მდგომარეობაა.

## რა თანმიმდევრობით ეშვება? {#order}

დამოკიდებულებები ყოველთვის პირველია. მოდული, რომელიც რაღაცას აიმპორტებს, ელოდება, სანამ ყველა დაიმპორტებული დასრულდება, import ხაზების თანმიმდევრობით. ამის წარმოდგენა რამდენიმე ხაზით შეგიძლია:

```js title="order.js" runnable
const imports = {
  "main.js": ["cart.js", "user.js"],
  "cart.js": ["price.js"],
  "user.js": ["price.js"],
  "price.js": [],
};
const finished = new Set();

function run(name) {
  if (finished.has(name)) return; // every module runs only once
  finished.add(name);
  imports[name].forEach(run);
  console.log(name); // price.js, then cart.js, then user.js, then main.js
}

run("main.js");
```

`price.js` ორჯერ არის საჭირო, მაგრამ მხოლოდ ერთხელ ეშვება.

## ჩატვირთვა საჭიროებისას {#dynamic}

`import(...)` ფუნქციის სახით promise-ს აბრუნებს. მისი დახმარებით დიდ ნაწილებს მხოლოდ მაშინ ტვირთავ, როცა ვინმეს სჭირდება:

```js title="editor.js"
button.addEventListener("click", async () => {
  const { openEditor } = await import("./editor-module.js");
  openEditor();
});
```

Default export ამ დროს სახელით `default` მოიძებნება: `const { default: Chart } = await import("./chart.js")`.

## მისამართები {#paths}

| ფორმა                | მნიშვნელობა                                                              |
| -------------------- | ------------------------------------------------------------------------ |
| `"./price.js"`       | იმავე საქაღალდეში. ბრაუზერსა და Node.js-ს ფაილის გაფართოება სჭირდება     |
| `"../shared/log.js"` | ერთი საქაღალდით ზემოთ                                                    |
| `"lodash-es"`        | პაკეტი. მას Node.js და bundler-ები პოულობს, ბრაუზერი კი მხოლოდ import map-ით |

## ხშირი შეცდომები {#mistakes}

:::mistake[ფრჩხილების არევა]
`import area from "./math.js"` default export-ს ითხოვს. Named export-ს ფრჩხილები სჭირდება: `import { area } from "./math.js"`.
:::

:::mistake[გვერდის ფაილად გახსნა]
`file://`-ის შემთხვევაში ბრაუზერი მოდულების ჩატვირთვაზე უარს ამბობს. გამოიყენე development სერვერი.
:::

:::mistake[გაფართოების დავიწყება]
`import "./price"` ბევრ bundler-თან მუშაობს, ბრაუზერსა და Node.js-ში კი არა.
:::

:::mistake[ერთი ფაილი, რომელიც ყველაფერს თავიდან აექსპორტებს]
დიდი `index.js` ასობით `export *`-ით გაშვებას ანელებს და წრეებს ქმნის. პირდაპირ იმ ფაილიდან დააიმპორტე, რომელშიც ფუნქციაა.
:::

## პრაქტიკა {#practice}

::exercise{slug="modules-public-surface"}

::exercise{slug="modules-predict-binding"}

::exercise{slug="modules-fix-shared-state"}

::exercise{slug="modules-complete-imports"}

::exercise{slug="modules-true-statements"}

::exercise{slug="modules-load-order"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
