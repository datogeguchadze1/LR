---
title: Map და Set
summary: Map ნებისმიერი სახის გასაღებს მნიშვნელობასთან აკავშირებს. Set თითოეულ მნიშვნელობას მხოლოდ ერთხელ ინახავს. ამ გაკვეთილში ნახავ, რას აკეთებენ ისინი ობიექტსა და მასივზე უკეთ და როგორ ხდის ეს ძებნას, დათვლასა და დაჯგუფებას სწრაფსა და მარტივს.
objectives:
  - მონაცემის შენახვა და წაკითხვა Map-ით, ნებისმიერი ტიპის გასაღებით
  - გამეორებების მოშორება და კუთვნილების შემოწმება Set-ით
  - სწორი არჩევანი ობიექტს, Map-ს, მასივსა და Set-ს შორის
  - კოლექციების გამოყენება ნელი ჩადგმული ციკლების თავიდან ასაცილებლად
---

## რატომ არის ეს მნიშვნელოვანი {#why}

ობიექტსა და მასივს თითქმის ყველაფერი შეუძლია, მაგრამ ყველაფერი ერთნაირად კარგად არა. ობიექტი ყველა გასაღებს ტექსტად აქცევს და ისეთ სახელებს იღებს მემკვიდრეობით, რომლებიც არასდროს დაგიმატებია. მასივს რამის საპოვნელად ელემენტების სათითაოდ გადარჩევა უწევს. `Map` და `Set` ზუსტად ამ ამოცანებისთვის შეიქმნა: რაღაცის მოსაძებნად და იმის დასამახსოვრებლად, რაც უკვე ნახე.

:::beginner
**Set** ტომარაა, რომელშიც თითოეული ნივთი მხოლოდ ერთხელ შეიძლება იყოს. თუ იმავეს კიდევ ჩადებ, არაფერი მოხდება:

```js runnable
const visitors = new Set();
visitors.add("Ana");
visitors.add("Luka");
visitors.add("Ana");

console.log(visitors.size); // 2
console.log(visitors.has("Luka")); // true
```

ამიტომ მასივიდან გამეორებების მოშორება ძალიან მოკლედ იწერება:

```js runnable
const numbers = [3, 1, 3, 2, 1];
const unique = [...new Set(numbers)];

console.log(unique.join(", ")); // 3, 1, 2
```

**Map** ორსვეტიანი ცხრილია. მარცხნივ გასაღებია, მარჯვნივ კი მნიშვნელობა:

```js runnable
const stock = new Map();
stock.set("tea", 12);
stock.set("coffee", 5);
stock.set("tea", 11);

console.log(stock.get("tea")); // 11
console.log(stock.has("milk")); // false
console.log(stock.size); // 2
```

წერ `set`-ით, კითხულობ `get`-ით და ამოწმებ `has`-ით. გასაღები მხოლოდ ერთხელ გვხვდება, ამიტომ მეორე `set("tea", ...)` პირველ მნიშვნელობას ცვლის.
:::

:::deep

## როგორ დარდება გასაღებები {#same-value-zero}

`Map` და `Set` ალგორითმს **SameValueZero** იყენებს. ის `===`-ივით მუშაობს, ერთი გამონაკლისით: `NaN` საკუთარი თავის ტოლია. ობიექტები იდენტურობით დარდება, ამიტომ ერთნაირი შიგთავსის ორი ობიექტი ორი სხვადასხვა გასაღებია.

```js runnable
const set = new Set([NaN, NaN, 0, -0]);
console.log(set.size); // 2

const map = new Map();
map.set({ id: 1 }, "first");
console.log(map.get({ id: 1 })); // undefined

const key = { id: 1 };
map.set(key, "second");
console.log(map.get(key)); // second
```

შედგენილი გასაღებისთვის ხშირად ტექსტს აწყობენ, მაგალითად `${x},${y}`-ს. დარწმუნდი, რომ გამყოფი თავად ნაწილებში ვერ შეგვხვდება.

## ძებნის ფასი {#cost}

სპეციფიკაცია მოითხოვს, რომ წვდომა საშუალოდ წრფივზე ნაკლებ დროს იკავებდეს. ძრავები hash table-ს იყენებს, ამიტომ `has`, `get`, `set` და `delete` ათ ჩანაწერზე დაახლოებით იმდენივე დროს საჭიროებს, რამდენსაც მილიონზე. `array.includes`-ს კი ელემენტების ერთმანეთის მიყოლებით შედარება უწევს. ციკლში ეს განსხვავება მრავლდება: n სიგრძის მასივში m მნიშვნელობის ძებნას n-ჯერ m ნაბიჯი სჭირდება, `Set`-ით კი n-ს პლუს m.

## ცვლილება გავლისას {#live-iteration}

`Map`-ისა და `Set`-ის iterator-ები ცოცხალია. ციკლის დროს დამატებული ჩანაწერებიც ინახულება, წაშლილები კი გამოტოვებულია. მიმდინარე ჩანაწერის წაშლა უსაფრთხოა. ყოველ გავლაზე ახალი ჩანაწერის დამატება კი უსასრულო ციკლს ქმნის.

```js runnable
const queue = new Set([1]);
const visited = [];

for (const n of queue) {
  visited.push(n);
  if (n < 4) queue.add(n + 1);
}

console.log(visited.join(" ")); // 1 2 3 4
```
:::

## Map-თან მუშაობა {#map}

`Map` წყვილების სიიდან შეგიძლია შექმნა და პირდაპირ `for...of`-ით გაიარო:

```js runnable
const prices = new Map([
  ["tea", 4],
  ["coffee", 6],
]);

for (const [name, price] of prices) {
  console.log(`${name} costs ${price}`); // tea costs 4, then coffee costs 6
}

console.log([...prices.keys()].join(", ")); // tea, coffee
prices.delete("tea");
console.log(prices.size); // 1
```

`Map` გასაღებების დამატების თანმიმდევრობას ინახავს. მისი გასაღები ნებისმიერი ტიპის შეიძლება იყოს, მათ შორის რიცხვი და ობიექტი.

## ობიექტი თუ Map? {#object-or-map}

| თვისება                     | ობიექტი                                   | `Map`                           |
| --------------------------- | ----------------------------------------- | ------------------------------- |
| გასაღებების ტიპი            | ტექსტი და symbol                          | ნებისმიერი                      |
| ჩანაწერების რაოდენობა       | `Object.keys(o).length`                   | `map.size`                      |
| თანმიმდევრობა               | ჯერ რიცხვითი გასაღებები                   | ყოველთვის დამატების თანმიმდევრობა |
| უკვე არსებული სახელები      | `toString` და სხვა, მემკვიდრეობით         | არ არის                         |
| `JSON.stringify`            | პირდაპირ მუშაობს                          | გარდაქმნა სჭირდება              |
| რისთვის ჯობია               | ჩანაწერი ცნობილი ველებით                  | ცხრილი ცვალებადი გასაღებებით    |

მარტივი წესი: თუ გასაღებების სახელებს შენ წერ კოდში, ობიექტი გამოიყენე. თუ გასაღებები მონაცემებიდან მოდის, `Map` გამოიყენე.

```js runnable
const map = new Map([["a", 1]]);

const object = Object.fromEntries(map);
console.log(JSON.stringify(object)); // {"a":1}
console.log(new Map(Object.entries(object)).get("a")); // 1
```

## Set-თან მუშაობა {#set}

ორი `Set`-ის კომბინაციას ადრე `filter` სჭირდებოდა. თანამედროვე გარემოს ამისთვის მეთოდები აქვს:

```js runnable
const frontend = new Set(["Ana", "Luka"]);
const backend = new Set(["Luka", "Nino"]);

const both = [...frontend].filter((name) => backend.has(name));
const all = new Set([...frontend, ...backend]);

console.log(both.join(", ")); // Luka
console.log(all.size); // 3
```

უფრო ახალი ფორმაა `frontend.intersection(backend)` და `frontend.union(backend)`. არსებობს `difference`, `isSubsetOf` და სხვებიც.

## ნელი ციკლების თავიდან აცილება {#performance}

ვთქვათ, ყოველ შეკვეთას მომხმარებლის სახელი უნდა დაუმატო. თუ ციკლში `customers.find(...)` წერია, თითოეული შეკვეთისთვის მომხმარებლების მთელი სია გადაირჩევა. `Map`-ის შემთხვევაში ცხრილს ერთხელ ააწყობ და შემდეგ პირდაპირ პოულობ:

```js title="join.js" runnable
const customers = [
  { id: 7, name: "Ana" },
  { id: 9, name: "Luka" },
];
const orders = [
  { customerId: 9, total: 20 },
  { customerId: 7, total: 35 },
];

const byId = new Map(customers.map((customer) => [customer.id, customer]));

const lines = orders.map((order) => `${byId.get(order.customerId).name}: ${order.total}`);
console.log(lines.join(" | ")); // Luka: 20 | Ana: 35
```

10 000 შეკვეთისა და 10 000 მომხმარებლის შემთხვევაში ეს 100 მილიონამდე შედარებას დაახლოებით 20 000 ნაბიჯით ცვლის.

## რეალური გამოყენება {#uses}

დათვლა და დაჯგუფება `Map`-ის კლასიკური ამოცანებია:

```js title="grouping.js" runnable
const words = ["tea", "milk", "tea", "sugar", "milk", "tea"];

const counts = new Map();
for (const word of words) {
  counts.set(word, (counts.get(word) ?? 0) + 1);
}

const ranking = [...counts].sort((a, b) => b[1] - a[1]);
console.log(ranking[0].join(": ")); // tea: 3
```

## ხშირი შეცდომები {#mistakes}

:::mistake[Map-ში ობიექტივით ჩაწერა]
`map["tea"] = 4` ობიექტზე ჩვეულებრივ property-ს ქმნის და არა ჩანაწერს. `map.get("tea")` ისევ `undefined`-ია. ყოველთვის `set` და `get` გამოიყენე.
:::

:::mistake[ერთნაირად გამოსახული ობიექტის გასაღებად გამოყენება]
`map.get({ id: 1 })` ვერასდროს ვერაფერს პოულობს, რადგან ფრჩხილებში ახალი ობიექტია. გასაღებად `id` გამოიყენე.
:::

:::mistake[Map-ის პირდაპირ JSON-ად გარდაქმნა]
`JSON.stringify(new Map([["a", 1]]))` იძლევა `{}`-ს. ჯერ გარდაქმენი `Object.fromEntries(map)`-ით ან `[...map]`-ით.
:::

:::mistake[განმეორებული ობიექტების Set-ით მოშორება]
`new Set(users)` მხოლოდ ერთსა და იმავე ობიექტზე მიმართვებს აშორებს. ერთნაირი შიგთავსისთვის გამოიყენე `Map`, სადაც გასაღები `id`-ია.
:::

## პრაქტიკა {#practice}

::exercise{slug="maps-group-by"}

::exercise{slug="maps-predict-keys"}

::exercise{slug="maps-fix-duplicates"}

::exercise{slug="maps-complete-count"}

::exercise{slug="maps-choose-structure"}

::exercise{slug="maps-tag-index"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
