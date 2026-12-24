---
title: Prototype-ები
summary: ყოველ ობიექტს შეიძლება ჰქონდეს ბმული სხვა ობიექტზე, თავის prototype-ზე. თუ property არ არსებობს, JavaScript მას იქ ეძებს. ამ გაკვეთილში გაიგებ, როგორ მიმდინარეობს ეს ძებნა, როგორ იზიარებს ობიექტები მეთოდებს და რას აკეთებს სინამდვილეში new.
objectives:
  - იმის ახსნა, როგორ მოიძებნება property prototype chain-ში
  - ობიექტის შექმნა არჩეული prototype-ით
  - ოპერატორ new-ს ოთხი ნაბიჯის აღწერა
  - საკუთარი property-ის გარჩევა მემკვიდრეობით მიღებულისგან
---

## რატომ არის prototype მნიშვნელოვანი {#why}

ქმნი მასივს და მაშინვე გაქვს `map`, `filter` და `push`, თუმცა ისინი არასდროს დაგიწერია. იძახებ `toString`-ს ობიექტზე, რომელშიც ასეთი ფუნქცია არ არის. საიდან მოდის ეს მეთოდები? ისინი სხვა ობიექტს ეკუთვნის, რომელთანაც შენი ობიექტია დაკავშირებული. ამ მექანიზმზე მთელი ენა დგას, კლასებიც მასზეა აგებული.

:::beginner
წარმოიდგინე ახალი თანამშრომელი, რომელსაც კითხვას უსვამენ. თუ პასუხი იცის, პასუხობს. თუ არა, თავის მენტორს ეკითხება, ის კი, შესაძლოა, თავისას. ვინც კითხვა დასვა, მას ჰგონია, რომ პასუხი თავად თანამშრომელმა იცოდა.

ობიექტებიც ასე იქცევა. თითოეულს აქვს ბმული სხვა ობიექტზე, რომელსაც **prototype** ჰქვია. თუ იმ property-ს ითხოვ, რომელიც ობიექტს არ აქვს, JavaScript prototype-ს ეკითხება:

```js runnable
const animal = {
  describe() {
    return `I am ${this.name}`;
  },
};

const cat = Object.create(animal);
cat.name = "Tom";

console.log(cat.name); // Tom
console.log(cat.describe()); // I am Tom
```

`Object.create(animal)` ქმნის ახალ, ცარიელ ობიექტს, რომლის prototype არის `animal`. `cat`-ს საკუთარი `describe` არ აქვს, ამიტომ `animal`-ისა გამოიყენება. `this` მაინც `cat`-ია, რადგან წერტილის წინ `cat` დგას.

ბევრ ობიექტს შეიძლება ერთი და იგივე prototype ჰქონდეს. მაშინ მეთოდი მხოლოდ ერთხელ არსებობს და ყველასთვის მუშაობს.
:::

:::deep

## შიდა slot {#slot}

ბმული შიდა slot-ში `[[Prototype]]` ინახება. მას `Object.getPrototypeOf(object)`-ით კითხულობ. ნუ აგერევა property `prototype`, რომელიც მხოლოდ ფუნქციებს აქვს. `Dog.prototype` არ არის `Dog`-ის prototype. ეს ის ობიექტია, რომელიც `new Dog()`-ით შექმნილი ყველა ობიექტის prototype ხდება.

```js runnable
function Dog(name) {
  this.name = name;
}

const rex = new Dog("Rex");

console.log(Object.getPrototypeOf(rex) === Dog.prototype); // true
console.log(Object.getPrototypeOf(Dog) === Function.prototype); // true
console.log(Dog.prototype.constructor === Dog); // true
```

## წაკითხვა და ჩაწერა განსხვავდება {#read-write}

წაკითხვა ჯაჭვს ზემოთ მიუყვება. ჩაწერა ჩვეულებრივ თავად ობიექტზე ქმნის property-ს და მემკვიდრეობით მიღებულს **ფარავს** (shadowing):

```js runnable
const base = { color: "white", tags: [] };
const item = Object.create(base);

item.color = "red";
item.tags.push("new");

console.log(base.color); // white
console.log(base.tags.length); // 1
console.log(Object.hasOwn(item, "color")); // true
console.log(Object.hasOwn(item, "tags")); // false
```

`item.tags.push(...)` `item`-ში არ წერს. ის მემკვიდრეობით მიღებულ მასივს კითხულობს და ცვლის, ამიტომ ახალ ელემენტს ამ prototype-ის მქონე ყველა ობიექტი ხედავს. ცვალებადი მონაცემი თავად ობიექტებზე შეინახე, prototype-ზე კი მხოლოდ მეთოდები და კონსტანტები.

ჩაწერას ორი გამონაკლისი აქვს. თუ ჯაჭვში setter არის, ის გამოიძახება. თუ მემკვიდრეობით მიღებული property მხოლოდ წასაკითხია, მინიჭება ვერ სრულდება, strict mode-ში კი `TypeError` ჩნდება.

## Prototype-ის მოგვიანებით შეცვლა {#set-prototype}

`Object.setPrototypeOf`-ს არსებული ობიექტის ბმულის შეცვლა შეუძლია. ძრავები სტაბილურ prototype-ებზეა ოპტიმიზებული, ამიტომ ეს მომდევნო წვდომებს ანელებს. Prototype ობიექტის შექმნისას აირჩიე.
:::

## Prototype chain {#chain}

Prototype-იც ობიექტია და შეიძლება საკუთარი prototype ჰქონდეს. ასე იქმნება ჯაჭვი, რომელიც `null`-ით სრულდება:

```js runnable
const list = [1, 2, 3];

console.log(Object.getPrototypeOf(list) === Array.prototype); // true
console.log(Object.getPrototypeOf(Array.prototype) === Object.prototype); // true
console.log(Object.getPrototypeOf(Object.prototype)); // null
```

| წვდომა                | სად მოიძებნება                         |
| --------------------- | -------------------------------------- |
| `list[0]`             | თავად მასივში                          |
| `list.map`            | `Array.prototype`-ში                   |
| `list.hasOwnProperty` | `Object.prototype`-ში                  |
| `list.missing`        | არსად, შედეგია `undefined`             |

იმარჯვებს პირველი დამთხვევა. თუ ობიექტს საკუთარი `toString` აქვს, `Object.prototype`-ის ვერსიამდე ძებნა ვერ მიდის.

დააკვირდი, რამდენად შორს უწევს JavaScript-ს თითოეული თვისების ძებნა:

::visualization{id="prototype-chain"}

## Constructor ფუნქციები და new {#constructors}

სანამ კლასები გაჩნდებოდა, ერთი სახის ობიექტებს **constructor ფუნქციით** ქმნიდნენ. ძველ კოდში ამას ისევ შეხვდები:

```js title="account.js" runnable
function Account(owner, balance) {
  this.owner = owner;
  this.balance = balance;
}

Account.prototype.deposit = function (amount) {
  this.balance += amount;
  return this.balance;
};

const ana = new Account("Ana", 100);
const luka = new Account("Luka", 50);

console.log(ana.deposit(20)); // 120
console.log(luka.balance); // 50
console.log(ana.deposit === luka.deposit); // true
```

`new Account("Ana", 100)` ოთხ რამეს აკეთებს:

1. ქმნის ახალ, ცარიელ ობიექტს.
2. ამ ობიექტის prototype-ად `Account.prototype`-ს აყენებს.
3. უშვებს `Account`-ს, სადაც `this` ახალი ობიექტია.
4. აბრუნებს ახალ ობიექტს, თუ ფუნქცია თავად არ აბრუნებს სხვა ობიექტს.

მაგალითის ბოლო ხაზი სარგებელს აჩვენებს. ყველა ანგარიშისთვის ერთი `deposit` ფუნქცია არსებობს.

## საკუთარი თუ მემკვიდრეობით მიღებული? {#own}

| კითხვა                                        | კოდი                         |
| --------------------------------------------- | ---------------------------- |
| აქვს თუ არა თავად ობიექტს ეს property?        | `Object.hasOwn(object, "x")` |
| მოიძებნება თუ არა სადმე ჯაჭვში?               | `"x" in object`              |
| არის თუ არა ობიექტი ჯაჭვის ნაწილი?            | `base.isPrototypeOf(object)` |
| შექმნა თუ არა ის ამ constructor-მა?           | `object instanceof Account`  |

`instanceof` ამოწმებს, გვხვდება თუ არა `Account.prototype` სადმე ჯაჭვში. `Object.keys` და spread მხოლოდ საკუთარ property-ებს ითვალისწინებს, `for...in` კი მემკვიდრეობით მიღებულებსაც ჩამოთვლის.

## ობიექტი prototype-ის გარეშე {#null-prototype}

```js runnable
const ordinary = {};
const dictionary = Object.create(null);

console.log("toString" in ordinary); // true
console.log("toString" in dictionary); // false
```

ობიექტში, რომლის prototype `null`-ია, მხოლოდ ის არის, რაც შენ ჩადე. ეს მას უსაფრთხო ლექსიკონად აქცევს იმ გასაღებებისთვის, რომლებიც მომხმარებლისგან მოდის. უმეტესად `Map` უფრო მოსახერხებელია.

## რეალური გამოყენება {#uses}

დღეს prototype-ებს ხელით იშვიათად წერ, რადგან ამას `class` აკეთებს შენ მაგივრად. ცოდნა გეხმარება შეცდომის შეტყობინებებისა და ძველი კოდის კითხვისას, debugger-ში, სადაც ყოველი ობიექტის ქვეშ `[[Prototype]]`-ს ხედავ, და როცა დოკუმენტაცია `Array.prototype.map`-ს ახსენებს. ეს უბრალოდ ნიშნავს: "მეთოდი `map`, რომელსაც ყველა მასივი მემკვიდრეობით იღებს".

## ხშირი შეცდომები {#mistakes}

:::mistake[მასივის ან ობიექტის prototype-ზე მოთავსება]
`Cart.prototype.items = []` ყველა კალათას ერთსა და იმავე მასივს აძლევს. შექმენი ის constructor-ში: `this.items = []`.
:::

:::mistake[new-ს დავიწყება]
`const a = Account("Ana", 100)` ფუნქციას ახალი ობიექტის გარეშე უშვებს. Strict mode-ში `this` არის `undefined` და `TypeError`-ს იღებ. კლასი `new`-ს გარეშე გამოძახებაზე უარს ამბობს.
:::

:::mistake[Prototype-ის მეთოდის arrow ფუნქციად დაწერა]
Arrow ფუნქციას საკუთარი `this` არ აქვს, ამიტომ `this.balance` ანგარიშს აღარ მიმართავდა.
:::

:::mistake[ჩაშენებული prototype-ების გაფართოება]
`Array.prototype.last = ...` პროგრამის ყველა მასივზე მოქმედებს, ბიბლიოთეკებისაზეც, და შეიძლება ენის მომავალ მეთოდს დაეჯახოს. ამის ნაცვლად დაწერე ფუნქცია `last(list)`.
:::

## პრაქტიკა {#practice}

::exercise{slug="prototypes-chain"}

::exercise{slug="prototypes-predict-lookup"}

::exercise{slug="prototypes-fix-shared"}

::exercise{slug="prototypes-complete-link"}

::exercise{slug="prototypes-own-or-inherited"}

::exercise{slug="prototypes-own-new"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
