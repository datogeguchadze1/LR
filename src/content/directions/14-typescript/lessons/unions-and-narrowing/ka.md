---
title: Union-ები და narrowing
summary: მნიშვნელობა ხშირად ან ერთია, ან მეორე, მაგალითად შედეგი ან შეცდომა. Union ტიპები ამას ღიად ამბობს, TypeScript კი შენს შემოწმებებს მიჰყვება და ადგენს, რომელი შემთხვევაა. ამ გაკვეთილში ნახავ, როგორ აღწერო ვარიანტები, როგორ გაარჩიო ისინი უსაფრთხოდ და როგორ გახადო შეუძლებელი მდგომარეობები მართლა შეუძლებელი.
objectives:
  - ვარიანტების აღწერა union-ებითა და ლიტერალური ტიპებით
  - ტიპის დავიწროება typeof-ით, in-ით, ტოლობითა და truthy შემოწმებით
  - მდგომარეობების მოდელირება discriminated union-ებით
  - კომპილატორისთვის იმის მინდობა, რომ არცერთი შემთხვევა დაგავიწყდეს
---

## ეს ან ის {#why}

მოთხოვნა იტვირთება, წარმატებულია ან ჩავარდა. ტექსტის ველში ტექსტია ან არაფერი. გადახდა ბარათითაა ან ნაღდით, და ბარათის ნომერი მხოლოდ ბარათის შემთხვევაში არსებობს. ბევრი პროგრამა ამას არასავალდებულო თვისებების გროვით აღწერს და იმედოვნებს, რომ არავინ შეურევს მათ არასწორად. **Union ტიპი** ზუსტად ამბობს, რომელი შემთხვევები არსებობს. ამის შემდეგ TypeScript მოითხოვს მათ გარჩევას და ამჩნევს, თუ რომელიმე დაგავიწყდა.

:::beginner
ნიშანი `|` იკითხება როგორც "ან".

```ts
let id: string | number;
id = "A7"; // კარგია
id = 12; // კარგია
```

წარმოიდგინე ამანათი წარწერით "ფეხსაცმელი **ან** ლარნაკი". შეგიძლია ააგდო? არა, რადგან შეიძლება ლარნაკი იყოს. შეგიძლია მხოლოდ ის, რაც **ორივესთვის** უსაფრთხოა. ჯერ შიგნით იხედები და მერე უკვე მეტი იცი.

TypeScript ასევე იქცევა. `string | number`-ით მხოლოდ ის შეგიძლია, რაც ორივეს შეუძლია. შიგნით ჩვეულებრივი `if`-ით იხედები:

```ts
function show(id: string | number) {
  if (typeof id === "string") {
    return id.toUpperCase(); // აქ უეჭველად ტექსტია
  }
  return id.toFixed(0); // მხოლოდ რიცხვი დარჩა
}
```

ამას **narrowing** (დავიწროება) ჰქვია: ტიპი ყოველი შემოწმებით ვიწროვდება. საოცარი ისაა, რომ განსაკუთრებულ სინტაქსს არ წერ. TypeScript შენს `if`-ს კითხულობს და დასკვნებს აკეთებს.

Union-ები ფიქსირებულ მნიშვნელობებზეც მუშაობს. `"small" | "medium" | "large"` ზუსტად ამ სამ ტექსტს უშვებს და რედაქტორი მათ გთავაზობს.
:::

:::deep

## Union სიმრავლეა {#sets}

სასარგებლოა ტიპებზე როგორც მნიშვნელობების სიმრავლეებზე ფიქრი. `string` ყველა ტექსტის სიმრავლეა, `"small"` კი ერთელემენტიანი სიმრავლე. `A | B` ორივე სიმრავლის გაერთიანებაა, narrowing კი ელემენტებს აკლებს. `never` ცარიელი სიმრავლეა: თუ არცერთი შემთხვევა აღარ დარჩა, ცვლადს ეს ტიპი აქვს. ამიტომ `never`-ს ვერაფერს მიანიჭებ და სრული შემოწმების ხერხიც ამაზეა აგებული.

## სად მთავრდება narrowing {#limits}

TypeScript შემოწმებას ივიწყებს, როგორც კი მნიშვნელობა შეიძლებოდა შეცვლილიყო. Callback-ში, რომელიც მოგვიანებით სრულდება, `let` ცვლადს, რომელსაც სადმე ხელახლა ენიჭება მნიშვნელობა, ისევ სრული ტიპი აქვს. `const`-თან ის ვიწრო რჩება. რაც შეეხება თვისებებს: `if (user.name)`-ის შემდეგ ფუნქციის გამოძახება დავიწროებას **არ** აუქმებს, თუმცა ფუნქციას ობიექტის შეცვლა შეეძლო. აქ TypeScript ოპტიმისტია. ყველაზე უსაფრთხოა მნიშვნელობის წინასწარ ამოღება: `const { name } = user`.

## საკუთარი შემოწმებები {#predicates}

ფუნქცია შედეგის ტიპით `value is User` **type predicate**-ია. `if (isUser(x))`-ის შემდეგ `x` `User`-ად ითვლება. TypeScript არ ამოწმებს, სწორია თუ არა შენი ტესტი. თუ მცდარია, ტიპიც მცდარია. 5.5 ვერსიიდან მარტივ პრედიკატებს TypeScript თავად ხვდება, მაგალითად `list.filter((x) => x !== undefined)`-ში.
:::

## ლიტერალური ტიპები {#literals}

```ts title="size.ts" runnable
type Size = "small" | "medium" | "large";

const prices: Record<Size, number> = { small: 5, medium: 7, large: 9 };

function price(size: Size): number {
  return prices[size];
}

console.log(price("medium")); // 7
console.log(price("huge")); // error
```

ბოლო ხაზი `undefined`-ს ბეჭდავს და TypeScript-მა ამაზე გაგვაფრთხილა. `Record<Size, number>`-ც საყურადღებოა: თუ `Size`-ს `"extra"`-ს დაუმატებ, TypeScript მისთვისაც ფასს მოგთხოვს.

ცვლადებთან პატარა ხაფანგია. `let size = "small"`-ის ტიპი `string`-ია, რადგან ის შეიძლება შეიცვალოს. `const size = "small"`-ით კი ტიპი ზუსტად `"small"`-ია.

## დავიწროების ოთხი გზა {#narrowing}

| შემოწმება                  | რისთვისაა კარგი                            |
| -------------------------- | ------------------------------------------ |
| `typeof x === "string"`    | მარტივი მნიშვნელობები: ტექსტი, რიცხვი, boolean |
| `x === null`, `x === "ok"` | ფიქსირებული მნიშვნელობები                  |
| `"email" in x`             | ობიექტები განსხვავებული თვისებებით         |
| `x instanceof Date`        | კლასები                                    |

```ts title="narrowing.ts" runnable
function describe(value: string | number | Date | null): string {
  if (value === null) return "nothing";
  if (typeof value === "string") return `text with ${value.length} characters`;
  if (value instanceof Date) return `year ${value.getFullYear()}`;
  return `number ${value.toFixed(1)}`;
}

console.log(describe(null)); // nothing
console.log(describe("tea")); // text with 3 characters
console.log(describe(new Date(2026, 0, 1))); // year 2026
console.log(describe(2.5)); // number 2.5
```

ბოლო ხაზში მხოლოდ `number` დარჩა, მისი შემოწმება აღარ დაგჭირდა. ამიტომ ადრეული return კოდს არა მხოლოდ ამოკლებს, უფრო უსაფრთხოსაც ხდის.

## ფრთხილად truthy შემოწმებასთან {#truthiness}

`if (value)` აშორებს `null`-სა და `undefined`-ს, მაგრამ ასევე `0`-ს, `""`-სა და `false`-ს:

```ts title="zero.ts" runnable
function stock(count: number | undefined): string {
  if (!count) return "unknown";
  return `${count} pieces`;
}

console.log(stock(undefined)); // unknown
console.log(stock(0)); // unknown
```

TypeScript კმაყოფილია და მაინც მეორე პასუხი მცდარია: 0 ცალი უცნობი არ არის. დაწერე ის, რასაც გულისხმობ: `count === undefined`.

## Discriminated union-ები {#discriminated}

ეს მთელი გაკვეთილის ყველაზე სასარგებლო ნიმუშია. ყოველი შემთხვევა ცალკე ობიექტია და ყველას აქვს **ერთი საერთო თვისება განსხვავებული ფიქსირებული მნიშვნელობით**:

```ts title="request.ts" runnable
type Request =
  | { status: "loading" }
  | { status: "done"; items: string[] }
  | { status: "failed"; message: string };

function view(request: Request): string {
  switch (request.status) {
    case "loading":
      return "Please wait";
    case "done":
      return `${request.items.length} items`;
    case "failed":
      return `Error: ${request.message}`;
  }
}

console.log(view({ status: "loading" })); // Please wait
console.log(view({ status: "done", items: ["a", "b"] })); // 2 items
console.log(view({ status: "failed", message: "offline" })); // Error: offline
```

`items` მხოლოდ `case "done"`-ის შიგნით არსებობს. შეადარე ჩვეულ გზას:

```ts
type Loose = { loading: boolean; items?: string[]; message?: string };
```

აქ რაღაც შეიძლება იტვირთებოდეს **და** ჩავარდნილიც იყოს, ან დასრულებული იყოს `items`-ის გარეშე. Union-ით ასეთ მდგომარეობას ვერც კი დაწერ.

## არცერთი შემთხვევის დავიწყება {#exhaustive}

რა მოხდება, თუ ნახევარ წელიწადში ვიღაც მეოთხე სტატუსს დაამატებს? თუ დაბრუნებული ტიპი წერია, TypeScript უკვე გატყობინებს, რომ `view` ყოველთვის არ აბრუნებს რამეს. `never`-ით კიდევ უფრო ნათელია:

```ts title="exhaustive.ts" runnable
type Shape = { kind: "circle"; radius: number } | { kind: "square"; side: number };

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      return Math.PI * shape.radius ** 2;
    case "square":
      return shape.side ** 2;
    default: {
      const forgotten: never = shape;
      throw new Error(`Unknown shape: ${JSON.stringify(forgotten)}`);
    }
  }
}

console.log(area({ kind: "square", side: 3 })); // 9
```

სანამ ყველა შემთხვევა დამუშავებულია, `default`-ში არაფერი რჩება და ტიპი `never`-ია. თუ `"triangle"`-ს დაამატებ, ეს ხაზი შეცდომად იქცევა. კომპილატორი გაძლევს ყველა იმ ადგილის სიას, რომელმაც ახალი შემთხვევის შესახებ ჯერ კიდევ უნდა გაიგოს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ერთი ობიექტი ბევრი არასავალდებულო თვისებით]
თუ რამდენიმე თვისება მხოლოდ გარკვეულ შემთხვევებში არსებობს ერთად, discriminated union უფრო ნათელია.
:::

:::mistake[if (value) რიცხვებსა და ტექსტებზე]
0 და ცარიელი ტექსტი ხშირად სწორი მნიშვნელობებია. შეადარე `undefined`-ს ან `null`-ს.
:::

:::mistake[typeof null]
`typeof null` არის `"object"`. ჯერ `null` შეამოწმე, თორემ გაგეპარება.
:::

:::mistake[default, რომელიც ყველაფერს ყლაპავს]
`default: return ""` ყოველ დავიწყებულ შემთხვევას მალავს. გამოიყენე `never` შემოწმება.
:::

## პრაქტიკა {#practice}

::exercise{slug="ts-payment-text"}

::exercise{slug="ts-predict-narrowing"}

::exercise{slug="ts-fix-zero-discount"}

::exercise{slug="ts-complete-discriminated"}

::exercise{slug="ts-which-narrowing"}

::exercise{slug="ts-request-state"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
