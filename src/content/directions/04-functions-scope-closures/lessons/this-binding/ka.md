---
title: "this და როგორ განისაზღვრება ის"
summary: this-ის მნიშვნელობას წყვეტს არა ის, სად არის ფუნქცია დაწერილი, არამედ ის, როგორ გამოიძახეს. ამ გაკვეთილში მიიღებ ოთხ წესს, რომლებიც ყველა შემთხვევას ფარავს, გაიგებ, რატომ არის arrow ფუნქცია განსხვავებული და როგორ არ დაკარგო this.
objectives:
  - this-ის მნიშვნელობის პოვნა გამოძახების მიხედვით
  - call-ის, apply-სა და bind-ის გამოყენება this-ის აშკარად მისათითებლად
  - იმის ახსნა, რატომ არ აქვს arrow ფუნქციას საკუთარი this
  - მეთოდის გასწორება, რომელიც callback-ად გამოყენებისას თავის ობიექტს კარგავს
---

## რატომ არის ეს მნიშვნელოვანი {#why}

მეთოდი შესანიშნავად მუშაობს, როცა მას თავად იძახებ, და იშლება, როგორც კი ღილაკი ან ტაიმერი გამოიძახებს. ჩვეული შეტყობინებაა `Cannot read properties of undefined`, მიზეზი კი თითქმის ყოველთვის `this`-ია. რამდენიმე წესით წინასწარ შეგიძლია თქვა, რა იქნება `this`, და აღარ დაგჭირდება სხვადასხვა ვარიანტის ცდა, სანამ რომელიმე არ იმუშავებს.

:::beginner
ობიექტში შეიძლება ფუნქციები იყოს. ასეთ ფუნქციას **მეთოდი** ჰქვია. მეთოდის შიგნით სიტყვა `this` ნიშნავს "ობიექტს, რომელზეც გამომიძახეს":

```js runnable
const user = {
  name: "Ana",
  greet() {
    return `Hello, I am ${this.name}`;
  },
};

console.log(user.greet()); // Hello, I am Ana
```

შეხედე გამოძახებას `user.greet()`. წერტილის მარცხნივ `user` დგას, ამიტომ `this` არის `user`.

ერთი და იგივე ფუნქცია რამდენიმე ობიექტს შეიძლება ეკუთვნოდეს. მაშინ `this` გამოძახების მიხედვით იცვლება:

```js runnable
function greet() {
  return `I am ${this.name}`;
}

const ana = { name: "Ana", greet };
const luka = { name: "Luka", greet };

console.log(ana.greet()); // I am Ana
console.log(luka.greet()); // I am Luka
```

ამიტომ ნუ იკითხავ, "სად არის ეს ფუნქცია დაწერილი?". იკითხე, "რა დგას წერტილის მარცხნივ, როცა მას იძახებენ?".
:::

:::deep

## საიდან მოდის this {#references}

ყოველი გამოძახება არგუმენტებთან ერთად `this`-ის მნიშვნელობასაც გადასცემს. `user.greet()`-ში გამოსახულება `user.greet` **Reference Record**-ს იძლევა, რომელსაც ფუნქციაც ახსოვს და მისი საბაზისო ობიექტიც, `user`. გამოძახება ამ საბაზისო ობიექტს იყენებს, როგორც `this`-ს. როგორც კი ფუნქციას ცვლადში შეინახავ, მხოლოდ ფუნქცია რჩება, საბაზისო ობიექტი კი იკარგება.

```js runnable
const user = {
  name: "Ana",
  getThis() {
    "use strict";
    return this;
  },
};

const detached = user.getThis;

console.log(user.getThis() === user); // true
console.log(detached()); // undefined
console.log((0, user.getThis)()); // undefined
```

ბოლო ხაზზე მძიმის ოპერატორი უბრალო ფუნქციას აბრუნებს, ამიტომ საბაზისო ობიექტი იქაც იკარგება.

## Strict და არა-strict ფუნქციები {#strictness}

Strict ფუნქცია ზუსტად იმ `this`-ს იღებს, რომელიც გადასცეს, `undefined`-ის ჩათვლით. არა-strict ფუნქცია `undefined`-სა და `null`-ს გლობალური ობიექტით ცვლის, primitive-ებს კი ობიექტებში ახვევს. მოდულები და კლასები ყოველთვის strict-ია, ამიტომ თანამედროვე კოდში დაკარგული `this` არის `undefined`.

## Arrow ფუნქცია this-ს ცვლადივით ეძებს {#arrows-deep}

ჩვეულებრივი ფუნქციის Environment Record-ში არის binding `this`-ისთვის. Arrow ფუნქციისაში ასეთი არ არის. როცა arrow ფუნქციაში `this`-ს ვიყენებთ, ძებნა გარშემო მდებარე ფუნქციაში გადადის, ზუსტად ისე, როგორც ცვლადის ძებნა. სწორედ ამიტომ `call`, `apply` და `bind` arrow ფუნქციის `this`-ს ვერ ცვლის. იგივე ეხება `arguments`-ს, `super`-სა და `new.target`-ს.

```js runnable
function Outer() {
  this.id = 7;
  this.arrow = () => this.id;
}

const outer = new Outer();
console.log(outer.arrow.call({ id: 99 })); // 7
```
:::

## ოთხი წესი {#rules}

შეხედე გამოძახებას და აიღე პირველი შესაფერისი წესი:

| გამოძახება                               | `this` არის                                |
| ---------------------------------------- | ------------------------------------------ |
| `new User()`                             | ახალი ობიექტი                              |
| `f.call(obj)`, `f.apply(obj)`, `f.bind(obj)()` | `obj`                                |
| `obj.f()`                                | `obj`                                      |
| `f()`                                    | `undefined` (strict mode-ის გარეთ გლობალური ობიექტი) |

Arrow ფუნქცია გამონაკლისია. მას საკუთარი `this` არ აქვს და გარშემო არსებული კოდისას იყენებს, როგორც არ უნდა გამოიძახო.

## this-ის თავად მითითება {#explicit}

`call` ფუნქციას მაშინვე უშვებს შენ მიერ არჩეული `this`-ით. `apply` იმავეს აკეთებს, მაგრამ არგუმენტებს მასივად იღებს. `bind` ფუნქციას არ უშვებს. ის ახალ ფუნქციას აბრუნებს, რომლის `this` სამუდამოდ დაფიქსირებულია.

```js runnable
function introduce(greeting, mark) {
  return `${greeting}, ${this.name}${mark}`;
}

const person = { name: "Nino" };

console.log(introduce.call(person, "Hello", "!")); // Hello, Nino!
console.log(introduce.apply(person, ["Hi", "."])); // Hi, Nino.

const bound = introduce.bind(person, "Welcome");
console.log(bound("?")); // Welcome, Nino?
```

`bind`-ს პირველი არგუმენტების დაფიქსირებაც შეუძლია, როგორც ბოლო მაგალითი აჩვენებს. Spread სინტაქსმა, `f(...list)`, `apply`-ს გამოყენების უმეტესობა ჩაანაცვლა.

## this-ის დაკარგვა {#losing}

Callback-ად გამოყენებული მეთოდი თავისი ობიექტის გარეშე გადაეცემა:

```js runnable
"use strict";

const counter = {
  count: 0,
  increment() {
    this.count++;
    return this.count;
  },
};

function run(callback) {
  try {
    return callback();
  } catch (error) {
    return error.name;
  }
}

console.log(run(() => counter.increment())); // 1
console.log(run(counter.increment.bind(counter))); // 2
```

ორივე გამოძახება მუშაობს, რადგან თითოეული `counter`-თან კავშირს ინარჩუნებს. მხოლოდ `counter.increment`-ის გადაცემა ამ კავშირს დაკარგავდა. `run` იძახებს `callback()`-ს, სადაც წერტილის მარცხნივ არაფერი დგას, ამიტომ `this` იქნებოდა `undefined`.

ჩვეული გამოსავლებია:

- arrow ფუნქცია გამოძახების გარშემო: `() => counter.increment()`
- bind-ით მიბმული ფუნქცია: `counter.increment.bind(counter)`
- კლასში ველი arrow ფუნქციით: `increment = () => { ... }`

## Arrow ფუნქციები მეთოდებში {#arrows}

მეთოდის შიგნით ხშირად გჭირდება პატარა callback, რომელიც ობიექტს იყენებს. Arrow ფუნქცია `this`-ს მეთოდისგან იღებს:

```js title="team.js" runnable
const team = {
  name: "Frontend",
  members: ["Ana", "Luka"],
  list() {
    return this.members.map((member) => `${member} (${this.name})`);
  },
};

console.log(team.list().join(", ")); // Ana (Frontend), Luka (Frontend)
```

Arrow-ს ნაცვლად `function (member) { ... }` რომ გვეწერა, callback-ში `this` იქნებოდა `undefined`.

## რეალური გამოყენება {#uses}

```js title="toggle.js"
class Toggle {
  constructor(button) {
    this.isOpen = false;
    button.addEventListener("click", () => this.toggle());
  }

  toggle() {
    this.isOpen = !this.isOpen;
  }
}
```

ბრაუზერი listener-ს ისე იძახებს, რომ `this` ელემენტია. Arrow ფუნქცია ამას ყურადღებას არ აქცევს და constructor-ის `this`-ს იყენებს, რომელიც ახალი `Toggle` ობიექტია.

## ხშირი შეცდომები {#mistakes}

:::mistake[მეთოდის arrow ფუნქციად დაწერა]
`const user = { name: "Ana", greet: () => this.name }` სახელს ვერ პოულობს, რადგან arrow `this`-ს ობიექტის გარედან იღებს. გამოიყენე მეთოდის სინტაქსი `greet() { ... }`.
:::

:::mistake[მეთოდის გადაცემა თავისი ობიექტის გარეშე]
`setTimeout(user.save, 100)` მხოლოდ ფუნქციას გადასცემს. დაწერე `setTimeout(() => user.save(), 100)`.
:::

:::mistake[ორჯერ bind-ის გამოყენება]
მიბმული ფუნქციის ხელახლა მიბმა შეუძლებელია. პირველი `bind` იმარჯვებს, მომდევნოები კი `this`-ზე აღარ მოქმედებს.
:::

:::mistake[Listener-ის წაშლა ახალი მიბმული ფუნქციით]
`bind`-ის ყოველი გამოძახება სხვა ფუნქციას აბრუნებს. მიბმული ფუნქცია ერთხელ შეინახე და `addEventListener`-შიც და `removeEventListener`-შიც ის გამოიყენე.
:::

## პრაქტიკა {#practice}

::exercise{slug="this-bind-all"}

::exercise{slug="this-predict-calls"}

::exercise{slug="this-fix-callback"}

::exercise{slug="this-complete-methods"}

::exercise{slug="this-keeps-object"}

::exercise{slug="this-own-bind"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
