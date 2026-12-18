---
title: კლასები
summary: კლასი ნახაზია ობიექტებისთვის, რომლებსაც ერთნაირი სტრუქტურა და ქცევა აქვს. ამ გაკვეთილში ისწავლი constructor-ს, მეთოდებს, პირად ველებს, getter-ებსა და static წევრებს და ნახავ, როგორ უკავშირდება კლასი prototype-ს.
objectives:
  - კლასის დაწერა constructor-ით, ველებითა და მეთოდებით
  - შიდა მონაცემის დაცვა პირადი ველებით
  - getter-ის, setter-ისა და static წევრების გამოყენება იქ, სადაც შესაფერისია
  - იმის ახსნა, რისგან შედგება კლასი სინამდვილეში
---

## რატომ გვჭირდება კლასები {#why}

როცა პროგრამა ბევრ მსგავს რამესთან მუშაობს, მაგალითად ანგარიშებთან, მოთამაშეებთან ან შეკვეთებთან, თითოეულს ერთნაირი მონაცემები და ერთნაირი მოქმედებები სჭირდება. კლასი ორივეს ერთ ადგილას აღწერს. ის წესებსაც იცავს: ანგარიში, რომლის ბალანსიც მხოლოდ `deposit`-ითა და `withdraw`-ით იცვლება, შეუძლებელ მდგომარეობაში ვერასდროს აღმოჩნდება.

:::beginner
კლასი საცხობ ფორმას ჰგავს. ფორმა ნამცხვარი არ არის, მაგრამ მისით რამდენიც გინდა, იმდენ ნამცხვარს გამოაცხობ და ყველას ერთნაირი ფორმა ექნება. კლასით შექმნილ ობიექტებს **instance**-ები ჰქვია.

```js title="user.js" runnable
class User {
  constructor(name, age) {
    this.name = name;
    this.age = age;
  }

  greet() {
    return `Hello, I am ${this.name}`;
  }
}

const ana = new User("Ana", 24);
const luka = new User("Luka", 31);

console.log(ana.greet()); // Hello, I am Ana
console.log(luka.age); // 31
```

- `class User { ... }` ფორმას აღწერს. მიღებულია, რომ სახელი დიდი ასოთი იწყებოდეს.
- `constructor` ყოველი ახალი ობიექტისთვის ავტომატურად სრულდება და საწყისი მნიშვნელობებით ავსებს მას.
- `greet` მეთოდია, რომელიც ყველა მომხმარებელს აქვს.
- `new User("Ana", 24)` instance-ს ქმნის.

კლასის შიგნით `this` ნიშნავს იმ instance-ს, რომელთანაც ამ მომენტში მუშაობ.
:::

:::deep

## რა დგას კლასის უკან {#underneath}

კლასი ფუნქციაა, რომელსაც `prototype` ობიექტი აქვს. მეთოდები ამ prototype-ზე თავსდება, ველები კი თითოეულ instance-ზე იქმნება:

```js runnable
class Box {
  size = 1;
  grow() {
    this.size++;
  }
}

const box = new Box();

console.log(typeof Box); // function
console.log(Object.hasOwn(box, "size")); // true
console.log(Object.hasOwn(box, "grow")); // false
console.log(Object.hasOwn(Box.prototype, "grow")); // true
```

Constructor ფუნქციისგან განსხვავებებიც არსებობს. კლასს `new`-ს გარეშე ვერ გამოიძახებ, მისი ტანი ყოველთვის strict-ია, მეთოდები enumerable არ არის და `let`-ის მსგავსად temporal dead zone აქვს.

## პირადი სახელი property არ არის {#private-names}

`#balance` უჩვეულო სახელის მქონე property არ არის. ის ცალკე ინახება და მისი გამოყენება მხოლოდ კლასის ტანში დაწერილ კოდს შეუძლია. გარედან მიმართვა `SyntaxError`-ია. ის არც `Object.keys`-ში ჩანს და არც `JSON.stringify`-ში, ობიექტის გარშემო შექმნილი `Proxy`-ც ვერ კითხულობს.

რადგან მიმართვა ვერ სრულდება, თუ ობიექტს ეს პირადი ველი არ აქვს, მისი დახმარებით ნამდვილი instance-ის ამოცნობა შეგიძლია:

```js runnable
class Token {
  #secret = 42;
  static isToken(value) {
    return typeof value === "object" && value !== null && #secret in value;
  }
}

console.log(Token.isToken(new Token())); // true
console.log(Token.isToken({})); // false
```

## ინიციალიზაციის თანმიმდევრობა {#initialisation}

თუ კლასს მშობელი არ ჰყავს, ჯერ ველები იქმნება დაწერილი თანმიმდევრობით, შემდეგ კი constructor-ის ტანი სრულდება. ველის გამოსახულება თითოეული instance-ისთვის ხელახლა გამოითვლება, ამიტომ `items = []` ყოველ ობიექტს საკუთარ მასივს აძლევს. ველად დაწერილი arrow ფუნქცია instance-ის `this`-ს იჭერს. ის callback-ადაც მუშაობს, მაგრამ ყოველ ობიექტზე ცალკე არსებობს და არა ერთხელ, prototype-ზე.
:::

## ველები {#fields}

მნიშვნელობები, რომლებიც არგუმენტებზე არ არის დამოკიდებული, პირდაპირ კლასში შეიძლება დაწერო:

```js runnable
class Counter {
  count = 0;

  increment() {
    this.count++;
    return this;
  }
}

const counter = new Counter();
counter.increment().increment();
console.log(counter.count); // 2
```

რადგან `increment` `this`-ს აბრუნებს, გამოძახებების ჯაჭვად გადაბმა შეიძლება.

## პირადი ველები {#private}

სახელი, რომლის წინ `#` წერია, მხოლოდ კლასის შიგნით არის ხელმისაწვდომი. გარედან ობიექტი მხოლოდ მისი მეთოდებით გამოიყენება:

```js title="account.js" runnable
class Account {
  #balance = 0;

  deposit(amount) {
    if (amount <= 0) throw new RangeError("Amount must be positive");
    this.#balance += amount;
  }

  get balance() {
    return this.#balance;
  }
}

const account = new Account();
account.deposit(50);

console.log(account.balance); // 50
console.log(Object.keys(account).length); // 0
```

ვერავინ დაწერს `account.#balance = 1000000`-ს. ეს პროგრამის გაშვებამდე `SyntaxError`-ს იძლევა. ამას **ენკაფსულაცია** ჰქვია: თავის მონაცემებზე პასუხს მხოლოდ კლასი აგებს.

## Getter-ები და setter-ები {#accessors}

**Getter** წაკითხვისას property-ს ჰგავს, მაგრამ ფუნქციას უშვებს. **Setter** იმავეს ჩაწერისას აკეთებს და ახალი მნიშვნელობის შემოწმება შეუძლია:

```js runnable
class Circle {
  #radius;

  constructor(radius) {
    this.radius = radius; // uses the setter
  }

  get radius() {
    return this.#radius;
  }

  set radius(value) {
    if (value <= 0) throw new RangeError("Radius must be positive");
    this.#radius = value;
  }

  get diameter() {
    return this.#radius * 2;
  }
}

const circle = new Circle(5);
circle.radius = 10;
console.log(circle.diameter); // 20
```

Property, რომელსაც setter არ აქვს, მაგალითად `diameter`, მხოლოდ იკითხება. Strict mode-ში მისთვის მნიშვნელობის მინიჭება `TypeError`-ს იწვევს.

## Static წევრები {#static}

ზოგი ფუნქცია მთელ კლასს ეკუთვნის და არა ცალკეულ instance-ს. მათ `static`-ით აღნიშნავენ და კლასზე იძახებენ:

```js runnable
class Color {
  static #pattern = /^#[0-9a-f]{6}$/i;

  constructor(hex) {
    this.hex = hex;
  }

  static isValid(text) {
    return Color.#pattern.test(text);
  }

  static fromRgb(r, g, b) {
    const hex = [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
    return new Color(`#${hex}`);
  }
}

console.log(Color.isValid("#1d6ae5")); // true
console.log(Color.fromRgb(255, 0, 0).hex); // #ff0000
```

`Color.fromRgb` არის **factory მეთოდი**, ანუ ობიექტის შექმნის მეორე გზა. მსგავსებს უკვე იცნობ: `Object.keys`, `Array.from` და `Number.isInteger` static მეთოდებია.

## კლასი, ობიექტი თუ ფუნქცია? {#choice}

| რა გჭირდება                                                  | რა აირჩიო       |
| ------------------------------------------------------------ | --------------- |
| მნიშვნელობების ჯგუფი ქცევის გარეშე                           | Object literal  |
| ერთი გამოთვლა                                                | ფუნქცია         |
| ბევრი ობიექტი ერთნაირი მონაცემებით, წესებითა და მეთოდებით    | კლასი           |
| მცირე პირადი მდგომარეობა ერთი ან ორი ფუნქციისთვის            | Closure         |

კლასი, რომელსაც მხოლოდ static მეთოდები აქვს, ჩვეულებრივ იმის ნიშანია, რომ მოდულში დაწერილი უბრალო ფუნქციებიც საკმარისი იქნებოდა.

## ხშირი შეცდომები {#mistakes}

:::mistake[კლასში მძიმის ან სიტყვა function-ის დაწერა]
კლასის ტანში მეთოდები ერთმანეთს მძიმისა და `function`-ის გარეშე მოსდევს. ორივე `SyntaxError` იქნებოდა.
:::

:::mistake[this-ის დავიწყება]
მეთოდის შიგნით `name` ცვლადს ნიშნავს, `this.name` კი property-ს. `this`-ის გარეშე, როგორც წესი, `ReferenceError`-ს იღებ.
:::

:::mistake[Callback-ში this-ის დაკარგვა]
`setTimeout(player.jump, 100)` მეთოდს თავისი ობიექტის გარეშე გადასცემს. გამოიყენე `() => player.jump()`.
:::

:::mistake[Setter, რომელიც საკუთარ თავს იძახებს]
`set name(value) { this.name = value; }` საკუთარ თავს იძახებს, სანამ stack არ გადაივსება. მნიშვნელობა პირად ველში შეინახე: `this.#name = value`.
:::

## პრაქტიკა {#practice}

::exercise{slug="classes-bank-account"}

::exercise{slug="classes-predict-static"}

::exercise{slug="classes-fix-setter"}

::exercise{slug="classes-complete-private"}

::exercise{slug="classes-where-stored"}

::exercise{slug="classes-temperature"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
