---
title: Scope და Execution Context
summary: Scope წყვეტს, რომელ სახელებს ხედავს კოდის ნაწილი. Call stack წყვეტს, რომელი ფუნქცია სრულდება და სად უნდა დაბრუნდეს. ერთად ისინი ხსნიან, როგორ პოულობს JavaScript ცვლადს და როგორ ახსოვს ერთმანეთში ჩადგმული გამოძახებები.
objectives:
  - scope-ის სახეების ჩამოთვლა და იმის პოვნა, რომელ scope-ს ეკუთვნის ცვლადი
  - scope chain-ის გავლა შიგნიდან გარეთ
  - call stack-ის წაკითხვა და stack overflow-ის ახსნა
  - ფუნქციის დაწერის ადგილის გარჩევა მისი გამოძახების ადგილისგან
---

## რატომ არის ეს მნიშვნელოვანი {#why}

პროგრამირებისას ორი კითხვა ყოველდღე ჩნდება. "რატომ არ არის ეს ცვლადი აქ განსაზღვრული?" კითხვაა scope-ზე. "როგორ მოვიდა პროგრამა ამ ხაზამდე?" კითხვაა call stack-ზე. თუ ორივეს მშვიდად უპასუხებ, შეცდომის შეტყობინებებისა და debugger-ის გამოყენება გაგიადვილდება.

:::beginner
**Scope** არის არე, სადაც სახელი ცნობილია. წარმოიდგინე ერთმანეთში ჩადგმული ოთახები მინის კედლებით, რომლებშიც მხოლოდ შიგნიდან გარეთ ჩანს. შიდა ოთახიდან ხედავ ყველაფერს, რაც მის გარშემო ოთახებშია. გარედან კი შიგნით ვერ შეიხედავ.

```js runnable
const city = "Tbilisi"; // outer room

function showAddress() {
  const street = "Rustaveli"; // inner room
  console.log(`${street}, ${city}`); // Rustaveli, Tbilisi
}

showAddress();
console.log(typeof street); // undefined
```

ფუნქცია `city`-ს ხედავს, რადგან `city` გარეთაა, ფუნქცია კი შიგნით. ბოლო ხაზი გარეთ დგას და `street`-ს ვერ ხედავს.

როცა ფუნქცია სხვა ფუნქციას იძახებს, JavaScript იმახსოვრებს, საიდან უნდა გააგრძელოს შემდეგ. ეს წიგნების გროვას ჰგავს: ყველაზე ახალი გამოძახება ზემოთ დევს და მხოლოდ ზედაა აქტიური. როცა ის სრულდება, იღებენ და მის ქვემოთ მდებარე აგრძელებს.

```js runnable
function inner() {
  console.log("inner"); // inner
}

function outer() {
  console.log("outer starts"); // outer starts
  inner();
  console.log("outer ends"); // outer ends
}

outer();
```

ამ გროვას **call stack** ჰქვია.
:::

:::deep

## რას შეიცავს execution context {#execution-context}

ფუნქციის ყოველი გამოძახებისთვის ძრავი **execution context**-ს ქმნის. მასში ინახება მდგომარეობა, რომელიც ფუნქციის შესასრულებლად და მოგვიანებით გასაგრძელებლად არის საჭირო:

- **lexical environment**, სადაც `let`-ით, `const`-ითა და `class`-ით გამოცხადებულ სახელებს ეძებენ
- **variable environment**, სადაც ფუნქციის `var` გამოცხადებებია
- თავად ფუნქცია, realm ჩაშენებული ობიექტებით და მიმდინარე ადგილი კოდში

`this`-ის მნიშვნელობა ფუნქციის Environment Record-ში ინახება. Execution context-ები stack-ს ქმნის, ყველაზე ზედას კი **running execution context** ჰქვია.

## ორი განსხვავებული ჯაჭვი {#two-chains}

Call stack დინამიკურია. ის დამოკიდებულია იმაზე, ვინ ვინ გამოიძახა. Scope chain სტატიკურია. მას განსაზღვრავს, სად არის ფუნქცია დაწერილი. ისინი ერთმანეთზე დამოკიდებული არ არის:

```js runnable
const name = "global";

function printName() {
  console.log(name); // global
}

function caller() {
  const name = "caller";
  printName();
}

caller();
```

`printName`-ს `caller`-იდან იძახებენ, მაგრამ ის ზედა დონეზეა დაწერილი. ამიტომ მისი გარე გარემო გლობალურია და `caller`-ის ლოკალურ `name`-ს მასზე გავლენა არ აქვს. ამას **lexical scoping** ჰქვია.

## ბლოკში შესვლა {#blocks}

ბლოკი execution context-ს არ ქმნის. ის მხოლოდ ახალ Environment Record-ს ქმნის, რომელიც ბლოკის დასრულებამდე მიმდინარე lexical environment-ია. ამიტომ ბლოკში შესვლა იაფია და stack trace-ში არ ჩანს.

## Stack-ის სიღრმე {#stack-depth}

თითოეულ context-ს მეხსიერება სჭირდება. თუ გამოძახებები არასდროს ბრუნდება, ზღვარი მიიღწევა და ძრავი `RangeError`-ს იწვევს:

```js runnable
function forever() {
  return forever();
}

try {
  forever();
} catch (error) {
  console.log(error.name); // RangeError
}
```

სპეციფიკაცია აღწერს proper tail call-ებს, რომლებიც ამ მაგალითს stack-ის ზრდის გარეშე შეასრულებდა. დიდი ძრავებიდან ისინი მხოლოდ JavaScriptCore-შია განხორციელებული, ამიტომ მათ ნუ დაეყრდნობი.
:::

გაიარე პატარა პროგრამა ნაბიჯ-ნაბიჯ და დააკვირდი, როგორ მოდის და მიდის frame-ები:

::visualization{id="call-stack"}

## Scope-ის სახეები {#kinds}

| Scope         | რა ქმნის                                           | რას შეიცავს                                    |
| ------------- | -------------------------------------------------- | ---------------------------------------------- |
| **გლობალური** | თავად პროგრამა                                     | სახელებს, რომლებიც ყველგან ჩანს                |
| **მოდულის**   | მოდულად ჩატვირთული თითოეული ფაილი                  | ამ ფაილის ზედა დონის სახელებს                  |
| **ფუნქციის**  | ფუნქციის ყოველი გამოძახება                         | პარამეტრებს და შიგნით გამოცხადებულ ყველაფერს   |
| **ბლოკის**    | `{ }` `if`-ის, `for`-ის, `while`-ისა და `try`-ის შემდეგ | შიგნით გამოცხადებულ `let`-ს, `const`-სა და `class`-ს |

`var` ბლოკის scope-ს არ ითვალისწინებს და გარე ფუნქციას ეკუთვნის. ეს მთავარი მიზეზია, რის გამოც მას თავს ვარიდებთ.

მოდულში ზედა დონის სახელები ფაილის შიგნით რჩება. კლასიკურ script-ში კი გვერდის ყველა სხვა script-თან საერთოა, ამიტომ ორი script ადვილად შეუშლის ხელს ერთმანეთს.

## Scope chain {#scope-chain}

როცა კოდი სახელს იყენებს, JavaScript ჯერ მიმდინარე scope-ში ეძებს. თუ იქ არ არის, ძებნა გარშემო მდებარე scope-ში გადადის და ასე გრძელდება გლობალურამდე. იმარჯვებს პირველი დამთხვევა. თუ ვერ მოიძებნა, ჩნდება `ReferenceError`.

```js runnable
const a = "global a";
const b = "global b";

function outer() {
  const b = "outer b";

  if (true) {
    const c = "block c";
    console.log(a); // global a
    console.log(b); // outer b
    console.log(c); // block c
  }
}

outer();
```

ძებნა მხოლოდ გარეთ მიდის, არასდროს შიგნით და არასდროს გვერდით, სხვა ფუნქციაში.

## Stack trace-ის წაკითხვა {#stack-trace}

შეცდომა call stack-ს შექმნის მომენტში ინახავს. წაიკითხე ზემოდან:

```text
TypeError: price.toFixed is not a function
    at formatPrice (shop.js:4:16)
    at renderItem (shop.js:11:10)
    at renderCart (shop.js:18:5)
```

შეცდომა მოხდა `formatPrice`-ში, რომელიც `renderItem`-მა გამოიძახა, ის კი `renderCart`-მა. გაუმართავი ხაზი პირველია, მიზეზი კი ხშირად უფრო ქვემოთაა: ვიღაცამ არასწორი მნიშვნელობა გადასცა.

ბრაუზერის developer tools-ში პროგრამის ნებისმიერ ხაზზე გაჩერება **breakpoint**-ით შეგიძლია. ამ დროს პანელი აჩვენებს call stack-ს და მონიშნული ფუნქციის ყველა scope-ს მიმდინარე მნიშვნელობებით.

## რეალური გამოყენება {#uses}

ყოველი სახელი შეინახე ყველაზე მცირე scope-ში, რომელსაც ის სჭირდება. მაშინ მკითხველს რამდენიმე ხაზის ნახვა ეყოფა, რომ გაიგოს ყველაფერი, რაც ცვლადს შეიძლება მოუვიდეს:

```js title="report.js" runnable
function createReport(orders) {
  let total = 0;

  for (const order of orders) {
    const discount = order.total > 100 ? 0.1 : 0; // only needed in the loop
    total += order.total * (1 - discount);
  }

  return `Orders: ${orders.length}, total: ${total}`;
}

console.log(createReport([{ total: 50 }, { total: 200 }])); // Orders: 2, total: 230
```

## ხშირი შეცდომები {#mistakes}

:::mistake[შედეგის ბლოკის შიგნით გამოცხადება]
`if` ბლოკში გამოცხადებული `const result` დამხურავი ფრჩხილის შემდეგ აღარ არსებობს. თუ ცვლადი შემდეგაც გჭირდება, ბლოკამდე გამოაცხადე.
:::

:::mistake[გარე ცვლადის შემთხვევით დაფარვა]
ფუნქციაში დაწერილი `let count = 0` მეორე `count`-ს ქმნის, გარე კი არასდროს იცვლება. Linter-ს ამის შესახებ გაფრთხილება `no-shadow` წესით შეუძლია.
:::

:::mistake[მოლოდინი, რომ ფუნქცია გამომძახებლის ცვლადებს დაინახავს]
ფუნქცია იმ scope-ს ხედავს, სადაც დაიწერა. გამომძახებლის მნიშვნელობები არგუმენტებად უნდა გადაეცეს.
:::

:::mistake[Stack trace-ის მხოლოდ პირველი ხაზის ნახვა]
პირველი ხაზი აჩვენებს, სად შენიშნა პროგრამამ პრობლემა. ჩაჰყევი ქვემოთ, იქამდე, საიდანაც არასწორი მნიშვნელობა მოვიდა.
:::

## პრაქტიკა {#practice}

::exercise{slug="scope-resolve-name"}

::exercise{slug="scope-predict-lookup"}

::exercise{slug="scope-fix-shadow"}

::exercise{slug="scope-complete-block"}

::exercise{slug="scope-visible-names"}

::exercise{slug="scope-call-trace"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
