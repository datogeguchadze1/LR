---
title: Generic-ები
summary: ზოგი ფუნქცია ყველა ტიპთან მუშაობს, მაგალითად სიის პირველი ელემენტის აღება. Generic-ები ამის საშუალებას იძლევა ისე, რომ არ დაგვავიწყდეს, რა შევიდა. ამ გაკვეთილში ნახავ, როგორ დაწერო ფუნქციები და ტიპები ადგილის დამჭერებით, როგორ დაუწესო მათ პირობები და როდის არ გჭირდება ისინი.
objectives:
  - იმის ახსნა, რა შეუძლია ტიპის პარამეტრს, რაც any-ს არ შეუძლია
  - Generic ფუნქციების დაწერა და ტიპის გამოცნობის TypeScript-ისთვის მინდობა
  - ტიპის პარამეტრის შეზღუდვა extends-ითა და keyof-ით
  - ზედმეტი ტიპის პარამეტრის ამოცნობა
---

## ერთი ფუნქცია ყველა ტიპისთვის {#why}

`first([1, 2])` რიცხვს უნდა აბრუნებდეს, `first(["a", "b"])` კი ტექსტს. ორ ფუნქციას დაწერ? თუ ერთს `any`-ით, რომელმაც მერე აღარ იცის, რა გამოდის? გინდა მესამე გზა: **ერთი** ფუნქცია, რომელიც შესავალსა და გამოსავალს აკავშირებს. "რასაც სია შეიცავს, იმისგან ერთს ვაბრუნებ." სწორედ ამას ამბობს generic-ები. მათ დიდი ხანია იყენებ და ვერ ამჩნევ: `map`, `filter`, `Promise` და `Map` generic-ია და ამიტომ იცის რედაქტორმა, რა არის შენს სიაში `filter`-ის შემდეგ.

:::beginner
წარმოიდგინე გადასატანი ყუთი ცარიელი იარლიყით. მწარმოებელმა არ იცის, რას ჩადებ. მაგრამ **შენ** აწერ იარლიყზე: "წიგნები". ამიერიდან ყველამ იცის, რომ ამ ყუთიდან ისევ წიგნები ამოვა.

Generic ფუნქციას ასეთი ცარიელი იარლიყი აქვს. მას ჩვეულებრივ `T` ჰქვია და კუთხოვან ფრჩხილებში წერია:

```ts
function first<T>(items: T[]): T | undefined {
  return items[0];
}
```

ასე წაიკითხე: "არსებობს რაღაც ტიპი, ვუწოდებ `T`-ს. ვიღებ `T`-ების სიას და ვაბრუნებ ერთ `T`-ს, ან არაფერს."

| გამოძახება            | T ხდება   | შედეგი                  |
| --------------------- | --------- | ----------------------- |
| `first([1, 2])`       | `number`  | `number \| undefined`   |
| `first(["a", "b"])`   | `string`  | `string \| undefined`   |

იარლიყის შევსება თავად არ გიწევს. TypeScript უყურებს, რას გადასცემ, და თავად ავსებს. ანუ `T` პარამეტრს ჰგავს, ოღონდ არა **მნიშვნელობისთვის**, არამედ **ტიპისთვის**.
:::

:::deep

## ვარიანტულობა {#variance}

`Dog[]` შეიძლება `Animal[]`-ად გამოიყენო, რაც მოსახერხებელია, მაგრამ ბოლომდე უსაფრთხო არ არის: მეორე სახელით ვიღაცას კატის დამატება შეეძლო. ფუნქციებთან მიმართულება პირიქითაა. ვისაც ძაღლებისთვის სჭირდება ფუნქცია, შეუძლია აიღოს ისეთი, რომელიც **ყველა** ცხოველს უმკლავდება, მაგრამ არა პირიქით. `strictFunctionTypes` ამას ფუნქციის ტიპებზე ამოწმებს, თავსებადობის გამო კი მოკლე ჩანაწერის მეთოდებზე არა.

## რა იცი შეზღუდვის შესახებ {#constraint-result}

Generic ფუნქციის შიგნით მხოლოდ შეზღუდვა იცი. `function make<T extends { id: number }>(): T { return { id: 1 }; }` შეცდომაა, რადგან გამომძახებელს მეტთვისებიანი `T`-ს არჩევა შეეძლო. შეტყობინება "could be instantiated with a different subtype" ზუსტად ამას ნიშნავს. ჩვეული გამოსავალი: `T` პარამეტრად მიიღე ან ტიპის პარამეტრის გარეშე გაართვი თავი.

## const ტიპის პარამეტრები {#const}

`function tuple<const T>(value: T): T` ტიპს ისე ვიწროდ ხვდება, როგორც `as const`. `["a", "b"]`-დან მაშინ `string[]`-ის ნაცვლად `readonly ["a", "b"]` გამოდის. ბიბლიოთეკები ამას მარშრუტებისა და კონფიგურაციებისთვის იყენებენ, სადაც ზუსტი ტექსტები მნიშვნელოვანია.

## შესრულებისას კვალი არ რჩება {#erasure}

C#-ისგან განსხვავებით, ტიპის პარამეტრები შესრულებისას არ არსებობს. `new T()` და `typeof value === T` შეუძლებელია. თუ ტიპი პროგრამის მუშაობისას გჭირდება, გადაეცი რაღაც რეალური, მაგალითად კლასი ან შემმოწმებელი ფუნქცია.
:::

## რატომ არ კმარა any {#any}

```ts title="any-or-generic.ts" runnable
function firstAny(items: any[]): any {
  return items[0];
}

function first<T>(items: T[]): T | undefined {
  return items[0];
}

const loose = firstAny(["tea", "coffee"]);
console.log(loose.lenght); // undefined

const exact = first(["tea", "coffee"]);
console.log(exact?.length); // 3
```

`lenght` ბეჭდვის შეცდომაა. `any`-თ მას ვერავინ ამჩნევს, რადგან ცოდნა "ეს ტექსტია" გზაში დაიკარგა. `first` მას გადასცემს.

## რამდენიმე ტიპის პარამეტრი {#several}

```ts title="pairs.ts" runnable
function mapValues<T, R>(items: T[], change: (item: T) => R): R[] {
  const result: R[] = [];
  for (const item of items) result.push(change(item));
  return result;
}

const lengths = mapValues(["tea", "coffee"], (word) => word.length);
console.log(lengths.join(" ")); // 3 6
```

`T` სიიდან მოდის, `R` კი იქიდან, რასაც შენი ფუნქცია აბრუნებს. ამიტომ TypeScript-მა იცის, რომ `word` ტექსტია, `lengths` კი `number[]`, თუმცა გამოძახებაში არცერთი ანოტაცია არ წერია.

სახელები `T` და `R` ჩვევას მიჰყვება: `T` ტიპი (type), `K` გასაღები (key), `V` მნიშვნელობა (value), `R` შედეგი (result). ორზე მეტის შემთხვევაში მთლიანი სიტყვები, როგორიცაა `TItem`, უფრო იოლად იკითხება.

## პირობების დაწესება {#constraints}

Generic ფუნქციის შიგნით მხოლოდ ის შეგიძლია, რაც **ყველა** ტიპთან მუშაობს. `item.length` აკრძალულია, რადგან ყველაფერს სიგრძე არ აქვს. `extends`-ით მას მოითხოვ:

```ts title="longest.ts" runnable
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b;
}

console.log(longest("tea", "coffee")); // coffee
console.log(longest([1, 2, 3], [4]).join("")); // 123
longest(10, 20); // error
```

`T extends { length: number }` ნიშნავს: "ნებისმიერი ტიპი, თუ მას `length` აქვს". ტექსტები და მასივები ერგება, რიცხვები არა. შედეგი კი უბრალოდ "რაღაც, რასაც სიგრძე აქვს" არ არის, არამედ ისევ ის ზუსტი ტიპი, რომელიც გადაეცი.

## keyof: მხოლოდ არსებული სახელები {#keyof}

`keyof User` ყველა თვისების სახელის union-ია, მაგალითად `"name" | "age"`. მეორე ტიპის პარამეტრთან ერთად ეს იძლევა ფუნქციას, რომელიც მხოლოდ ნამდვილ სახელებს იღებს და პასუხის ტიპიც იცის:

```ts title="keyof.ts" runnable
function get<T, K extends keyof T>(item: T, key: K): T[K] {
  return item[key];
}

const user = { name: "Nino", age: 30 };

console.log(get(user, "name").toUpperCase()); // NINO
console.log(get(user, "age") + 1); // 31
get(user, "emial"); // error
```

`T[K]` იკითხება როგორც "`K` თვისების ტიპი `T`-ში". ამიტომ პირველი შედეგი ტექსტია, მეორე კი რიცხვი.

## Generic ტიპები {#types}

ადგილის დამჭერები interface-ებს, ტიპებსა და კლასებსაც შეიძლება ჰქონდეს:

```ts title="result.ts" runnable
type Result<T> = { ok: true; value: T } | { ok: false; error: string };

function parseNumber(text: string): Result<number> {
  const value = Number(text);
  return Number.isNaN(value) ? { ok: false, error: `not a number: ${text}` } : { ok: true, value };
}

for (const text of ["12", "abc"]) {
  const result = parseNumber(text);
  console.log(result.ok ? result.value * 2 : result.error);
}
// 24
// not a number: abc
```

აქ ტიპი, `Result<number>`, თავად უნდა დაწერო, რადგან მნიშვნელობა, საიდანაც TypeScript მიხვდებოდა, არ არსებობს. `Result<T>` generic-ებს წინა გაკვეთილის discriminated union-თან აერთიანებს. ერთი აღწერა ჰყოფნის პროგრამის ყველა ფუნქციას, რომელიც შეიძლება ჩავარდეს.

## როდის არ გამოიყენო generic-ები {#when-not}

მარტივი ტესტი: **გვხვდება თუ არა ტიპის პარამეტრი მინიმუმ ორჯერ?** მხოლოდ მაშინ აკავშირებს ის რამეს.

```ts
function print<T>(value: T): void {} // ზედმეტია: T არაფერს აკავშირებს
function print(value: unknown): void {} // იმავეს უფრო მარტივად ამბობს
```

საეჭვოა ტიპის პარამეტრიც, რომელიც მხოლოდ შედეგში წერია: `function load<T>(url: string): T`. გამომძახებელს აქ ნებისმიერი რამის მტკიცება შეუძლია და ამას არავინ ამოწმებს. ეს შენიღბული `as`-ია.

## ხშირი შეცდომები {#mistakes}

:::mistake[ტიპის მითითება ყოველ გამოძახებაში]
`first<string>(["a"])` ზედმეტია. მიუთითე მხოლოდ მაშინ, როცა TypeScript-ს ვერაფრიდან მიხვდება, მაგალითად `new Map<string, number>()`-ში.
:::

:::mistake[any შეზღუდვად]
`T extends any` არაფერს ზღუდავს. მოითხოვე ზუსტად ის, რაც ფუნქციას სჭირდება.
:::

:::mistake[პარამეტრი, რომელიც მხოლოდ ერთხელ გვხვდება]
ის ფუნქციის კითხვას ართულებს და არაფერს აკავშირებს. `unknown` ან კონკრეტული ტიპი კმარა.
:::

:::mistake[ძალიან ბევრი პარამეტრი]
ოთხი ადგილის დამჭერით შეცდომის შეტყობინებებს თითქმის ვერავინ იგებს. ხშირად ფუნქცია ძალიან ბევრს აკეთებს.
:::

## პრაქტიკა {#practice}

::exercise{slug="ts-group-by"}

::exercise{slug="ts-predict-generic"}

::exercise{slug="ts-fix-pluck"}

::exercise{slug="ts-complete-generic"}

::exercise{slug="ts-need-generic"}

::exercise{slug="ts-typed-cache"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
