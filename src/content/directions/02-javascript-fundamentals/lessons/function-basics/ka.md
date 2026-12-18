---
title: ფუნქციების საფუძვლები
summary: ფუნქცია კოდის ნაწილია, რომელსაც სახელი აქვს და რომლის გაშვებაც ნებისმიერ დროს შეგიძლია. ამ გაკვეთილში ისწავლი პარამეტრებს, დაბრუნებულ მნიშვნელობას, arrow ფუნქციებს და ჩვევებს, რომლებიც ფუნქციას გასაგებსა და მრავალჯერად გამოსადეგს ხდის.
objectives:
  - ფუნქციის განსაზღვრა და გამოძახება პარამეტრებითა და ნაგულისხმევი მნიშვნელობებით
  - მნიშვნელობის დაბრუნებასა და დაბეჭდვას შორის განსხვავების ახსნა
  - ერთი და იმავე ფუნქციის დაწერა როგორც declaration-ით, ისე arrow ფუნქციით
  - ფუნქციის გადაცემა სხვა ფუნქციისთვის
---

## რატომ გვჭირდება ფუნქციები {#why}

ფუნქციების გარეშე ერთსა და იმავე ხაზებს ყველა საჭირო ადგილას გადააკოპირებდი. როცა წესი შეიცვლებოდა, ყველა ასლი უნდა შეგეცვალა, ერთი კი აუცილებლად დაგავიწყდებოდა. ფუნქცია წესს ერთ ადგილას ინახავს და სახელს არქმევს. დანარჩენი პროგრამა მხოლოდ იმას ამბობს, რა უნდა, და არა იმას, როგორ კეთდება.

:::beginner
წარმოიდგინე, რომ ფუნქცია პატარა მანქანაა. შიგნით რაღაცას დებ, მანქანა მუშაობს და შედეგი გამოდის.

```js title="area.js" runnable
function area(width, height) {
  return width * height;
}

console.log(area(4, 3)); // 12
console.log(area(10, 2)); // 20
```

აქ ორი ცალკე მომენტია:

- ფუნქციის **განსაზღვრა**: ხაზები, რომლებიც `function`-ით იწყება, მანქანას აღწერს. ჯერ არაფერი ითვლება.
- ფუნქციის **გამოძახება**: `area(4, 3)` მანქანას ნამდვილი მნიშვნელობებით უშვებს.

`width` და `height` **პარამეტრებია**, ანუ სახელები იმ მნიშვნელობებისთვის, რომლებსაც ფუნქცია მიიღებს. გადაცემულ მნიშვნელობებს, `4`-სა და `3`-ს, **არგუმენტები** ჰქვია.

`return` შედეგს იქ აბრუნებს, საიდანაც ფუნქცია გამოიძახეს. შეგიძლია შეინახო, დაბეჭდო ან სხვა გამოთვლაში გამოიყენო:

```js runnable
function double(n) {
  return n * 2;
}

const result = double(5) + 1;
console.log(result); // 11
console.log(double(double(3))); // 12
```
:::

:::deep

## Function declaration და hoisting {#hoisting}

Function declaration მთელ თავის scope-შია ხელმისაწვდომი, იმ ხაზის ზემოთაც კი, სადაც დაწერილია, რადგან ის scope-ის კოდის გაშვებამდე იქმნება. `const`-ში შენახული arrow ფუნქცია `const`-ის წესებს ემორჩილება: მისი ნაადრევი გამოყენება `ReferenceError`-ს იწვევს.

```js runnable
console.log(square(4)); // 16

function square(n) {
  return n * n;
}

try {
  cube(2);
} catch (error) {
  console.log(error.name); // ReferenceError
}

const cube = (n) => n ** 3;
```

## როგორ გადაეცემა არგუმენტები {#arguments}

პარამეტრი ახალი ცვლადია, რომელიც არგუმენტის ასლს იღებს. ობიექტებისა და მასივების შემთხვევაში კოპირდება მიმართვა (reference). პარამეტრისთვის ახალი მნიშვნელობის მინიჭება გამომძახებელზე არასდროს მოქმედებს, იმ ობიექტის შეცვლა კი, რომელსაც ის მიმართავს, მოქმედებს.

```js runnable
function change(number, list) {
  number = 100;
  list.push("new");
}

const count = 1;
const items = [];
change(count, items);

console.log(count); // 1
console.log(items.length); // 1
```

## გამოტოვებული და ზედმეტი არგუმენტები {#arity}

JavaScript არგუმენტების რაოდენობას არ ამოწმებს. გამოტოვებული `undefined` ხდება, ზედმეტი კი უგულებელყოფილია. **Rest პარამეტრი** ნებისმიერი რაოდენობის არგუმენტს ნამდვილ მასივში აგროვებს:

```js runnable
function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}

console.log(sum(1, 2, 3, 4)); // 10
console.log(sum()); // 0
```

ნაგულისხმევი მნიშვნელობა მაშინ გამოიყენება, როცა არგუმენტი `undefined`-ია, და არა მაშინ, როცა ის `null` ან `0`-ია. ნაგულისხმევი გამოსახულება ყოველ გამოძახებაზე ხელახლა გამოითვლება, ამიტომ `function add(item, list = [])` ყოველ ჯერზე ახალ მასივს იღებს.
:::

## დაბრუნება დაბეჭდვა არ არის {#return}

`console.log` მნიშვნელობას კონსოლში უჩვენებს მას, ვინც კონსოლს უყურებს. `return` მნიშვნელობას პროგრამას აძლევს. ფუნქცია `return`-ის გარეშე `undefined`-ს აბრუნებს.

```js runnable
function printTotal(a, b) {
  console.log(a + b); // 5
}

const total = printTotal(2, 3);
console.log(total); // undefined
```

`return` ფუნქციას მაშინვე ასრულებს. ეს მოსახერხებელია განსაკუთრებული შემთხვევების თავიდანვე დასამუშავებლად, რომ ძირითადი ნაწილი ჩადგმული პირობებისგან თავისუფალი დარჩეს:

```js runnable
function describe(name) {
  if (!name) {
    return "Hello, guest";
  }
  return `Hello, ${name}`;
}

console.log(describe("")); // Hello, guest
console.log(describe("Nino")); // Hello, Nino
```

## ნაგულისხმევი მნიშვნელობები {#defaults}

პარამეტრს შეიძლება ჰქონდეს მნიშვნელობა, რომელიც მაშინ გამოიყენება, როცა გამომძახებელი მას გამოტოვებს:

```js runnable
function price(amount, currency = "GEL") {
  return `${amount} ${currency}`;
}

console.log(price(20)); // 20 GEL
console.log(price(20, "EUR")); // 20 EUR
```

ნაგულისხმევი მნიშვნელობის მქონე პარამეტრები ბოლოში დაწერე, რომ მათი გამოტოვება შესაძლებელი იყოს.

## Arrow ფუნქციები {#arrows}

**Arrow ფუნქცია** ფუნქციის დაწერის უფრო მოკლე გზაა. ამ მაგალითში სამივე ფუნქცია ერთნაირი პრინციპით მუშაობს:

```js runnable
function addOne(n) {
  return n + 1;
}

const addTwo = (n) => {
  return n + 2;
};

const addThree = (n) => n + 3;

console.log(addOne(1), addTwo(1), addThree(1)); // 2 3 4
```

როცა ფუნქციის ტანი ერთადერთი გამოსახულებაა, ფიგურული ფრჩხილებისა და `return`-ის გამოტოვება შეგიძლია. ობიექტის ასე დასაბრუნებლად ის მრგვალ ფრჩხილებში ჩასვი: `() => ({ ok: true })`.

ფაილის მთავარი ფუნქციებისთვის declaration გამოიყენე, arrow კი მოკლე ფუნქციებისთვის, რომლებსაც სხვა ფუნქციებს გადასცემ. Arrow ფუნქცია `this`-საც სხვანაირად ექცევა, რაც მეთოდების წერისას გახდება მნიშვნელოვანი.

## ფუნქცია მნიშვნელობაა {#values}

ფუნქცია შეიძლება ცვლადში შეინახო, მასივში ჩადო ან სხვა ფუნქციას გადასცე. ფუნქციას, რომელსაც მოგვიანებით გამოსაძახებლად გადასცემ, **callback** ჰქვია. ეს უკვე გამოიყენე `map`-სა და `filter`-თან.

```js runnable
function applyToAll(list, action) {
  const results = [];
  for (const item of list) {
    results.push(action(item));
  }
  return results;
}

const upper = applyToAll(["a", "b"], (text) => text.toUpperCase());
console.log(upper.join(" ")); // A B
```

ყურადღება მიაქციე ფრჩხილებს. `action` თავად ფუნქციაა, `action(item)` კი მას იძახებს.

## როგორია კარგი ფუნქცია {#good}

- ერთ საქმეს აკეთებს და სახელი ამბობს, რომელს. სახელი, როგორც წესი, ზმნით იწყება: `calculateTotal`, `isValid`, `sendMessage`.
- ყველაფერს, რაც სჭირდება, პარამეტრებით იღებს, შედეგს კი `return`-ით აბრუნებს.
- ერთნაირ არგუმენტებზე ერთნაირ შედეგს იძლევა და გარეთ არაფერს ცვლის. ასეთ ფუნქციას **pure** ჰქვია და მისი ტესტირება ყველაზე ადვილია.

```js title="order.js" runnable
const subtotal = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0);
const delivery = (amount) => (amount >= 50 ? 0 : 5);

function orderTotal(items) {
  const amount = subtotal(items);
  return amount + delivery(amount);
}

const order = [
  { price: 12, quantity: 2 },
  { price: 8, quantity: 1 },
];
console.log(orderTotal(order)); // 37
```

ყოველი წესი საკუთარ პატარა ფუნქციაშია. თუ მომავალ თვეს უფასო მიწოდება სხვა თანხიდან დაიწყება, ზუსტად ერთი ხაზი შეიცვლება.

## ხშირი შეცდომები {#mistakes}

:::mistake[return-ის დავიწყება]
ფუნქცია სწორ მნიშვნელობას ითვლის და შემდეგ კარგავს. თუ შედეგი უმიზეზოდ `undefined`-ია, პირველ რიგში გამოტოვებული `return` ეძებე.
:::

:::mistake[return-ის შემდეგ ახალ ხაზზე გადასვლა]
თუ `return` ხაზზე მარტო დგას, JavaScript მის შემდეგ წერტილმძიმეს სვამს და მომდევნო ხაზზე დაწერილი მნიშვნელობა აღარ ბრუნდება. მნიშვნელობა იმავე ხაზზე დაიწყე.
:::

:::mistake[ფუნქციის გამოძახება გადაცემის ნაცვლად]
`button.addEventListener("click", save())` `save`-ს მაშინვე იძახებს და მის შედეგს გადასცემს. გადაეცი თავად ფუნქცია: `save`, ფრჩხილების გარეშე.
:::

:::mistake[გარე ცვლადებზე დაყრდნობა]
ფუნქცია, რომელიც გარე ცვლადებს კითხულობს ან ცვლის, სხვადასხვანაირად იქცევა იმის მიხედვით, რა მოხდა მანამდე. მნიშვნელობები არგუმენტებად გადაეცი.
:::

## პრაქტიკა {#practice}

::exercise{slug="functions-discount"}

::exercise{slug="functions-predict-return"}

::exercise{slug="functions-fix-return"}

::exercise{slug="functions-complete-arrow"}

::exercise{slug="functions-pass-callback"}

::exercise{slug="functions-count-matching"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
