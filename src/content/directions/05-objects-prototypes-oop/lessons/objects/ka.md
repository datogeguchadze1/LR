---
title: ობიექტები
summary: ობიექტი ერთმანეთთან დაკავშირებულ მნიშვნელობებს აერთიანებს და თითოეულს სახელს არქმევს. ამ გაკვეთილში ისწავლი ობიექტის შექმნას, წაკითხვასა და შეცვლას, მისი property-ების გავლას და წესებს, რომლებიც განსაზღვრავს, რა შეუძლია property-ს.
objectives:
  - ობიექტის შექმნა და property-ების წაკითხვა, შეცვლა, დამატება და წაშლა
  - სწორი არჩევანი წერტილიან და ფრჩხილებიან ჩანაწერს შორის
  - ობიექტის გავლა keys-ით, values-ითა და entries-ით
  - property-ის არსებობის შემოწმება და არარსებული მონაცემის უსაფრთხოდ დამუშავება
---

## რატომ გვჭირდება ობიექტები {#why}

მომხმარებელს აქვს სახელი, ელფოსტა და ასაკი. შეგიძლია ისინი სამ ცვლადში შეინახო, მაგრამ ასი მომხმარებლისთვის ეს უკვე სამასი ცვლადია. ობიექტი დაკავშირებულ მნიშვნელობებს ერთად ინახავს, რომ მათი გადაცემა ერთ მთლიანობად შეგეძლოს. მონაცემების თითქმის სრულ ნაწილს, რომელსაც JavaScript პროგრამა სერვერთან ცვლის, ეს ფორმა აქვს.

:::beginner
ობიექტი ფიგურულ ფრჩხილებში იწერება. თითოეული ჩანაწერი შედგება სახელისგან, ორწერტილისა და მნიშვნელობისგან. სახელს **გასაღები** (key) ჰქვია, გასაღები და მნიშვნელობა კი ერთად **property**-ს ქმნის.

```js title="user.js" runnable
const user = {
  name: "Ana",
  age: 24,
  isActive: true,
};

console.log(user.name); // Ana
console.log(user.age); // 24
```

Property-ს წერტილითა და სახელით კითხულობ. `=`-ით მას ცვლი ან ახალს ამატებ:

```js runnable
const user = { name: "Ana", age: 24 };

user.age = 25;
user.city = "Tbilisi";

console.log(user.age); // 25
console.log(user.city); // Tbilisi
console.log(user.email); // undefined
```

არარსებული property-ის წაკითხვა `undefined`-ს იძლევა და არა შეცდომას.

მასივი სიაა, სადაც თანმიმდევრობაა მნიშვნელოვანი. ობიექტი აღწერაა, სადაც სახელია მნიშვნელოვანი. მასივი გამოიყენე, როცა "ბევრი ერთნაირი" გაქვს, ობიექტი კი, როცა "ერთ რამეს რამდენიმე თვისება" აქვს. ისინი ხშირად ერთად გვხვდება: მომხმარებლების მასივი, სადაც თითოეული მომხმარებელი ობიექტია.
:::

:::deep

## Property descriptor-ები {#descriptors}

Property მხოლოდ მნიშვნელობა არ არის. მას კიდევ სამი ატრიბუტი აქვს:

- `writable`: შეიძლება თუ არა მნიშვნელობის შეცვლა?
- `enumerable`: ჩანს თუ არა `Object.keys`-ში, spread-სა და `for...in`-ში?
- `configurable`: შეიძლება თუ არა property-ის წაშლა ან მისი ატრიბუტების შეცვლა?

ჩვეულებრივად შექმნილ property-ს სამივე `true` აქვს. `Object.defineProperty` კი `false`-ს იყენებს, თუ სხვა რამეს არ მიუთითებ.

```js runnable
const product = { price: 20 };
Object.defineProperty(product, "id", { value: 7 });

console.log(product.id); // 7
console.log(Object.keys(product).join()); // price
console.log(Object.getOwnPropertyDescriptor(product, "id").writable); // false
```

`Object.freeze` ყველა არსებულ property-ს მხოლოდ წასაკითხად აქცევს და ახლის დამატებას კრძალავს. `Object.seal` კრძალავს დამატებასა და წაშლას, შეცვლას კი ნებას რთავს.

## Getter-ები და setter-ები {#accessors}

**Accessor property**-ს შენახული მნიშვნელობის ნაცვლად ფუნქციები აქვს. გარედან ის ჩვეულებრივ property-ს ჰგავს:

```js runnable
const rectangle = {
  width: 4,
  height: 3,
  get area() {
    return this.width * this.height;
  },
};

rectangle.width = 10;
console.log(rectangle.area); // 30
```

რადგან მნიშვნელობა ყოველ წაკითხვაზე გამოითვლება, ის არასდროს მოძველდება.

## გასაღებების თანმიმდევრობა {#order}

თანმიმდევრობა, რომლითაც ობიექტი გასაღებებს ჩამოთვლის, განსაზღვრულია: ჯერ მთელი რიცხვები ზრდადობით, შემდეგ სტრიქონები დამატების თანმიმდევრობით, ბოლოს symbol-ები.

```js runnable
const mixed = { b: 1, 2: 1, a: 1, 1: 1 };
console.log(Object.keys(mixed).join(" ")); // 1 2 b a
```

თუ რიცხვითი გასაღებებისთვის დამატების თანმიმდევრობა გჭირდება, გამოიყენე `Map`.
:::

## წერტილი თუ ფრჩხილები {#notation}

წერტილს ფიქსირებული სახელი სჭირდება, რომელიც კოდის წერისას უკვე იცი. ფრჩხილებში კი ნებისმიერი გამოსახულება იწერება, მაგალითად ცვლადი:

```js runnable
const prices = { tea: 4, coffee: 6, "green tea": 5 };
const choice = "coffee";

console.log(prices.tea); // 4
console.log(prices[choice]); // 6
console.log(prices["green tea"]); // 5
console.log(prices.choice); // undefined
```

`prices.choice` ეძებს property-ს სახელით "choice". `prices[choice]` ჯერ ცვლადს მისი მნიშვნელობით ცვლის. სახელებს, რომლებშიც ჰარი ან დეფისია, ყოველთვის ფრჩხილები სჭირდება.

## მოკლე ფორმები შექმნისას {#short-forms}

```js runnable
const name = "Mug";
const price = 12;
const field = "color";

const product = {
  name, // the same as name: name
  price,
  [field]: "blue", // the key comes from a variable
  describe() {
    return `${this.name}, ${this.color}`;
  },
};

console.log(product.describe()); // Mug, blue
```

## ობიექტის გავლა {#iterating}

სამი ფუნქცია ობიექტს მასივად აქცევს:

| გამოძახება               | შედეგი `{ tea: 4, coffee: 6 }`-ისთვის |
| ------------------------ | ------------------------------------- |
| `Object.keys(object)`    | `["tea", "coffee"]`                   |
| `Object.values(object)`  | `[4, 6]`                              |
| `Object.entries(object)` | `[["tea", 4], ["coffee", 6]]`         |

```js runnable
const prices = { tea: 4, coffee: 6 };

for (const [name, price] of Object.entries(prices)) {
  console.log(`${name}: ${price}`); // tea: 4, then coffee: 6
}

const doubled = Object.fromEntries(
  Object.entries(prices).map(([name, price]) => [name, price * 2]),
);
console.log(doubled.coffee); // 12
```

`Object.fromEntries` უკან დასაბრუნებელი გზაა. ამ ორის კომბინაცია ობიექტებისთვის `map`-ივით მუშაობს.

## არსებობს თუ არა property? {#existence}

| კითხვა                                                   | კოდი                         |
| -------------------------------------------------------- | ---------------------------- |
| აქვს თუ არა თავად ობიექტს ეს property?                   | `Object.hasOwn(user, "age")` |
| ხელმისაწვდომია თუ არა საერთოდ, მემკვიდრეობითაც?          | `"age" in user`              |
| განსხვავდება თუ არა მნიშვნელობა `null`-ისა და `undefined`-ისგან? | `user.age != null`   |

ჩადგმული მონაცემის წასაკითხად გამოიყენე `?.`, ჩამნაცვლებელი მნიშვნელობისთვის კი `??`:

```js runnable
const order = { customer: { name: "Luka" } };

console.log(order.customer?.address?.city ?? "unknown"); // unknown
console.log(order.customer?.name ?? "unknown"); // Luka
```

## Property-ის წაშლა {#removing}

`delete user.age` property-ს ობიექტიდან შლის. თუ მის გარეშე ასლი გინდა, საწყისი კი უცვლელი უნდა დარჩეს, destructuring გამოიყენე:

```js runnable
const user = { name: "Ana", password: "secret", age: 24 };
const { password, ...publicUser } = user;

console.log(Object.keys(publicUser).join(", ")); // name, age
console.log(Object.keys(user).length); // 3
```

## რეალური გამოყენება {#uses}

ობიექტს ხშირად იყენებენ ცხრილად, რომელშიც რაღაცას ეძებენ. ის `if`-ების გრძელ ჯაჭვს ცვლის და დათვლისას შედეგებს აგროვებს:

```js title="statistics.js" runnable
const orders = [
  { status: "paid", total: 20 },
  { status: "open", total: 35 },
  { status: "paid", total: 10 },
];

const totals = {};
for (const { status, total } of orders) {
  totals[status] = (totals[status] ?? 0) + total;
}

console.log(totals.paid); // 30
console.log(totals.open); // 35
```

სტატუსის პირველად შეხვედრისას მისი ჩანაწერი `undefined`-ია, ამიტომ საწყის მნიშვნელობას `?? 0` იძლევა.

თუ გასაღებები მომხმარებლებისგან მოდის, `Map` ობიექტზე უსაფრთხოა. ისეთი სახელები, როგორიცაა `constructor`, ყველა ჩვეულებრივ ობიექტს მემკვიდრეობით უკვე აქვს.

## ხშირი შეცდომები {#mistakes}

:::mistake[წერტილის გამოყენება ცვლადთან]
`object.key` ეძებს property-ს სახელით "key". თუ `key` ცვლადია, დაწერე `object[key]`.
:::

:::mistake[ობიექტის გავლა for...of-ით]
`for (const x of user)` `TypeError`-ს იწვევს, რადგან ჩვეულებრივი ობიექტი iterable არ არის. გაიარე `Object.entries(user)`.
:::

:::mistake[ობიექტის ტექსტად დაბეჭდვა]
`"User: " + user` იძლევა `User: [object Object]`-ს. გამოიყენე `console.log("User:", user)` ან `JSON.stringify(user)`.
:::

:::mistake[არსებობის შემოწმება truthy მნიშვნელობით]
`if (product.stock)` მაშინაც არ სრულდება, როცა მარაგი `0`-ია. ჰკითხე ის, რასაც გულისხმობ: `Object.hasOwn(product, "stock")` ან `product.stock > 0`.
:::

## პრაქტიკა {#practice}

::exercise{slug="objects-count-words"}

::exercise{slug="objects-predict-access"}

::exercise{slug="objects-fix-dynamic-key"}

::exercise{slug="objects-complete-entries"}

::exercise{slug="objects-missing-data"}

::exercise{slug="objects-pick"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
