---
title: მნიშვნელობები და მიმართვები
summary: რიცხვის კოპირებისას მეორე რიცხვს იღებ. ობიექტიანი ცვლადის კოპირებისას კი იმავე ობიექტის მეორე სახელს. ამ გაკვეთილში გაიგებ, რა განსხვავებაა მათ შორის და როგორ დააკოპირო, შეადარო და განაახლო მონაცემი ისე, რომ შემთხვევით არ შეცვალო.
objectives:
  - იმის ახსნა, რა კოპირდება primitive-ისა და ობიექტის მინიჭებისას ან გადაცემისას
  - ზედაპირული ასლის გარჩევა ღრმა ასლისგან და სწორის არჩევა
  - ობიექტების შედარება იდენტურობითა და შიგთავსით
  - ჩადგმული მონაცემის განახლება საწყისის შეუცვლელად
---

## რატომ არის ეს მნიშვნელოვანი {#why}

პარამეტრს ერთ ადგილას ცვლი და რაღაც პროგრამის სრულიად სხვა ნაწილში იცვლება. ადარებ ორ ობიექტს, რომლებიც ერთნაირად გამოიყურება, და JavaScript ამბობს, რომ ისინი განსხვავებულია. ორივე მოულოდნელობას ერთი მიზეზი აქვს: ცვლადში ობიექტი არ ინახება, ცვლადი მას მხოლოდ მიმართავს. ინტერფეისის ბიბლიოთეკები, მაგალითად React, სწორედ ამ განსხვავებით წყვეტენ, რა უნდა გადაიხატოს.

:::beginner
რიცხვები, სტრიქონები და boolean-ები მარტივი მნიშვნელობებია. როცა ასეთ მნიშვნელობას სხვა ცვლადს ანიჭებ, ახალი ცვლადი საკუთარ ასლს იღებს:

```js runnable
let a = 5;
let b = a;
b = 10;

console.log(a); // 5
console.log(b); // 10
```

ობიექტები და მასივები სხვანაირად მუშაობს. წარმოიდგინე სახლი და ფურცელი, რომელზეც მისი მისამართი წერია. ცვლადში ფურცელია და არა სახლი. ცვლადის მინიჭებისას მისამართს აკოპირებ და ორივე ფურცელს ერთსა და იმავე სახლთან მიჰყავხარ:

```js runnable
const first = { color: "white" };
const second = first;
second.color = "green";

console.log(first.color); // green
console.log(first === second); // true
```

აქ მხოლოდ ერთი ობიექტია. თუ სახლს `second`-ის გავლით შეღებავ, ეს `first`-იდანაც ჩანს.

თუ ცალკე ობიექტი გინდა, ახალი შექმენი და property-ები მასში დააკოპირე. სამი წერტილი ზუსტად ამას აკეთებს:

```js runnable
const original = { color: "white", rooms: 3 };
const copy = { ...original };
copy.color = "green";

console.log(original.color); // white
console.log(copy.rooms); // 3
```
:::

:::deep

## ყველაფერი მნიშვნელობით გადაეცემა {#by-value}

JavaScript ყოველთვის ცვლადის მნიშვნელობას აკოპირებს. ობიექტების შემთხვევაში ეს მნიშვნელობა მიმართვაა (reference). ამიტომ ფუნქცია მიმართვის ასლს იღებს. მას შეუძლია ობიექტის შეცვლა, მაგრამ ვერ აიძულებს გამომძახებლის ცვლადს, სხვა რამეს მიმართოს.

```js runnable
function rename(user) {
  user.name = "Changed";
}

function replace(user) {
  user = { name: "Replaced" };
  return user;
}

const person = { name: "Ana" };
rename(person);
console.log(person.name); // Changed

replace(person);
console.log(person.name); // Changed
```

ენა, რომელსაც ნამდვილი pass-by-reference აქვს, ბოლოს `Replaced`-ს დაბეჭდავდა. JavaScript-ის ქცევის ზუსტი სახელია **call by sharing**.

## იდენტურობა {#identity}

ობიექტებზე `===` მიმართვებს ადარებს, ამიტომ ერთ კითხვას პასუხობს: ეს ერთი და იგივე ობიექტია? იგივე წესი მოქმედებს `includes`-ში, `indexOf`-ში და `Map`-ისა და `Set`-ის გასაღებებზე.

```js runnable
const tag = { id: 1 };
const tags = [tag, { id: 2 }];

console.log(tags.includes(tag)); // true
console.log(tags.includes({ id: 2 })); // false
console.log(tags.some((t) => t.id === 2)); // true
console.log(new Set([{ id: 1 }, { id: 1 }]).size); // 2
```

სტრიქონი primitive-ია და შიგთავსით დარდება, მიუხედავად იმისა, როგორ შეიქმნა.

## რისი კოპირება შეუძლია structuredClone-ს {#structured-clone}

`structuredClone` ჩადგმულ მონაცემს აკოპირებს, მათ შორის `Date`-ს, `Map`-ს, `Set`-ს, typed array-ებსა და წრიულ მიმართვებს. ფუნქციებსა და DOM კვანძებს ვერ აკოპირებს და მათზე `DataCloneError`-ს იწვევს. შენი კლასის ეგზემპლარები ჩვეულებრივ ობიექტებად ბრუნდება, მეთოდების გარეშე.

```js runnable
const event = { title: "Meeting", date: new Date(0), tags: new Set(["work"]) };
const viaJson = JSON.parse(JSON.stringify(event));
const cloned = structuredClone(event);

console.log(typeof viaJson.date); // string
console.log(cloned.date instanceof Date); // true
console.log(cloned.tags.has("work")); // true
```

JSON-ით კოპირების ძველი ხერხი თარიღს ტექსტად აქცევს, `Set`-ს კი ცარიელ ობიექტად.
:::

ეს სურათი აჩვენებს, რას შეიცავს ცვლადები სინამდვილეში:

::visualization{id="heap-stack"}

## ზედაპირული და ღრმა ასლი {#copies}

Spread და `slice` მხოლოდ პირველ დონეს აკოპირებს. ამას **ზედაპირული ასლი** (shallow copy) ჰქვია. ჩადგმული ობიექტები ისევ საერთოა:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi" } };
const shallow = { ...user };

shallow.name = "Nino";
shallow.address.city = "Batumi";

console.log(user.name); // Ana
console.log(user.address.city); // Batumi
```

სახელი დამოუკიდებელია, მისამართი კი ორივეგან ერთი და იგივე ობიექტია. **ღრმა ასლი** (deep copy) ყველა დონეს აორმაგებს:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi" } };
const deep = structuredClone(user);

deep.address.city = "Batumi";

console.log(user.address.city); // Tbilisi
```

| რა გჭირდება                                     | რა გამოიყენო                 |
| ----------------------------------------------- | ---------------------------- |
| ახალი მასივი ან ობიექტი, ერთი დონე              | `[...list]`, `{ ...object }` |
| მონაცემის სრულიად დამოუკიდებელი ასლი            | `structuredClone(value)`     |
| ერთი ნაწილის შეცვლა და დანარჩენის შენარჩუნება   | ასლი ცვლილებამდე მიმავალ გზაზე |

## განახლება საწყისის შეუცვლელად {#immutable-updates}

ხშირად მონაცემის ახალი ვერსია გინდა, ძველი კი უცვლელი უნდა დარჩეს. დააკოპირე ყველა დონე, რომელიც ცვლილებამდე მიდის, დანარჩენი კი ხელახლა გამოიყენე:

```js runnable
const user = { name: "Ana", address: { city: "Tbilisi", zip: "0105" } };

const moved = {
  ...user,
  address: { ...user.address, city: "Batumi" },
};

console.log(user.address.city); // Tbilisi
console.log(moved.address.city); // Batumi
console.log(moved.address.zip); // 0105
```

თანმიმდევრობა მნიშვნელოვანია. Spread-ის შემდეგ დაწერილი property-ები კოპირებულებს ცვლის.

მასივში `map` ერთ ელემენტს ჩაანაცვლებს, `filter` კი ერთს მოაშორებს. ორივე ახალ მასივს აბრუნებს.

## რეალური გამოყენება {#uses}

```js title="cart.js" runnable
const cart = [
  { id: 1, name: "Tea", quantity: 1 },
  { id: 2, name: "Mug", quantity: 2 },
];

function setQuantity(items, id, quantity) {
  return items.map((item) => (item.id === id ? { ...item, quantity } : item));
}

const updated = setQuantity(cart, 2, 5);

console.log(cart[1].quantity); // 2
console.log(updated[1].quantity); // 5
console.log(updated[0] === cart[0]); // true
```

უცვლელი ელემენტი ხელახლა გამოიყენება. ამიტომ პროგრამას შეუძლია შეადაროს `updated[0] === cart[0]` და მაშინვე გაიგოს, რომ იქ არაფერია გადასახატი.

## ხშირი შეცდომები {#mistakes}

:::mistake[ობიექტების ===-ით შედარება]
`{ a: 1 } === { a: 1 }` არის `false`, რადგან ობიექტი ორია. შეადარე ის property-ები, რომლებიც მნიშვნელოვანია, მაგალითად `x.id === y.id`.
:::

:::mistake[Spread-ის ნდობა ჩადგმულ მონაცემებზე]
`{ ...user }`-ის შემდეგ ჩადგმული მისამართი ისევ საერთოა. ისიც დააკოპირე, ან გამოიყენე `structuredClone`.
:::

:::mistake[მასივის ერთი ობიექტით შევსება]
`Array(3).fill({ done: false })` ერთსა და იმავე ობიექტს სამჯერ შეიცავს. გამოიყენე `Array.from({ length: 3 }, () => ({ done: false }))`.
:::

:::mistake[რწმენა, რომ freeze სიღრმეშიც მოქმედებს]
`Object.freeze(config)` მხოლოდ პირველ დონეს იცავს. `config.server.port = 1` მაინც იმუშავებს, თუ `server` ცალკე ობიექტია.
:::

## პრაქტიკა {#practice}

::exercise{slug="references-update-item"}

::exercise{slug="references-predict-copy"}

::exercise{slug="references-fix-defaults"}

::exercise{slug="references-complete-update"}

::exercise{slug="references-independent-copy"}

::exercise{slug="references-same-contents"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
