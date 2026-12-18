---
title: ტიპების გარდაქმნა და ტოლობა
summary: JavaScript ხშირად გარდაქმნის მნიშვნელობას ერთი ტიპიდან მეორეში ისე, რომ ამას არავინ სთხოვს. ამ გაკვეთილში გაიგებ, როდის ხდება ეს, რა წესებით და როგორ დაწერო კოდი, სადაც ყველა გარდაქმნა ხილული და განზრახულია.
objectives:
  - აშკარა გარდაქმნის გარჩევა ფარული გარდაქმნისგან (coercion)
  - სხვადასხვა ტიპის შემცველი გამოსახულების შედეგის განსაზღვრა +, -, შედარებისა და პირობის შემთხვევაში
  - ==-ის წესების ახსნა და სწორი არჩევანი ===-ს, == null-სა და Object.is-ს შორის
  - მნიშვნელობის ტიპის საიმედოდ შემოწმება, null-ისა და მასივის ჩათვლით
---

## რატომ არის coercion მნიშვნელოვანი {#why}

მონაცემი გამუდმებით არასწორი ტიპით მოდის: ფორმის ველებში ტექსტია, მისამართის პარამეტრებში ტექსტია, JSON ფაილში კი `"5"` წერია, როცა `5`-ს ელოდი. JavaScript იშვიათად წუწუნებს. ის მნიშვნელობას გარდაქმნის და აგრძელებს, ზოგჯერ ისეთი შედეგით, რომელიც არავის უნდოდა. როცა წესები იცი, უცნაური შედეგები პროგნოზირებადი ხდება და მათი უმეტესობის თავიდან აცილებაც შეგიძლია.

:::beginner
**გარდაქმნა** (conversion) ნიშნავს ერთი ტიპის მნიშვნელობის მეორე ტიპად ქცევას. შეგიძლია ეს თავად მოითხოვო:

```js runnable
console.log(Number("5") + 1); // 6
console.log(String(5) + 1); // 51
console.log(Boolean("")); // false
```

ეს **აშკარა** (explicit) გარდაქმნაა. ყველა, ვინც კოდს კითხულობს, ხედავს, რა ხდება.

JavaScript თავადაც გარდაქმნის მნიშვნელობას, როცა ტიპები ოპერატორს არ შეესაბამება. ეს **ფარული** (implicit) გარდაქმნაა, ანუ **coercion**:

```js runnable
console.log("5" - 1); // 4
console.log("5" + 1); // 51
console.log("5" * "2"); // 10
```

გამოკლება და გამრავლება მხოლოდ რიცხვებთან მუშაობს, ამიტომ ტექსტი რიცხვად იქცევა. პლუსს კი ორი მოვალეობა აქვს: შეკრება და შეერთება. როგორც კი ერთ-ერთი მხარე ტექსტია, ის აერთებს.

მოულოდნელობების უმეტესობას ერთი მარტივი ჩვევა აგაცილებს: მნიშვნელობა ერთხელ და აშკარად გარდაქმენი იქ, სადაც ის პროგრამაში შემოდის. ამის შემდეგ მხოლოდ სწორ ტიპებთან იმუშავე და შედარებისთვის `===` გამოიყენე.
:::

:::deep

## ობიექტიდან primitive-მდე {#to-primitive}

ოპერატორები primitive მნიშვნელობებთან მუშაობს. თუ ერთ-ერთი ოპერანდი ობიექტია, ძრავი ჯერ აბსტრაქტულ ოპერაციას **ToPrimitive** ასრულებს. ის ეძებს მეთოდს `[Symbol.toPrimitive]`, თუ ვერ იპოვა, ცდის `valueOf`-სა და `toString`-ს. ჩვეულებრივი ობიექტის `valueOf` თავად ობიექტს აბრუნებს, ამიტომ შედეგს `toString` განსაზღვრავს.

```js runnable
console.log([1, 2] + [3]); // 1,23
console.log(String({})); // [object Object]
console.log([] + 1); // 1
console.log([5] * 2); // 10
```

მასივი მძიმით შეერთებულ ელემენტებად იქცევა. ამიტომ ცარიელი მასივი `""` ხდება, `[5]` კი `"5"`, რომელსაც შემდეგ `*` რიცხვად აქცევს.

საკუთარი ობიექტის გარდაქმნა შენც შეგიძლია განსაზღვრო. მეთოდი მინიშნებას იღებს: `"number"`, `"string"` ან `"default"`.

```js runnable
const price = {
  amount: 20,
  currency: "GEL",
  [Symbol.toPrimitive](hint) {
    return hint === "string" ? `${this.amount} ${this.currency}` : this.amount;
  },
};

console.log(`${price}`); // 20 GEL
console.log(price * 2); // 40
```

`Date` იმავე მექანიზმს იყენებს. სწორედ ამიტომ ორი `Date` ობიექტის გამოკლება მილიწამებს იძლევა.

## ==-ის ნაბიჯები {#loose-equality}

`==`-ის შემთხვევაში სპეციფიკაცია ფიქსირებულ სიას მიჰყვება. გამარტივებულად:

1. ერთნაირი ტიპი: შეადარე `===`-ის მსგავსად.
2. `null` და `undefined` ერთმანეთის ტოლია და სხვა არაფრის.
3. რიცხვი და სტრიქონი: სტრიქონი რიცხვად გარდაქმენი.
4. ერთ-ერთი მხარე boolean-ია: რიცხვად გარდაქმენი და თავიდან დაიწყე.
5. ობიექტი და primitive: ობიექტი ToPrimitive-ით გარდაქმენი და თავიდან დაიწყე.

```js runnable
console.log(null == 0); // false
console.log("" == 0); // true
console.log([] == false); // true
console.log("1" == true); // true
console.log("true" == true); // false
```

გაჰყევი ბოლო ხაზს: `true` ხდება `1`, შემდეგ `"true"` ხდება `NaN`, `NaN` კი არაფრის ტოლი არ არის.

## BigInt და Symbol უარს ამბობენ {#refuse}

ყველაფერი ჩუმად არ გარდაიქმნება. არითმეტიკაში `bigint`-ისა და `number`-ის შერევა `TypeError`-ს იწვევს, რადგან სიზუსტე შეიძლება დაიკარგოს. შეცდომას იწვევს symbol-ის რიცხვად გარდაქმნა და ტექსტთან `+`-ით შეერთებაც.

```js runnable
try {
  console.log(1n + 1);
} catch (error) {
  console.log(error.name); // TypeError
}

console.log(1n + BigInt(1) === 2n); // true
console.log(2n > 1); // true
```
:::

## რად იქცევა მნიშვნელობა {#table}

| მნიშვნელობა | `Number(value)` | `String(value)` | `Boolean(value)` |
| ----------- | --------------- | --------------- | ---------------- |
| `""`        | `0`             | `""`            | `false`          |
| `" "`       | `0`             | `" "`           | `true`           |
| `"12"`      | `12`            | `"12"`          | `true`           |
| `"12px"`    | `NaN`           | `"12px"`        | `true`           |
| `true`      | `1`             | `"true"`        | `true`           |
| `null`      | `0`             | `"null"`        | `false`          |
| `undefined` | `NaN`           | `"undefined"`   | `false`          |
| `[]`        | `0`             | `""`            | `true`           |
| `{}`        | `NaN`           | `"[object Object]"` | `true`       |

ყველაზე მეტ პრობლემას ორი რამ ქმნის. `null` ხდება `0`, `undefined` კი `NaN`. მხოლოდ ჰარებისგან შემდგარი ტექსტი `0` ხდება, თუმცა თავად truthy-ა.

## სად ხდება coercion {#where}

```js runnable
console.log(1 + 2 + "3"); // 33
console.log("1" + 2 + 3); // 123
console.log("10" < "9"); // true
console.log("10" < 9); // false
console.log(+"7" + 1); // 8
```

- `+` მარცხნიდან მარჯვნივ სრულდება. პირველ ხაზზე `1 + 2` მანამდე გამოითვლება, სანამ ტექსტი გამოჩნდება.
- `<` და `>` ორ სტრიქონს სიმბოლო-სიმბოლო ადარებს, ყველა სხვა შემთხვევაში კი რიცხვებად გარდაქმნის.
- მნიშვნელობის წინ დაწერილი ერთი `+` მას რიცხვად აქცევს. `Number(value)` იმავეს აკეთებს და უფრო შესამჩნევია.

პირობა მნიშვნელობას boolean-ად გარდაქმნის. ოპერატორები `&&`, `||` და `!` falsy მნიშვნელობების იმავე სიას იყენებს.

## რომელი შედარება გამოვიყენოთ {#which}

| შედარება          | რისთვის                                         |
| ----------------- | ----------------------------------------------- |
| `a === b`         | თითქმის ყველაფრისთვის                           |
| `a == null`       | კითხვისთვის, არის თუ არა `a` `null` ან `undefined` |
| `Number.isNaN(a)` | კითხვისთვის, ჩაიშალა თუ არა გამოთვლა            |
| `Object.is(a, b)` | იშვიათი შემთხვევებისთვის, როცა `NaN` ან `-0` მნიშვნელოვანია |

```js runnable
console.log(NaN === NaN); // false
console.log(Object.is(NaN, NaN)); // true
console.log(0 === -0); // true
console.log(Object.is(0, -0)); // false
```

## ტიპის შემოწმება {#checking}

`typeof` საიმედოა ფუნქციებისთვის და ყველა primitive-ისთვის, გარდა `null`-ისა. დანარჩენზე ის `"object"`-ს პასუხობს:

```js runnable
console.log(typeof null); // object
console.log(typeof [1, 2]); // object
console.log(Array.isArray([1, 2])); // true
console.log(typeof NaN); // number
console.log(typeof missingVariable); // undefined
```

`null`-ისთვის გამოიყენე `value === null`, მასივისთვის კი `Array.isArray(value)`. ბოლო ხაზი აჩვენებს, რომ `typeof` იმ სახელისთვისაც უსაფრთხოა, რომელიც არასდროს გამოცხადებულა.

## რეალური გამოყენება {#uses}

ვებმისამართის პარამეტრები ყოველთვის ტექსტია. გარდაქმენი ისინი ერთ ადგილას და ყველა არასწორი მონაცემისთვის წინასწარ გადაწყვიტე, რა მოხდება:

```js title="query.js" runnable
function readPage(query) {
  const text = new URLSearchParams(query).get("page");
  const page = Number(text);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}

console.log(readPage("page=3") + 1); // 4
console.log(readPage("page=abc")); // 1
console.log(readPage("")); // 1
```

თუ პარამეტრი არ არსებობს, `get` აბრუნებს `null`-ს, `Number(null)` კი `0`-ია, რომელსაც შემოწმება `page >= 1` უარყოფს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ფორმის მნიშვნელობის რიცხვთან შეკრება]
`input.value + 1` აერთებს, რადგან `value` ყოველთვის სტრიქონია. ჯერ გარდაქმენი: `Number(input.value) + 1`.
:::

:::mistake[რიცხვის შემოწმება if (count)-ით]
პირობა `0`-ზე არ სრულდება, თუმცა `0` შეიძლება სრულიად სწორი რაოდენობა იყოს. დაწერე ის, რასაც გულისხმობ: `count !== undefined` ან `count > 0`.
:::

:::mistake[true-სთან შედარება]
`if (value == true)` truthy მნიშვნელობების უმეტესობაზე არ სრულდება, რადგან `true` ჯერ `1` ხდება. დაწერე `if (value)`, ან `value === true`, თუ მხოლოდ boolean გაინტერესებს.
:::

:::mistake[Wrapper ობიექტების შექმნა]
`new Boolean(false)` ობიექტია და ამიტომ truthy-ა. `Boolean(value)`, `Number(value)` და `String(value)` `new`-ს გარეშე გამოიძახე.
:::

## პრაქტიკა {#practice}

::exercise{slug="coercion-type-name"}

::exercise{slug="coercion-predict-mixed"}

::exercise{slug="coercion-fix-zero"}

::exercise{slug="coercion-complete-checks"}

::exercise{slug="coercion-loose-equality"}

::exercise{slug="coercion-parse-quantity"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
