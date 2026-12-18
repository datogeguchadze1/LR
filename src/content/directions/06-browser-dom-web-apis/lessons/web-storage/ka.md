---
title: Web Storage
summary: თავიდან ჩატვირთვის შემდეგ გვერდის ყველა ცვლადი ქრება. ბრაუზერი რამდენიმე ადგილს გვთავაზობს, სადაც მონაცემი გადარჩება. ამ გაკვეთილში ნახავ localStorage-ს, sessionStorage-სა და IndexedDB-ს, როგორ მოექცე დაზიანებულ მონაცემს და რა არასდროს უნდა შეინახო იქ.
objectives:
  - მონაცემის შენახვა და წაკითხვა localStorage-ითა და sessionStorage-ით
  - ობიექტების უსაფრთხოდ შენახვა JSON-ად
  - სწორი არჩევანი web storage-ს, IndexedDB-სა და cookie-ს შორის
  - იმ მონაცემების დასახელება, რომელთა ადგილი ბრაუზერში არ არის
---

## რატომ ვინახავთ ბრაუზერში {#why}

ვიღაც მუქ დიზაინს ირჩევს, გრძელ ფორმას ნახევრამდე ავსებს ან კალათაში სამ ნივთს დებს, შემდეგ კი გვერდი თავიდან იტვირთება. თუ ყველაფერი გაქრა, ეს გამაღიზიანებელია. ამ ყველაფერს სერვერი და ანგარიში არ სჭირდება. რამდენიმე ხაზი საკმარისია, რომ პირდაპირ ბრაუზერმა დაიმახსოვროს. მაგრამ ამ მეხსიერებას საზღვრები აქვს და ნებისმიერ დროს შეიძლება ცარიელი ან დაზიანებული აღმოჩნდეს.

:::beginner
`localStorage` გვერდის გვერდით დადებულ ბლოკნოტს ჰგავს. თითოეულ ჩანაწერს სახელი და ტექსტი აქვს.

```js
localStorage.setItem("theme", "dark"); // write down

localStorage.getItem("theme"); // "dark"
localStorage.getItem("language"); // null, there is no such entry

localStorage.removeItem("theme"); // cross out
```

ბლოკნოტი ხვალაც ადგილზეა, თუნდაც კომპიუტერი გამორთო.

არის მეორეც, `sessionStorage`. ის ზუსტად ასევე მუშაობს, მაგრამ **ჩანართის** დახურვისთანავე იყრება.

ერთი რამ მნიშვნელოვანია: ბლოკნოტში **მხოლოდ ტექსტია**. თუ რიცხვ `5`-ს ჩაწერ, უკან ტექსტს `"5"` მიიღებ.
:::

:::deep

## თითო ბლოკნოტი თითო origin-ზე {#origin}

საცავი **origin**-ს ეკუთვნის, ანუ პროტოკოლს, host-სა და port-ს ერთად. `https://shop.example`-სა და `https://blog.shop.example`-ს ცალ-ცალკე საცავი აქვს, ისევე როგორც `http`-სა და `https`-ს. ერთი origin-ის შიგნით კი ყველა სკრიპტი ყველაფერს ხედავს, სხვაგნიდან ჩატვირთულიც, მაგალითად ანალიტიკის სკრიპტი.

## სინქრონული და შეზღუდული {#limits}

`localStorage` სინქრონულად მუშაობს. ყოველი მიმართვა მთავარ ნაკადს ბლოკავს, რაც დიდი მონაცემის დროს შესამჩნევია. საზღვარი დაახლოებით 5 MB-ია ერთ origin-ზე. მისი გადაჭარბებისას `setItem` იწვევს `QuotaExceededError`-ს. საცავი შეიძლება საერთოდ აკრძალული იყოს და ამ დროს თავად `localStorage`-სთან მიმართვაც კი შეცდომას იწვევს. Web worker-ებს მასთან წვდომა საერთოდ არ აქვს.

ადგილის სიმცირისას ბრაუზერს მონაცემების წაშლა შეუძლია. Safari მათ შვიდი დღის შემდეგაც შლის, თუ საიტს არავინ ესტუმრა. `navigator.storage.persist()` მუდმივ შენახვას ითხოვს.

## რამდენიმე ჩანართი {#tabs}

თუ ერთი ჩანართი რამეს ცვლის, **სხვები** `storage` event-ს იღებენ. თავად ეს ჩანართი კი არა:

```js
window.addEventListener("storage", (event) => {
  if (event.key === "theme") applyTheme(event.newValue);
});
```

ჩანართებს შორის შეტყობინებისთვის, შენახვის გარეშე, `BroadcastChannel` უფრო შესაფერისია.
:::

## ობიექტების შენახვა {#objects}

ობიექტი ტექსტად უნდა გარდაქმნა, თორემ უსარგებლო რამეს მიიღებ:

```js title="json.js" runnable
const settings = { theme: "dark", size: 18 };

console.log(String(settings)); // [object Object]

const text = JSON.stringify(settings);
console.log(text); // {"theme":"dark","size":18}

const restored = JSON.parse(text);
console.log(restored.size + 2); // 20
```

საცავთან ერთად ეს ასე გამოიყურება:

```js
localStorage.setItem("settings", JSON.stringify(settings));
const saved = JSON.parse(localStorage.getItem("settings"));
```

აქ მოქმედებს ყველაფერი, რაც JSON-ის შესახებ იცი: `Date` ტექსტი ხდება, `undefined` ქრება, `Map` და `Set` კი ცარიელ ობიექტებად იქცევა.

## არასდროს ენდო წაკითხულს {#robust}

შენახული მონაცემი შეიძლება არ არსებობდეს, შენი გვერდის ძველი ვერსიიდან იყოს ან ვიღაცამ developer tools-ში შეცვალა. ამიტომ წაკითხვამ გვერდი არასდროს უნდა ჩააგდოს:

```js title="load.js" runnable
// A stand-in with the same methods as localStorage
const storage = {
  data: new Map([["settings", "{broken"]]),
  getItem(key) {
    return this.data.get(key) ?? null;
  },
};

function load(key, fallback) {
  try {
    const text = storage.getItem(key);
    return text === null ? fallback : JSON.parse(text);
  } catch {
    return fallback;
  }
}

console.log(load("settings", "default")); // default
console.log(load("missing", "default")); // default
```

ერთხელ დაწერე პატარა ფუნქციად და ყველგან ის გამოიყენე. თუ შენი მონაცემების სტრუქტურა იცვლება, ვერსიის ნომერიც შეინახე: `{ version: 2, theme: "dark" }`.

## რომელი საცავი რისთვის? {#choice}

|                    | `localStorage`        | `sessionStorage`    | IndexedDB                     | Cookie                        |
| ------------------ | --------------------- | ------------------- | ----------------------------- | ----------------------------- |
| ვადა               | წაშლამდე              | ჩანართის დახურვამდე | წაშლამდე                      | ვადის გასვლამდე               |
| ზომა               | დაახლოებით 5 MB       | დაახლოებით 5 MB     | ძალიან დიდი                   | დაახლოებით 4 KB               |
| შიგთავსი           | ტექსტი                | ტექსტი              | ობიექტები, ფაილები            | ტექსტი                        |
| წვდომა             | სინქრონული            | სინქრონული          | ასინქრონული                   | ყოველ მოთხოვნასთან იგზავნება  |
| უხდება             | თემას, ენას           | ფორმის ნაბიჯებს     | offline მონაცემებს, დიდ მოცულობას | შესვლას, სერვერი აყენებს  |

## IndexedDB მოკლედ {#indexed-db}

IndexedDB ბრაუზერში არსებული ნამდვილი მონაცემთა ბაზაა. ის ობიექტებს ინახავს, ინდექსით ეძებს და ტრანზაქციებით მუშაობს. მისი ინტერფეისი ძველია და promise-ების ნაცვლად event-ებს იყენებს. ამიტომ თითქმის ყველა პატარა ბიბლიოთეკას იყენებს, მაგალითად `idb`-ს:

```js title="offline.js"
import { openDB } from "idb";

const db = await openDB("notes", 1, {
  upgrade(db) {
    db.createObjectStore("notes", { keyPath: "id" });
  },
});

await db.put("notes", { id: 1, text: "Buy tea", created: new Date() });
const note = await db.get("notes", 1);
```

თარიღები, ფაილები და `Map` აქ უცვლელი რჩება, რადგან structured clone გამოიყენება და არა JSON.

## რისი ადგილი არ არის იქ {#secrets}

`localStorage`-ის წაკითხვა გვერდის ნებისმიერ სკრიპტს შეუძლია. თუ შენს გვერდზე ოდესმე უცხო კოდი მოხვდა, ყველაფერს თან წაიღებს. ამიტომ არასდროს შეინახო:

- პაროლები
- წვდომის ტოკენები და სესიის გასაღებები
- ჯანმრთელობის მონაცემები და ბარათის ნომრები

შესვლისთვის გამოიყენე `HttpOnly` cookie, რომელსაც JavaScript ვერ კითხულობს. უფლებებსა და ფასებში კი არასდროს დაეყრდნო შენახულ მნიშვნელობებს. მომხმარებელს მათი შეცვლა ნებისმიერ დროს შეუძლია.

## ხშირი შეცდომები {#mistakes}

:::mistake[ობიექტის შენახვა JSON-ის გარეშე]
`setItem("user", user)` ინახავს ტექსტს `[object Object]` და მონაცემი შეცდომის შეტყობინების გარეშე იკარგება.
:::

:::mistake[Boolean-ის პირდაპირ წაკითხვა]
`setItem("open", false)` ინახავს ტექსტს `"false"`, ნებისმიერი არაცარიელი ტექსტი კი ჭეშმარიტია. შეადარე `=== "true"`-ს ან გამოიყენე JSON.
:::

:::mistake[წაკითხვა დაზღვევის გარეშე]
დაზიანებულ ტექსტზე `JSON.parse` შეცდომას იწვევს. თუ ეს გაშვებისას ხდება, ამ ერთი ადამიანისთვის გვერდი ყოველ ჯერზე ცარიელი რჩება.
:::

:::mistake[ჩაწერა ყოველ კლავიშზე]
`localStorage` გვერდს ბლოკავს. შეინახე debounce-ით ან ველის დატოვებისას.
:::

## პრაქტიკა {#practice}

::exercise{slug="storage-settings"}

::exercise{slug="storage-predict-types"}

::exercise{slug="storage-fix-crash"}

::exercise{slug="storage-complete-json"}

::exercise{slug="storage-what-belongs"}

::exercise{slug="storage-expiring-cache"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
