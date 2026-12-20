---
title: App Router
summary: Next.js React კომპონენტებს სრულ ვებსაიტად აქცევს. საქაღალდეები მისამართებად იქცევა, ფიქსირებული სახელის ფაილები კი გვერდებად, ჩარჩოებად და შეცდომის გვერდებად. ამ გაკვეთილში ნახავ, როგორ შექმნა გვერდები და layout-ები, დააკავშირო ისინი, წაიკითხო მისამართის ნაწილები და რა უყო გვერდებს, რომლებიც არ არსებობს.
objectives:
  - იმის თქმა, რომელ ფაილს რომელი მისამართი ეკუთვნის
  - რამდენიმე გვერდისთვის საერთო ჩარჩოს შექმნა layout-ით
  - Link-ის გამოყენება და ჩვეულებრივი ბმულისგან განსხვავების ახსნა
  - ბევრი ჩანაწერისთვის გვერდის აწყობა დინამიკური სეგმენტით, 404-ის ჩათვლით
---

## რას ტოვებს React ღიად {#why}

React კომპონენტებს აჩვენებს. მაგრამ ვებსაიტს მეტი სჭირდება: რამდენიმე მისამართი, სათაური ყოველი გვერდისთვის, სერვერის მონაცემები და HTML, რომელსაც საძიებო სისტემები წაიკითხავს. მარტო React-ით თითოეულისთვის ხელსაწყო თავად უნდა ეძებო. Next.js **framework**-ია, რომელსაც პასუხები თან მოაქვს. ის ყველაზე თვალსაჩინოთი იწყება: რომელი მისამართი რომელ კომპონენტს აჩვენებს?

:::beginner
წარმოიდგინე საცხოვრებელი კორპუსი. მისამართი გზას გიჩვენებს: სახლი 12, მესამე სართული, ბინა 7. Next.js-ში ეს გზა `app` საქაღალდის **საქაღალდეებია**. ყოველ საქაღალდეში, სადაც ვიღაც ცხოვრობს, ფაილი `page.jsx` დევს: ეს ის ბინაა, რომლის კარიც იღება.

```jsx title="first-app.jsx" runnable
// app/page.jsx
import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Tea House</h1>
      <Link href="/menu">To the menu</Link>
    </main>
  );
}

// app/menu/page.jsx
import Link from "next/link";

export default function Menu() {
  return (
    <main>
      <h1>Menu</h1>
      <p>Green tea, black tea, cake</p>
      <Link href="/">Back</Link>
    </main>
  );
}
```

გაუშვი მაგალითი. ხედავ პატარა ბრაუზერს მისამართის ველით. დააჭირე ბმულს ან აკრიფე `/menu` და დააჭირე Enter-ს.

| ფაილი               | მისამართი |
| ------------------- | --------- |
| `app/page.jsx`      | `/`       |
| `app/menu/page.jsx` | `/menu`   |

დასაწყისისთვის ორი წესი კმარა:

1. მისამართს **საქაღალდე** განსაზღვრავს, ფაილს კი ყოველთვის `page` ჰქვია.
2. კომპონენტი **default export** უნდა იყოს.

ამ გაკვეთილებში ყველა ფაილი ერთმანეთის ქვემოთ წერია. ხაზი, როგორიცაა `// app/menu/page.jsx`, ამბობს, სად იწყება ახალი ფაილი. ნამდვილ პროექტში ესენი ცალ-ცალკე ფაილები იქნებოდა.
:::

:::deep

## რა ხდება დაჭერისას? {#under-the-hood}

პირველი შესვლისას სერვერი მზა HTML-ს აგზავნის. ის მანამდე ჩანს, სანამ რაიმე JavaScript ჩაიტვირთება. შემდეგ გვერდს ბრაუზერში React იბარებს, რასაც **hydration** ჰქვია.

თუ `<Link>`-ს დააჭერ, ბრაუზერი ახალ გვერდს არ ტვირთავს. Router მხოლოდ იმ ნაწილის აღწერას ჩამოტვირთავს, რომელიც იცვლება, React კი მისით გვერდს აახლებს. ეს დაჭერამდეც კი იწყება: როგორც კი `<Link>` თვალსაწიერში მოხვდება, Next.js წინასწარ ტვირთავს, რასაც შეძლებს. ამას prefetching ჰქვია და მხოლოდ production-ში ხდება.

ორივე გვერდის საერთო layout თავიდან **არ** რენდერდება. ამიტომ მის საძიებო ველში აკრეფილი ტექსტი დაჭერის შემდეგაც ადგილზეა.

## Route group-ები და კერძო საქაღალდეები {#groups}

ყოველი საქაღალდე მისამართში არ უნდა ჩანდეს. მრგვალ ფრჩხილებში ჩასმული სახელი, მაგალითად `(shop)`, მხოლოდ აჯგუფებს: `app/(shop)/cart/page.jsx` მისამართზე `/cart` დგას. ასე სხვადასხვა ნაწილს სხვადასხვა layout შეიძლება ჰქონდეს. ქვედა ტირეთი დაწყებულ საქაღალდეებს, როგორიცაა `_parts`, router საერთოდ არ უყურებს.

ნებისმიერ შემთხვევაში საქაღალდეს მისაწვდომს მხოლოდ `page` და `route` ხდის. მათ გვერდით კომპონენტები, ტესტები და სტილები შეგიძლია შეინახო და მათ ვერავინ გახსნის.

## რამდენიმე დინამიკური ნაწილი {#catch-all}

`[...path]` ყველა დარჩენილ ნაწილს მასივად აგროვებს: `app/docs/[...path]/page.jsx` ერგება `/docs/a/b`-ს, `path` კი `["a", "b"]`-ია. ორმაგი ფრჩხილებით, `[[...path]]`, მისამართი `/docs`-იც ერგება. თუ რამდენიმე საქაღალდე ერგება, უფრო ზუსტი იმარჯვებს: `app/blog/new` `app/blog/[slug]`-ზე წინაა.
:::

## Layout: ჩარჩო გვერდების გარშემო {#layouts}

თავი და ნავიგაცია ყოველ გვერდზე უნდა იყოს, დაწერა კი მხოლოდ ერთხელ გინდა. ამისთვისაა `layout.jsx`. ის გვერდს `children`-ად იღებს:

```jsx title="layouts.jsx" runnable
// app/layout.jsx
import Link from "next/link";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav>
          <Link href="/">Home</Link> | <Link href="/account">Account</Link> |{" "}
          <Link href="/account/orders">Orders</Link>
        </nav>
        {children}
      </body>
    </html>
  );
}

// app/page.jsx
export default function Home() {
  return <h1>Home</h1>;
}

// app/account/layout.jsx
export default function AccountLayout({ children }) {
  return (
    <section style={{ borderLeft: "4px solid teal", paddingLeft: 12 }}>
      <p>My account</p>
      {children}
    </section>
  );
}

// app/account/page.jsx
export default function Account() {
  return <h1>Profile</h1>;
}

// app/account/orders/page.jsx
export default function Orders() {
  return <h1>Orders</h1>;
}
```

layout-ები საქაღალდეებივით ერთმანეთშია ჩადგმული: `/account/orders` `account`-ის layout-შია, ის კი root layout-ში. **Root layout** ფაილში `app/layout.jsx` აუცილებელია. მხოლოდ ის შეიცავს `<html>`-სა და `<body>`-ს.

## Link a-ს ნაცვლად {#link}

`<Link href="/menu">` ჩვეულებრივ `<a>`-ს ქმნის, რომელთანაც მაუსის მარჯვენა ღილაკი და საძიებო სისტემები ისე მუშაობს, როგორც ყოველთვის. მაგრამ დაჭერას router ამუშავებს:

|                      | `<a href="/menu">`     | `<Link href="/menu">`             |
| -------------------- | ---------------------- | --------------------------------- |
| რა იტვირთება?        | მთელი გვერდი თავიდან   | მხოლოდ ის ნაწილი, რომელიც იცვლება |
| state layout-ში      | იკარგება               | რჩება                             |
| რისთვის გამოიყენო    | სხვა ვებსაიტებისთვის   | შენი ყველა გვერდისთვის            |

თუ გვერდის შეცვლა კოდიდან გინდა, მაგალითად გამოთვლის შემდეგ, Client Component-ში გამოიყენე `useRouter().push("/menu")` მოდულიდან `next/navigation`.

## ერთი გვერდი ბევრი ჩანაწერისთვის {#dynamic}

ათასპროდუქტიან მაღაზიას ათასი საქაღალდე არ სჭირდება. **კვადრატულ ფრჩხილებში** ჩასმული საქაღალდის სახელი ადგილის დამჭერია. რაც მისამართში იქ წერია, `params`-ში მოდის:

```jsx title="dynamic.jsx" runnable
// app/page.jsx
import Link from "next/link";
import { products } from "@/lib/products";

export default function Home() {
  return (
    <ul>
      {products.map((product) => (
        <li key={product.id}>
          <Link href={`/products/${product.id}`}>{product.name}</Link>
        </li>
      ))}
      <li>
        <Link href="/products/99">A product that does not exist</Link>
      </li>
    </ul>
  );
}

// app/products/[id]/page.jsx
import { notFound } from "next/navigation";
import { products } from "@/lib/products";

export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: `Product ${id}` };
}

export default async function Product({ params }) {
  const { id } = await params;
  const product = products.find((p) => p.id === Number(id));
  if (!product) notFound();

  return (
    <main>
      <h1>{product.name}</h1>
      <p>{product.price} €</p>
    </main>
  );
}

// app/not-found.jsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>We do not have that</h1>
      <Link href="/">To the overview</Link>
    </main>
  );
}

// lib/products.js
export const products = [
  { id: 1, name: "Tea", price: 4 },
  { id: 2, name: "Cake", price: 7 },
];
```

აქ ოთხი სიახლეა:

- `params` **promise**-ია. ამიტომ კომპონენტი `async`-ია და `await`-ით ელოდები.
- მისამართის ნაწილები ყოველთვის **ტექსტია**. `Number(id)` მათ რიცხვად აქცევს.
- `notFound()` მუშაობას წყვეტს და `not-found.jsx`-ს აჩვენებს, სტატუსით 404. ეს ფაილი იმ მისამართებზეც ჩანს, რომლებსაც არცერთი საქაღალდე არ ერგება.
- `@/lib/products` პროექტის ძირიდან იწყება. ეს ზოგავს ისეთ ჯაჭვებს, როგორიცაა `../../../lib`.

რაც მისამართში კითხვის ნიშანს მოსდევს, მაგალითად `/products?sort=price`, მეორე promise-ში მოდის: `const { sort } = await searchParams`. მას მხოლოდ გვერდები იღებს და არა layout-ები.

## სათაურები და აღწერები {#metadata}

დააექსპორტე ობიექტი `metadata` ან, როგორც ზემოთ, ფუნქცია `generateMetadata`, თუ სათაური მონაცემებზეა დამოკიდებული. layout-ში ყველა ქვედა გვერდისთვის შაბლონის მითითება შეგიძლია:

```jsx
export const metadata = {
  title: { default: "Tea House", template: "%s | Tea House" },
  description: "Tea and cake in Kutaisi",
};
```

გვერდს, რომელსაც `title: "Menu"` აქვს, ბრაუზერის ჩანართსა და ძებნის შედეგებში `Menu | Tea House` დაერქმევა.

## ფაილები ფიქსირებული სახელებით {#conventions}

| ფაილი           | როდის ჩანს                                             |
| --------------- | ------------------------------------------------------ |
| `page.jsx`      | ამ მისამართზე                                          |
| `layout.jsx`    | ამ გვერდისა და ყველა ქვედას გარშემო                    |
| `loading.jsx`   | სანამ გვერდი ჯერ კიდევ მონაცემებს ელოდება              |
| `error.jsx`     | თუ მასში შეცდომა მოხდა                                 |
| `not-found.jsx` | `notFound()`-ის შემდეგ                                 |
| `route.js`      | საერთოდ არ ჩანს: გვერდის ნაცვლად მონაცემებით პასუხობს  |

ბოლო ოთხს მომდევნო გაკვეთილებში შეხვდები.

## ხშირი შეცდომები {#mistakes}

:::mistake[საქაღალდე page-ის გარეშე]
`app/about/about.jsx` მისამართს არ ქმნის. ფაილს `page.jsx` უნდა ერქვას.
:::

:::mistake[params await-ის გარეშე]
`params.id` არის `undefined`, რადგან `params` promise-ია. დაწერე `const { id } = await params`.
:::

:::mistake[ტექსტის რიცხვთან შედარება]
`products.find((p) => p.id === id)` ვერაფერს პოულობს, თუ `p.id` რიცხვია. ყველაფერი, რაც მისამართიდან მოდის, ტექსტია.
:::

:::mistake[html ყოველ layout-ში]
`<html>`-სა და `<body>`-ს მხოლოდ root layout შეიცავს. ჩადგმული layout-ები ჩვეულებრივ ელემენტებს აბრუნებს.
:::

## პრაქტიკა {#practice}

რედაქტორში აპლიკაციის ყველა ფაილია. ახალი ფაილი დაიწყე ხაზით, მაგალითად `// app/about/page.jsx`. ტესტები მისამართებს ხსნის და ბმულებს მიჰყვება.

ამ სიმულაციამ იცის ყველაფერი, რაც ამ გაკვეთილებს სჭირდება, მაგრამ ეს სრული Next.js არ არის. ნამდვილის გასაცნობად შენს კომპიუტერზე გაუშვი `npx create-next-app@latest`.

::exercise{slug="next-first-pages"}

::exercise{slug="next-predict-nesting"}

::exercise{slug="next-fix-product-page"}

::exercise{slug="next-complete-routes"}

::exercise{slug="next-which-routes"}

::exercise{slug="next-blog"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
