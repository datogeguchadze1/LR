---
title: Utility type-ები
summary: ერთი ტიპიდან ბევრი სხვის გამოყვანა შეიძლება, მაგალითად იგივე id-ის გარეშე, ყველაფერი არასავალდებულო ან მხოლოდ ნაწილი. TypeScript-ს ამისთვის მზა ხელსაწყოები აქვს. ამ გაკვეთილში ნახავ უმნიშვნელოვანესებს, როგორ გამოიყვანო ტიპები მნიშვნელობებიდან და სად გვპირდება გამოყვანილი ტიპი იმაზე მეტს, ვიდრე პროგრამა ასრულებს.
objectives:
  - ტიპების გამოყვანა Partial-ით, Pick-ით, Omit-ითა და Record-ით, კოპირების ნაცვლად
  - ტიპების აღება ფუნქციებიდან ReturnType-ით, Parameters-ითა და Awaited-ით
  - Union-ის გამოყვანა მუდმივი მასივიდან ან ობიექტიდან
  - იმის ამოცნობა, რომ ტიპი შესრულებისას არაფერს შლის
---

## ერთი წყარო, ბევრი ხედი {#why}

`User`-ს აქვს `id`, სახელი, მისამართი და პაროლი. რეგისტრაციისას `id` ჯერ არ არსებობს. ცვლილებისას ნებისმიერი ველი შეიძლება აკლდეს. საჯარო სიაში პაროლი არ უნდა ჩანდეს. ეს ოთხი ტიპია და თუ ყველას ხელით დაწერ, ხვალ, ტელეფონის ნომრის დამატებისას, ოთხივე უნდა შეცვალო. ერთ-ერთი დაგავიწყდება. **Utility type-ები** ვარიანტებს ორიგინალიდან ითვლის. თუ ორიგინალი იცვლება, ისინიც მასთან ერთად იცვლება.

:::beginner
წარმოიდგინე ფოტო და მისი ფილტრები. გაქვს **ერთი** ფოტო და რამდენიმე ფილტრი: შავ-თეთრი, ამოჭრილი, გაბუნდოვანებული. ყოველი ვერსიისთვის ახალ ფოტოს არ იღებ. და თუ ფოტოს შეცვლი, ყველა ფილტრი ახალზე მუშაობს.

TypeScript-ში ტიპი ფოტოა, utility type-ები კი ფილტრები:

```ts
interface User {
  id: number;
  name: string;
  email: string;
}

type NewUser = Omit<User, "id">; // ყველაფერი id-ის გარდა
type UserChanges = Partial<User>; // ყველაფერი, მაგრამ არასავალდებულო
type UserCard = Pick<User, "name" | "email">; // მხოლოდ ეს ორი
```

ისინი ფუნქციის გამოძახებას ჰგავს, ოღონდ კუთხოვანი ფრჩხილებით. შედის ტიპი, გამოდის ახალი ტიპი. ორიგინალი უცვლელი რჩება.

| ფილტრი          | როგორ იკითხება                          |
| --------------- | --------------------------------------- |
| `Partial<T>`    | T, მაგრამ ყველაფერი შეიძლება აკლდეს     |
| `Required<T>`   | T, მაგრამ არაფერი შეიძლება აკლდეს       |
| `Readonly<T>`   | T, მაგრამ ხელახლა ვერაფერს მიანიჭებ     |
| `Pick<T, K>`    | T-ს მხოლოდ ეს თვისებები                 |
| `Omit<T, K>`    | T ამ თვისებების გარეშე                  |
| `Record<K, V>`  | თითოეული K გასაღებისთვის V მნიშვნელობა  |
:::

:::deep

## Omit სახელებს არ ამოწმებს {#omit-loose}

`Pick<User, "nmae">` შეცდომაა, `Omit<User, "nmae">` კი არა. `Omit` შეგნებულად იღებს ნებისმიერ გასაღებს, რომ ჯერ დაუზუსტებელ ტიპებთანაც გამოდგეს. ფასი ისაა, რომ ბეჭდვის შეცდომა არაფერს შლის. თუ გინდა დარწმუნებული იყო, დაწერე უფრო მკაცრი ვერსია: `type StrictOmit<T, K extends keyof T> = Omit<T, K>`.

## Omit და union-ები {#omit-union}

Discriminated union-ზე გამოყენებისას `Omit` და `Pick` შემთხვევებს ანადგურებს: რჩება მხოლოდ **საერთო** თვისებები, ერთ ობიექტად გაერთიანებული. თუ თითოეული შემთხვევა ცალკე უნდა დამუშავდეს, დისტრიბუციული conditional type გჭირდება, რომელსაც შემდეგი გაკვეთილი ხსნის.

## Partial და undefined {#exact-optional}

ნაგულისხმევად TypeScript-ისთვის "შეიძლება აკლდეს" და "შეიძლება `undefined` იყოს" ერთი და იგივეა. ამიტომ `{ name: undefined }`-იც ერგება `Partial<User>`-ს და `...`-ით გაერთიანებისას არსებულ სახელს გადაფარავს. ოფცია `exactOptionalPropertyTypes` ამ ორს ერთმანეთისგან ყოფს. ის `strict`-ის ნაწილი არ არის.

## satisfies {#satisfies}

ანოტაცია ტიპს **აფართოებს**: `const colors: Record<string, string> = {...}`-ის შემდეგ TypeScript-ს ზუსტი გასაღებები დაავიწყდა. `satisfies` მხოლოდ **ამოწმებს** და ვიწრო ტიპს ინარჩუნებს: `const colors = { red: "#f00" } satisfies Record<string, string>`. ანუ `colors.red` არსებობს, `colors.blue` კი შეცდომაა.
:::

## ცვლილებები Partial-ით {#partial}

```ts title="update.ts" runnable
interface Settings {
  theme: string;
  fontSize: number;
}

function update(settings: Settings, changes: Partial<Settings>): Settings {
  return { ...settings, ...changes };
}

const settings: Settings = { theme: "dark", fontSize: 14 };

console.log(JSON.stringify(update(settings, { fontSize: 18 }))); // {"theme":"dark","fontSize":18}
update(settings, { fontsize: 18 }); // error
```

გამომძახებელი მხოლოდ იმას გადასცემს, რაც იცვლება, ბეჭდვის შეცდომები კი მაინც აღმოჩნდება.

## არჩევა და გამოტოვება {#pick-omit}

Utility type-ების გაერთიანება შეიძლება. წაიკითხე შიგნიდან გარეთ:

```ts title="combine.ts" runnable
interface Article {
  id: number;
  title: string;
  body: string;
  views: number;
}

type Draft = Omit<Article, "id" | "views">;
type DraftChanges = Partial<Draft>;
type Preview = Pick<Article, "id" | "title">;

const draft: Draft = { title: "Hello", body: "..." };
const changes: DraftChanges = { title: "Hello, world" };
const preview: Preview = { id: 1, title: draft.title };

console.log({ ...draft, ...changes }.title); // Hello, world
console.log(preview.title); // Hello
```

როდის აიღო `Pick` და როდის `Omit`? `Pick`-ში მოგვიანებით დამატებული თვისება **არ** შედის, `Omit`-ში **შედის**. ამიტომ ყველაფრისთვის, რაც გარეთ მიდის, `Pick` უფრო უსაფრთხოა: ახალ საიდუმლო ველს შემთხვევით ვერავინ გამოაქვეყნებს.

## ტიპები არაფერს შლის {#runtime}

ეს ამ გაკვეთილის ყველაზე საშიში გაუგებრობაა:

```ts title="leak.ts" runnable
interface User {
  name: string;
  password: string;
}

function toPublic(user: User): Omit<User, "password"> {
  return user;
}

const shown = toPublic({ name: "Nino", password: "secret" });
console.log(JSON.stringify(shown)); // {"name":"Nino","password":"secret"}
```

TypeScript კმაყოფილია: `User`-ს ყველაფერი აქვს, რაც შედეგს სჭირდება. მეტის ქონა ნებადართულია. მაგრამ პაროლი ისევ ობიექტშია და მასთან ერთად იგზავნება. `Omit` აღწერს და არ შლის. ველი თავად უნდა მოაშორო, მაგალითად ასე: `const { password, ...rest } = user`.

## ტიპები ფუნქციებიდან {#functions}

ზოგჯერ წყარო ფუნქციაა, მაგალითად ბიბლიოთეკიდან, რომელიც თავის ტიპებს არ აექსპორტებს:

```ts title="from-functions.ts" runnable
async function loadUser(id: number) {
  return { id, name: "Nino", roles: ["editor"] };
}

type Loaded = Awaited<ReturnType<typeof loadUser>>;
type Id = Parameters<typeof loadUser>[0];

const cached: Loaded = { id: 2, name: "Luka", roles: [] };
const wanted: Id = 7;

loadUser(wanted).then((user: Loaded) => console.log(user.name, cached.name)); // Nino Luka
```

- `typeof loadUser` ფუნქციის ტიპია. Utility type-ებს **ტიპი** სჭირდება, თავად `loadUser` კი მნიშვნელობაა.
- `ReturnType` იძლევა იმას, რაც ბრუნდება, აქ `Promise<{...}>`.
- `Awaited` იღებს იმას, რაც promise-ის შიგნითაა, როგორც `await`.

## ტიპები მნიშვნელობებიდან {#values}

ხშირად სია პროგრამაში ისედაც არსებობს, მაგალითად მენიუსთვის. მეორედ, union-ად, ნუ დაწერ. გამოიყვანე union მისგან:

```ts title="as-const.ts" runnable
const sizes = ["small", "medium", "large"] as const;
type Size = (typeof sizes)[number]; // "small" | "medium" | "large"

const prices: Record<Size, number> = { small: 5, medium: 7, large: 9 };

function isSize(text: string): text is Size {
  return (sizes as readonly string[]).includes(text);
}

const input: string = "medium";
if (isSize(input)) console.log(prices[input]); // 7
console.log(isSize("huge")); // false
```

`as const`-ის გარეშე ტიპი `string[]` იქნებოდა, რადგან სია შეიძლება შეიცვალოს. მასთან ერთად კი TypeScript ზუსტ მნიშვნელობებს ინარჩუნებს. `[number]` მერე კითხულობს: "რა ტიპს მიიღებ, თუ ნებისმიერი რიცხვით მიმართავ?" პასუხი ყველა ჩანაწერის union-ია.

ობიექტთან შესაბამისად `keyof typeof prices`-ს იყენებ.

## Union-ების გაფილტვრა {#unions}

| Utility type        | მაგალითი                                    | შედეგი          |
| ------------------- | ------------------------------------------- | --------------- |
| `Exclude<U, X>`     | `Exclude<"a" \| "b" \| "c", "a">`           | `"b" \| "c"`    |
| `Extract<U, X>`     | `Extract<string \| number, number>`         | `number`        |
| `NonNullable<T>`    | `NonNullable<string \| null \| undefined>`  | `string`        |

ნუ აგერევა: `Omit` ობიექტს **თვისებებს** აშორებს, `Exclude` კი union-ს **შემთხვევებს**.

## ხშირი შეცდომები {#mistakes}

:::mistake[ტიპის კოპირება გამოყვანის ნაცვლად]
ერთი და იმავე თვისებების ორი სია ერთმანეთს შორდება. ერთი წყარო, დანარჩენი კი მისგან გამოითვლება.
:::

:::mistake[Omit დაცვად]
შესრულებისას ის არაფერს შლის. პაროლები და საიდუმლო ველები მართლა უნდა ამოიღო ობიექტიდან.
:::

:::mistake[typeof-ის დავიწყება]
`ReturnType<loadUser>` შეცდომაა, რადგან `loadUser` მნიშვნელობაა. სწორია `ReturnType<typeof loadUser>`.
:::

:::mistake[ძალიან ღრმა ჩადგმა]
`Partial<Omit<Pick<...>, ...>>` პარამეტრის შუაში ძნელად იკითხება. შუალედურ შედეგებს სახელი მიეცი.
:::

## პრაქტიკა {#practice}

::exercise{slug="ts-derive-user-types"}

::exercise{slug="ts-predict-partial"}

::exercise{slug="ts-fix-password-leak"}

::exercise{slug="ts-complete-utility"}

::exercise{slug="ts-equal-types"}

::exercise{slug="ts-role-permissions"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
