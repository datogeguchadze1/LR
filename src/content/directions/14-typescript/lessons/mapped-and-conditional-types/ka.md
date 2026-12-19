---
title: Mapped და conditional ტიპები
summary: Partial და ReturnType ჯადოქრობა არ არის. ისინი ორი ხელსაწყოთია აწყობილი, რომლებიც შენც შეგიძლია გამოიყენო, ციკლით თვისებებზე და if-ით ტიპებისთვის. ამ გაკვეთილში ნახავ, როგორ მუშაობს ორივე, როგორ ააწყო სახელები, როგორ ამოიღო ტიპი სხვა ტიპიდან და როდის სჯობს გაჩერება.
objectives:
  - ტიპის ყველა თვისების გავლა mapped ტიპით
  - ამ დროს მოდიფიკატორებისა და სახელების შეცვლა
  - ტიპების გარჩევა extends-ით და ნაწილების ამოღება infer-ით
  - იმის შეფასება, ღირს თუ არა რთული ტიპი თავის ფასად
---

## ააწყვე საკუთარი ხელსაწყოები {#why}

გაქვს ფორმა ხუთი ველით. თითოეულს შეიძლება ჰქონდეს შეცდომის შეტყობინება, წესი და ნიშანი "უკვე შეეხნენ". ეს კიდევ სამი ობიექტია **იგივე სახელებით**, მაგრამ სხვა შიგთავსით. არცერთი მზა utility type არ ერგება: `Partial` შიგთავსს ტოვებს, `Record`-ს კი ავიწყდება, რომელ ველს რა ტიპი ჰქონდა. გჭირდება ციკლი: "ფორმის თითოეული თვისებისთვის შექმენი ერთი, `string` ტიპის." TypeScript-ს ეს ციკლი აქვს, `if`-იც. ერთად ისინი ტიპების პატარა პროგრამირების ენაა.

:::beginner
მასივების `map` უკვე იცი: სიას გადის და **თითოეული** ელემენტიდან რაღაც ახალს აკეთებს.

```js
[1, 2, 3].map((n) => n * 2); // [2, 4, 6]
```

**Mapped ტიპი** იმავეს აკეთებს ობიექტის ტიპის **თვისებებთან**:

```ts
type Flags<T> = { [K in keyof T]: boolean };
```

ხმამაღლა წაიკითხე: "`T`-ს გასაღებებიდან თითოეული `K`-სთვის: იმავე სახელის თვისება, რომლის ტიპია `boolean`."

| შედის                             | გამოდის                              |
| --------------------------------- | ------------------------------------ |
| `{ name: string; age: number }`   | `{ name: boolean; age: boolean }`    |

**Conditional ტიპი** კი ერთხაზიანი `if`-ია. მის ფორმას სამადგილიანი ოპერატორიდან იცნობ:

```ts
type Kind<T> = T extends string ? "text" : "something else";
```

"თუ `T` ტექსტია, მაშინ `"text"`, თუ არა, `"something else"`." ანუ `Kind<"tea">` არის ტიპი `"text"`, `Kind<5>` კი `"something else"`.

ასეთ ტიპებს უფრო ხშირად **წაიკითხავ**, ვიდრე დაწერ, რადგან ბიბლიოთეკები სავსეა მათით. ამ გაკვეთილის შემდეგ ისინი აღარ შეგაშინებს.
:::

:::deep

## განაწილება union-ზე {#distribution}

თუ `extends`-ის წინ შიშველი ტიპის პარამეტრი დგას, TypeScript პირობას union-ის **თითოეულ შემთხვევას** ცალკე უყენებს და შედეგებს აერთიანებს. ამიტომ მუშაობს `Exclude<"a" | "b", "a">`, რომელიც უბრალოდ ასეა განსაზღვრული: `T extends U ? never : T`. თუ ეს არ გინდა, ორივე მხარე კვადრატულ ფრჩხილებში ჩასვი: `[T] extends [string]`. `never`-ის ამოცნობაც მხოლოდ ასე შეიძლება, რადგან ცარიელ union-ზე გასანაწილებელი არაფერია და შედეგი ყოველთვის `never`-ია.

## ჰომომორფული mapped ტიპები {#homomorphic}

თუ mapped ტიპი `keyof T`-ს გადის, ორიგინალის `readonly` და `?` თან გადმოაქვს. მასივებსა და tuple-ებში ის **ელემენტებს** გარდაქმნის და არა მეთოდებს, ამიტომ `Partial<string[]>` ისევ მასივია. თუ გასაღებების სხვა union-ს გადიხარ, როგორც `Record` აკეთებს, ორიგინალი არ არსებობს და არაფერი გადმოდის.

## რეკურსია {#recursion}

Conditional და mapped ტიპებს საკუთარ თავზე მიმართვა შეუძლიათ: `type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T`. ელეგანტურად გამოიყურება, მაგრამ ფრთხილად: ფუნქციები, `Date` და `Map`-იც ობიექტებია და უცნაურად შეცვლილი გამოდის. თანაც, ღრმა რეკურსია კომპილატორს შესამჩნევად ანელებს.
:::

## Mapped ტიპები {#mapped}

`T[K]` ორიგინალი თვისების ტიპია. შეგიძლია დატოვო, შეცვალო ან რაღაცაში ჩააშენო:

```ts title="rules.ts" runnable
interface Signup {
  name: string;
  age: number;
}

type Rules<T> = { [K in keyof T]: (value: T[K]) => boolean };

const rules: Rules<Signup> = {
  name: (value) => value.trim().length > 0,
  age: (value) => value >= 18,
};

console.log(rules.name("Nino"), rules.age(15)); // true false
```

`name`-ში `value` ტექსტია, `age`-ში კი რიცხვი, ერთი ანოტაციის გარეშეც. თუ `Signup`-ს ახალი ველი დაემატება, TypeScript მისთვისაც წესს მოითხოვს.

თავად TypeScript-ში `Partial` ასეა განსაზღვრული: `{ [K in keyof T]?: T[K] }`. სულ ეს არის.

## მოდიფიკატორების დამატება და მოშორება {#modifiers}

| ჩანაწერი                                  | შედეგი                                  |
| ----------------------------------------- | --------------------------------------- |
| `{ [K in keyof T]?: T[K] }`               | ყველაფერი არასავალდებულოა (`Partial`)   |
| `{ [K in keyof T]-?: T[K] }`              | არაფერია არასავალდებულო (`Required`)    |
| `{ readonly [K in keyof T]: T[K] }`       | ყველაფერი მხოლოდ წასაკითხია             |
| `{ -readonly [K in keyof T]: T[K] }`      | ყველაფერს ისევ ენიჭება მნიშვნელობა      |

მინუსი მოდიფიკატორს აშორებს. ბოლო ხაზისთვის მზა utility type არ არსებობს, ამიტომ საჭიროებისას თავად წერ.

## ახალი სახელების აწყობა {#remapping}

`as`-ით გასაღებს სახელს უცვლი. **Template literal ტიპებში** ტექსტებს ისე აწყობ, როგორც ჩვეულებრივ template სტრიქონებში:

```ts title="getters.ts" runnable
type Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] };

function makeGetters<T extends object>(source: T): Getters<T> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    result[`get${key[0].toUpperCase()}${key.slice(1)}`] = () => value;
  }
  return result as Getters<T>;
}

const user = makeGetters({ name: "Nino", age: 30 });
console.log(user.getName(), user.getAge() + 1); // Nino 31
```

შეამჩნიე, რომ სამუშაო **ორჯერ** კეთდება: ერთხელ ტიპში და ერთხელ პროგრამაში. ტიპი მხოლოდ აღწერს. ის არცერთ ფუნქციას არ ქმნის. `as Getters<T>`-ით პირობას დებ, რომ ორივე ერთმანეთს ემთხვევა, და ამას შენ მაგივრად არავინ ამოწმებს. ასეთ ფუნქციებს კარგი ტესტები სჭირდება.

თუ `as`-ში `never`-ს დააბრუნებ, თვისება ქრება. ასე შეიძლება `Omit`-ის აწყობა.

## Conditional ტიპები {#conditional}

პრაქტიკული შემთხვევა: `JSON.stringify` `Date`-ს ტექსტად აქცევს. ამიტომ გაგზავნის შემდეგ ტიპი აღარ არის სწორი. Conditional ტიპი ზუსტად იმას აღწერს, რაც ხდება:

```ts title="json.ts" runnable
interface Meeting {
  title: string;
  start: Date;
}

type Sent<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] };

const meeting: Meeting = { title: "Review", start: new Date("2026-01-05T10:00:00Z") };
const received: Sent<Meeting> = JSON.parse(JSON.stringify(meeting));

console.log(received.title, received.start.slice(0, 10)); // Review 2026-01-05
const wrong: Date = received.start; // error
```

`Sent`-ის გარეშე ადრე თუ გვიან ვიღაც `received.start.getFullYear()`-ს გამოიძახებდა და პროგრამა გაითიშებოდა.

## infer: ნაწილის ამოღება {#infer}

პირობის შიგნით შეგიძლია TypeScript-ს ცარიელი ადგილის შევსება სთხოვო: "თუ `T` **რაღაცის** სიაა, მომეცი ეს რაღაც."

```ts title="infer.ts" runnable
type ItemOf<T> = T extends readonly (infer Item)[] ? Item : never;

const orders = [
  { id: 1, total: 20 },
  { id: 2, total: 35 },
];
type Order = ItemOf<typeof orders>; // { id: number; total: number }

function show(order: Order): string {
  return `#${order.id}: ${order.total}`;
}

console.log(orders.map(show).join(", ")); // #1: 20, #2: 35
```

`infer Item` ახალ სახელს აცხადებს, მის მნიშვნელობას კი TypeScript თავად პოულობს. `ReturnType` ასევე მუშაობს: `T extends (...args: any[]) => infer R ? R : never`. აქ `any` გამონაკლისად სწორია, რადგან მართლა არ აქვს მნიშვნელობა, რა პარამეტრებია.

## როდის გაჩერდე {#when-to-stop}

ტიპებს საოცარი რამეები შეუძლია და ეს ცდუნებაა. ჰკითხე საკუთარ თავს:

- **გამორიცხავს თუ არა ტიპი შეცდომას, რომელიც მართლა ხდება?** თუ არა, გამოტოვე.
- **გაიგებს თუ არა მას კოლეგა ნახევარი წლის შემდეგ?** რთულ ტიპს კომენტარი და შესავალ-გამოსავლის მაგალითი სჭირდება.
- **არსებობს თუ არა უფრო მარტივი გზა?** ხშირად ორი ჩვეულებრივი interface ერთ ჭკვიან ტიპზე ნათელია.

აპლიკაციის კოდში მოკლე mapped ტიპზე მეტი იშვიათად გჭირდება. ბიბლიოთეკებში, რომლებსაც ბევრი სხვა იყენებს, ძალისხმევა უფრო ამართლებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ტიპისგან მოქმედების მოლოდინი]
Mapped ტიპები ობიექტებს არ ქმნის. შესრულებისას სამუშაო ფუნქციამ უნდა გააკეთოს და ის ტიპს უნდა ემთხვეოდეს.
:::

:::mistake[განაწილებით გაკვირვება]
`T extends string ? T[] : never` `"a" | "b"`-ს აქცევს `"a"[] | "b"[]`-ად და არა `("a" | "b")[]`-ად. ამას ორივე მხარეს კვადრატული ფრჩხილები გამორიცხავს.
:::

:::mistake[პირობების უსასრულო ჩადგმა]
ერთმანეთში ჩადგმული სამი conditional ტიპი თითქმის აღარ იკითხება. შუალედურ ნაბიჯებს სახელი მიეცი ან ობიექტის ტიპი საძიებო ცხრილად გამოიყენე.
:::

:::mistake[არსებულის თავიდან აწყობა]
სანამ საკუთარ ტიპს დაწერ, utility type-ების სიას გადახედე. ხშირად ის უკვე არსებობს.
:::

## პრაქტიკა {#practice}

::exercise{slug="ts-form-errors"}

::exercise{slug="ts-predict-getters"}

::exercise{slug="ts-fix-to-list"}

::exercise{slug="ts-complete-mapped"}

::exercise{slug="ts-evaluate-conditional"}

::exercise{slug="ts-typed-emitter"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
