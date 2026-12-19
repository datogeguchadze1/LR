---
title: ტიპები და interface-ები
summary: ობიექტები ყოველი პროგრამის გულია, ტიპები კი მათ ზუსტ ფორმას აძლევს. ამ გაკვეთილში ნახავ, როგორ აღწერო ობიექტები და ფუნქციები type-ითა და interface-ით, როგორ ააწყო დიდი ფორმები პატარებისგან და რატომ პოულობს TypeScript ბეჭდვის შეცდომებს ზოგან, ზოგან კი არა.
objectives:
  - ობიექტების აღწერა type-ითა და interface-ით და მათ შორის არჩევანი
  - არასავალდებულო და readonly თვისებების გააზრებული გამოყენება
  - ფორმების გაერთიანება extends-ითა და &-ით
  - ფუნქციებისა და ლექსიკონების ტიპებით აღწერა
---

## ერთი აღწერა მთელი პროგრამისთვის {#why}

`user` გვხვდება ფორმაში, სიაში, ბაზის მოთხოვნასა და ელფოსტაში. თუ ყოველი ადგილი მას თავისი სიტყვებით აღწერს, ადრე თუ გვიან ერთმანეთს დაუპირისპირდებიან. სახელიანი ტიპი ის **ერთი** აღწერაა, რომელსაც ყველა იყენებს. თუ იქ თვისებას სახელს შეუცვლი, TypeScript ყველა ადგილს გაჩვენებს, რომელიც ძველ სახელს ისევ იყენებს. სახელის შეცვლა რისკიდან სიად იქცევა, რომელსაც ჩამოუყვები.

:::beginner
სახელიანი ტიპი ჰგავს ანკეტას მზა ველებით. "Book" ნიშნავს: არსებობს სათაური, ავტორი და გვერდების რაოდენობა. ვინც ანკეტას ავსებს, ველს ვერ დაივიწყებს და ახალს ვერ მოიგონებს.

```ts
interface Book {
  title: string;
  author: string;
  pages: number;
}

const book: Book = { title: "Dune", author: "Frank Herbert", pages: 612 };
```

ამიერიდან `Book` სიტყვაა, რომელიც TypeScript-ს ესმის. შეგიძლია ყველგან გამოიყენო, სადაც სხვა შემთხვევაში `{ title: string; author: string; pages: number }`-ს დაწერდი: პარამეტრებში, დაბრუნებულ მნიშვნელობებში და სიებში (`Book[]`).

ასეთი ანკეტის დაწერის ორი გზა არსებობს:

| ჩანაწერი                      | როგორ იკითხება                       |
| ----------------------------- | ------------------------------------ |
| `interface Book { ... }`      | "Book ასე გამოიყურება"               |
| `type Book = { ... }`         | "Book ამ ტიპის სხვა სახელია"         |

ობიექტებისთვის ორივე ერთსა და იმავეს აკეთებს. განსხვავებები ქვემოთაა და ისინი უფრო მცირეა, ვიდრე ბევრი კამათიდან ჩანს.
:::

:::deep

## Interface-ის მოგვიანებით შევსება შეიძლება {#merging}

ერთსა და იმავე scope-ში ერთნაირი სახელის ორი interface ერთად **ერთიანდება**. `type`-თან ეს შეცდომაა. ბიბლიოთეკები ამას იყენებენ, რომ მათ ტიპებს საკუთარი დაუმატო, მაგალითად, შენი ველები ავტორიზაციის ბიბლიოთეკის სესიაში. საკუთარ კოდში ეს უფრო ხაფანგია: ვინც შემთხვევით უკვე არსებულ გლობალურ სახელს გამოიყენებს, როგორიცაა `Event` ან `Request`, შეცდომის ნაცვლად ჩაშენებულ ტიპს ავსებს. ფაილში, რომელშიც `import` ან `export` არის, ეს არ ხდება, რადგან ის ცალკე მოდულია.

## extends ამოწმებს, & არა {#conflict}

თუ interface `extends`-ით თვისებას შეუთავსებლად ცვლის, TypeScript ამას მაშინვე გატყობინებს. `&`-ით გაერთიანება არაფერს ამბობს. `{ id: string } & { id: number }` ნებადართულია, მაგრამ `id`-ს ტიპი მაშინ `never`-ია და ასეთ ობიექტს ვერასდროს ვერავინ შექმნის. შეცდომა მხოლოდ მოგვიანებით, გამოყენების ადგილას ჩნდება. ამიტომ ობიექტის გასაფართოებლად `extends` უფრო უსაფრთხო არჩევანია. კომპილატორისთვისაც უფრო სწრაფია, რადგან შედეგის დამახსოვრება შეუძლია.

## Readonly სიღრმეში არ მოქმედებს {#readonly-deep}

`readonly` მხოლოდ თავად თვისებას იცავს. `readonly tags: string[]`-ით ახალ სიას ვერ მიანიჭებ, მაგრამ `tags.push("x")` ისევ შეიძლება. ამისთვის არსებობს `readonly string[]`, სია შემცვლელი მეთოდების გარეშე. შესრულებისას არცერთი არ არსებობს. ნამდვილ დაცვას `Object.freeze` იძლევა.
:::

## არასავალდებულო და მხოლოდ წასაკითხი {#modifiers}

```ts title="account.ts" runnable
interface Account {
  readonly id: number;
  name: string;
  phone?: string;
}

function contact(account: Account): string {
  return account.phone ?? `no phone for ${account.name}`;
}

const account: Account = { id: 1, name: "Nino" };
account.name = "Nini";
account.id = 2; // error

console.log(contact(account)); // no phone for Nini
```

`?` ნიშნავს: თვისება შეიძლება არ იყოს. `readonly` ნიშნავს: შექმნის შემდეგ მას ხელახლა ვერავინ მიანიჭებს მნიშვნელობას. როგორც ხედავ, პროგრამა მაინც სრულდება, რადგან TypeScript მხოლოდ გაფრთხილებს. `id` მართლა შეიცვალა.

## დიდი ფორმების აწყობა {#combining}

თვისებებს ნუ გადააკოპირებ. Interface-ს შეუძლია სხვა **გააფართოოს**, ტიპების შეერთება კი `&`-ით შეიძლება:

```ts title="extend.ts" runnable
interface Product {
  name: string;
  price: number;
}

interface Book extends Product {
  pages: number;
}

type Discounted = Product & { oldPrice: number };

const book: Book = { name: "Dune", price: 20, pages: 612 };
const lamp: Discounted = { name: "Lamp", price: 30, oldPrice: 45 };

function label(product: Product): string {
  return `${product.name}: ${product.price}`;
}

console.log(label(book)); // Dune: 20
console.log(label(lamp)); // Lamp: 30
```

`label`-ს `Product` სურს და `Book`-ს იღებს. ეს სწორია, რადგან წიგნს ყველაფერი აქვს, რაც პროდუქტს სჭირდება. **მეტის** ქონა არაფერს აფუჭებს.

## ბეჭდვის შეცდომები ობიექტის ლიტერალში {#excess}

მაშინ აქ რატომ გვეწინააღმდეგება TypeScript?

```ts title="excess.ts" runnable
interface Options {
  color: string;
  width?: number;
}

function draw(options: Options): string {
  return `${options.color}, ${options.width ?? 100}`;
}

console.log(draw({ color: "red", widht: 50 })); // error

const saved = { color: "blue", widht: 50 };
console.log(draw(saved)); // blue, 100
```

როცა ობიექტს **პირდაპირ** გამოყენების ადგილას წერ, თვისება, რომელსაც არავინ იცნობს, თითქმის უეჭველად ბეჭდვის შეცდომაა. ამიტომ TypeScript აქ განსაკუთრებით მკაცრად ამოწმებს. ამას excess property check ჰქვია. `saved`-ს შეიძლება სხვა დანიშნულებაც ჰქონდეს, ამიტომ ზედმეტი თვისება ნებადართულია და შეცდომა შეუმჩნეველი რჩება. მკაცრ შემოწმებას იქაც მიიღებ, თუ ტიპს მიუწერ: `const saved: Options = ...`.

## ფუნქციებსაც აქვს ტიპი {#functions}

```ts title="functions.ts" runnable
type Compare = (a: number, b: number) => number;

const ascending: Compare = (a, b) => a - b;

interface Button {
  label: string;
  onClick: (times: number) => void;
}

const button: Button = {
  label: "Save",
  onClick: (times) => console.log(`clicked ${times} times`),
};

console.log([3, 1, 2].sort(ascending).join(" ")); // 1 2 3
button.onClick(2); // clicked 2 times
```

ტიპში ისარი პარამეტრებს **შედეგისგან** გამოყოფს. `ascending`-ის შიგნით ანოტაციები არ გჭირდება, რადგან `Compare` უკვე ამბობს, რა არის `a` და `b`.

## ობიექტები ლექსიკონად {#records}

ზოგჯერ თვისებების სახელები არ იცი, მხოლოდ მათი სახე: თითოეულ ქვეყანაზე რიცხვი, თითოეულ სიტყვაზე მისი სიხშირე.

```ts title="record.ts" runnable
const population: Record<string, number> = { Georgia: 3.7, Armenia: 3 };
population.Estonia = 1.4;

let sum = 0;
for (const country in population) sum += population[country];

console.log(sum.toFixed(1)); // 8.1
console.log(population.Atlantis); // undefined
```

`Record<string, number>` ნიშნავს: გასაღებად ნებისმიერი ტექსტი, მნიშვნელობად რიცხვი. ბოლო ხაზი ხაფანგს აჩვენებს: TypeScript ამტკიცებს, რომ `population.Atlantis` რიცხვია. ნამდვილი ლექსიკონისთვის `Map` უფრო გულახდილია, რადგან მისი `get` `number | undefined`-ს აბრუნებს.

## type თუ interface? {#choose}

| გინდა                                            | გამოიყენე            |
| ------------------------------------------------ | -------------------- |
| ობიექტის ან კლასის აღწერა                        | ნებისმიერი           |
| ობიექტის გაფართოება                              | `interface extends`  |
| ვარიანტების გაერთიანება: `"small" \| "large"`    | მხოლოდ `type`        |
| ფუნქციის, tuple-ის ან მარტივი მნიშვნელობის სახელი | `type`              |
| სხვებს მოგვიანებით ტიპის შევსების უფლება მისცე   | მხოლოდ `interface`   |

არჩევანზე მნიშვნელოვანია, რომ პროექტი **ერთ** წესს მიჰყვებოდეს. TypeScript-ის სახელმძღვანელო გვირჩევს: `interface`, სანამ ისეთი რამ არ დაგჭირდება, რაც მხოლოდ `type`-ს შეუძლია.

## ხშირი შეცდომები {#mistakes}

:::mistake[ყველაფრის არასავალდებულოდ ქცევა]
თუ ყოველ თვისებას `?` აქვს, TypeScript `{}`-საც კი იღებს. არასავალდებულო გახადე მხოლოდ ის, რაც მართლა შეიძლება არ იყოს.
:::

:::mistake[ინდექსის სიგნატურა კომპილატორის დასამშვიდებლად]
`[key: string]: any` ყოველ თვისებას იღებს, ყოველი ბეჭდვის შეცდომის ჩათვლით. ამის ნაცვლად გამოტოვებული თვისება დაამატე.
:::

:::mistake[სახელის წინ I-ს დაწერა]
`IUser` სხვა ენებიდან მოდის. TypeScript-ში interface-ს უბრალოდ `User` ჰქვია.
:::

:::mistake[readonly-ზე დაყრდნობა შესრულებისას]
ის მხოლოდ შენიშვნაა კომპილატორისთვის. ჩვეულებრივ JavaScript-ს თვისების შეცვლა ნებისმიერ დროს შეუძლია.
:::

## პრაქტიკა {#practice}

::exercise{slug="ts-library-model"}

::exercise{slug="ts-predict-readonly"}

::exercise{slug="ts-fix-open-options"}

::exercise{slug="ts-complete-interface"}

::exercise{slug="ts-type-or-interface"}

::exercise{slug="ts-create-counter"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
