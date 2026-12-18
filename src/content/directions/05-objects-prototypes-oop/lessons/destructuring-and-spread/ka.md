---
title: Destructuring და Spread
summary: Destructuring ობიექტიდან და მასივიდან მნიშვნელობებს ერთი ნაბიჯით იღებს. Spread კი მათ ახალში დებს. ამ გაკვეთილში ორივე მიმართულებას ნახავ, ნაგულისხმევი მნიშვნელობებით, სახელის შეცვლითა და rest pattern-ით, და გაიგებ, სად ხდის ეს კოდს უფრო გასაგებს.
objectives:
  - ობიექტიდან და მასივიდან მნიშვნელობების ამოღება destructuring-ით
  - მნიშვნელობისთვის სახელის შეცვლა, ნაგულისხმევის მიწოდება და დანარჩენის შეგროვება
  - ფუნქციის პარამეტრების უსაფრთხო destructuring
  - ობიექტებისა და მასივების კოპირება და გაერთიანება spread-ით
---

## რატომ არის ეს მნიშვნელოვანი {#why}

კოდი, რომელიც ობიექტებთან მუშაობს, სავსეა ისეთი ხაზებით, როგორიცაა `const name = user.name;`. ისინი ერთსა და იმავეს ორჯერ ამბობს და საინტერესო ნაწილს მალავს. Destructuring ერთ ხაზზე ამბობს, რომელი მნიშვნელობები სჭირდება კოდს. მას თითქმის ყველა თანამედროვე პროექტში შეხვდები, React-ის კომპონენტები კი მის გარეშე ძნელი წარმოსადგენია.

:::beginner
**Destructuring** ჩანთის ამოლაგებას ჰგავს. მარცხენა მხარეს წერ ნიმუშს, რომელიც ობიექტს ჰგავს, და მნიშვნელობები იმავე სახელის ცვლადებში ხვდება:

```js runnable
const user = { name: "Ana", age: 24, city: "Tbilisi" };
const { name, age } = user;

console.log(name); // Ana
console.log(age); // 24
```

ეს ხაზი ორ ცვლადს ქმნის. ობიექტი არ იცვლება და ყველაფრის ამოღება სავალდებულო არ არის.

მასივისთვის კვადრატულ ფრჩხილებს იყენებ. აქ პოზიციაა მნიშვნელოვანი და არა სახელი:

```js runnable
const colors = ["red", "green", "blue"];
const [first, second] = colors;

console.log(first); // red
console.log(second); // green
```

**Spread** საპირისპირო მიმართულებით მუშაობს. სამ წერტილს მასივის ან ობიექტის შიგთავსი ახალში გადააქვს:

```js runnable
const fruit = ["apple", "pear"];
const basket = [...fruit, "plum"];

console.log(basket.join(", ")); // apple, pear, plum
console.log(fruit.length); // 2
```
:::

:::deep

## ობიექტსა და მასივს სხვადასხვა წესი აქვს {#protocols}

მასივის ნიმუში ნებისმიერ **iterable**-თან მუშაობს: სტრიქონთან, `Map`-თან, `Set`-თან, generator-თან. ის მხოლოდ იმდენ ელემენტს იღებს, რამდენიც სჭირდება. ობიექტის ნიმუში property-ებს კითხულობს, მემკვიდრეობით მიღებულის ჩათვლით, და ყველა მნიშვნელობასთან მუშაობს, გარდა `null`-ისა და `undefined`-ისა.

```js runnable
const [a, b] = "Go";
console.log(a, b); // G o

const { length } = "Tbilisi";
console.log(length); // 7

try {
  const { x } = null;
} catch (error) {
  console.log(error.name); // TypeError
}
```

იგივე განსხვავება spread-საც ეხება. `[...value]`-ს iterable სჭირდება და ჩვეულებრივ ობიექტზე შეცდომას იწვევს. `{ ...value }` ობიექტის საკუთარ enumerable property-ებს აკოპირებს, `null`-სა და `undefined`-ს კი უბრალოდ უგულებელყოფს.

## ნაგულისხმევი მხოლოდ საჭიროებისას გამოითვლება {#lazy-defaults}

ნაგულისხმევი მნიშვნელობა გამოსახულებაა. ის მხოლოდ მაშინ გამოითვლება, როცა მნიშვნელობა `undefined`-ია, და შეუძლია ნიმუშში მარცხნივ მდგომი ცვლადების გამოყენება:

```js runnable
function expensive() {
  console.log("calculating"); // calculating
  return 10;
}

const { width = expensive() } = { width: 5 };
const { height = expensive() } = {};

console.log(width, height); // 5 10
```

`calculating` ერთხელ ჩნდება, თუმცა ნაგულისხმევი ორია.

## არსებული ცვლადისთვის მინიჭება {#assignment}

Destructuring გამოცხადების გარეშეც მუშაობს. ამ შემთხვევაში ობიექტის ნიმუში მრგვალ ფრჩხილებში უნდა ჩაისვას, რადგან ფიგურული ფრჩხილით დაწყებული ბრძანება ბლოკად იკითხება:

```js runnable
let x = 1;
let y = 2;
[x, y] = [y, x];
console.log(x, y); // 2 1

let total;
({ total } = { total: 99 });
console.log(total); // 99
```
:::

## სახელის შეცვლა და ნაგულისხმევი მნიშვნელობა {#rename-default}

```js runnable
const settings = { theme: "dark", size: null };

const { theme: color, language = "en", size = 14 } = settings;

console.log(color); // dark
console.log(language); // en
console.log(size); // null
```

- `theme: color` კითხულობს property-ს `theme` და ცვლადს `color`-ს არქმევს. ორწერტილი წაიკითხე, როგორც "ჩადე აქ".
- `language = "en"` მნიშვნელობას აწვდის, თუ property `undefined`-ია ან არ არსებობს.
- `null` მნიშვნელობად ითვლება, ამიტომ `size`-ის ნაგულისხმევი არ გამოიყენება.

ორივე ერთად შეიძლება: `{ theme: color = "light" }`.

## ჩადგმული ნიმუშები {#nested}

```js runnable
const order = { id: 7, customer: { name: "Luka", address: { city: "Batumi" } } };

const {
  id,
  customer: {
    name,
    address: { city },
  },
} = order;

console.log(id, name, city); // 7 Luka Batumi
```

`customer` და `address` მხოლოდ გზის ნაბიჯებია, ამიტომ ამ სახელის ცვლადები არ იქმნება. ორ დონეზე მეტი მალე ძნელად წასაკითხი ხდება. ასეთ დროს ორი ხაზი დაწერე, ან `order.customer.address.city`.

## დანარჩენის შეგროვება {#rest}

იგივე სამი წერტილი მინიჭების მარცხენა მხარეს ყველაფერს აგროვებს, რაც დარჩა:

```js runnable
const [winner, ...others] = ["Ana", "Luka", "Nino"];
console.log(winner); // Ana
console.log(others.length); // 2

const { password, ...safe } = { name: "Ana", password: "secret", age: 24 };
console.log(Object.keys(safe).join(", ")); // name, age
```

Rest ელემენტი ბოლო უნდა იყოს. წერტილების მნიშვნელობას ადგილი გეუბნება: ნიმუშში ისინი **აგროვებს**, გამოსახულებაში კი **შლის**.

## ფუნქციის პარამეტრებში {#parameters}

ფუნქცია, რომელსაც ბევრი პარამეტრი აქვს, ერთი ობიექტით უფრო მოსახერხებელია. გამომძახებელი სახელებს ხედავს და თანმიმდევრობას მნიშვნელობა არ აქვს:

```js title="button.js" runnable
function createButton({ text, color = "blue", disabled = false } = {}) {
  return `${text ?? "Button"} (${color}${disabled ? ", disabled" : ""})`;
}

console.log(createButton({ text: "Save" })); // Save (blue)
console.log(createButton({ text: "Delete", color: "red", disabled: true })); // Delete (red, disabled)
console.log(createButton()); // Button (blue)
```

ბოლოში დაწერილი `= {}` მნიშვნელოვანია. მის გარეშე უარგუმენტო გამოძახება `undefined`-ის destructuring-ს შეეცდებოდა და `TypeError`-ს გამოიწვევდა.

## კოპირება და გაერთიანება {#combining}

```js runnable
const defaults = { theme: "light", size: 14 };
const chosen = { theme: "dark" };

const settings = { ...defaults, ...chosen };
console.log(settings.theme, settings.size); // dark 14

const numbers = [3, 9, 4];
console.log(Math.max(...numbers)); // 9
```

ერთნაირი სახელების შემთხვევაში უფრო გვიანდელი იმარჯვებს. ფუნქციის გამოძახებისას spread მასივს ცალკეულ არგუმენტებად აქცევს. ასლები ზედაპირულია, ამიტომ ჩადგმული ობიექტები ისევ საერთოა.

## რეალური გამოყენება {#uses}

```js title="response.js" runnable
const response = {
  status: 200,
  data: { items: [{ id: 1, title: "Tea" }, { id: 2, title: "Mug" }], total: 2 },
};

const {
  status,
  data: { items = [], total = 0 },
} = response;

const lines = items.map(({ id, title }) => `${id}. ${title}`);

console.log(status, total); // 200 2
console.log(lines.join(" ")); // 1. Tea 2. Mug
```

ნიმუში აჩვენებს, პასუხის რომელი ნაწილები გამოიყენება. `map`-ის callback-ში destructuring-ის წყალობით ცვლადი `item` აღარ გვჭირდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ორწერტილის ტიპად ან მნიშვნელობად წაკითხვა]
`const { name: title } = book` ქმნის ცვლადს `title` და არა `name`. ამის შემდეგ `name`-ის გამოყენება `ReferenceError`-ს იძლევა.
:::

:::mistake[იმის destructuring, რაც შეიძლება არ არსებობდეს]
`const { city } = user.address` იშლება, თუ მისამართი არ არის. დაწერე `const { city } = user.address ?? {}`.
:::

:::mistake[ნაგულისხმევის მოლოდინი null-ისთვის]
ნაგულისხმევი მხოლოდ `undefined`-ს ცვლის. თუ სერვერი `null`-ს აგზავნის, destructuring-ის შემდეგ `??` გამოიყენე.
:::

:::mistake[Spread-ის არასწორი თანმიმდევრობა]
`{ ...chosen, ...defaults }`-ში ნაგულისხმევი მნიშვნელობები მომხმარებლის არჩევანს გადაეწერება. უფრო მნიშვნელოვანი ობიექტი ბოლოს იწერება.
:::

## პრაქტიკა {#practice}

::exercise{slug="destructuring-format-user"}

::exercise{slug="destructuring-predict-values"}

::exercise{slug="destructuring-fix-options"}

::exercise{slug="destructuring-complete-rest"}

::exercise{slug="destructuring-collect-or-spread"}

::exercise{slug="destructuring-merge"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
