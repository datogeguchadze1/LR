---
title: Observer-ები და History API
summary: ზოგი რამ დაწკაპუნებით არ გვამცნობს თავს, მაგალითად ელემენტის ხილულ ზონაში შემოსვლა ან ყუთის ზომის შეცვლა. Observer-ები სწორედ ამას გვატყობინებს. History API-ით კი გვერდი მისამართს თავიდან ჩატვირთვის გარეშე ცვლის. ამ გაკვეთილში ორივეს ნახავ.
objectives:
  - ხილული ელემენტების აღმოჩენა IntersectionObserver-ით
  - ზომებსა და ცვლილებებზე რეაგირება ResizeObserver-ითა და MutationObserver-ით
  - მისამართის შეცვლა pushState-ით და უკან დაბრუნების ღილაკზე რეაგირება
  - იმის ახსნა, როგორ მუშაობს ნავიგაცია single-page აპლიკაციებში
---

## რატომ არ ვუსმენთ უბრალოდ scroll-ს? {#why}

სურათები მხოლოდ მაშინ უნდა ჩაიტვირთოს, როცა მალე გამოჩნდება. თვალსაჩინო გზაა `scroll`-ის მოსმენა და თითოეული სურათის მდებარეობის გამოთვლა. მაგრამ `scroll` წამში ათობითჯერ ეშვება და ყოველ ჯერზე layout-ის წაკითხვა გვიწევს. გვერდი იჭედება. Observer-ები საქმეს აბრუნებს: ერთხელ ამბობ, რა გაინტერესებს, ბრაუზერი კი, რომელმაც ყველა მდებარეობა ისედაც იცის, მხოლოდ მაშინ გატყობინებს, როცა რამე მართლა იცვლება.

:::beginner
წარმოიდგინე, რომ ამანათს ელოდები. შეგიძლია ყოველ წამს ფანჯარაში გაიხედო. ან მორიგეს სთხოვო: "დამირეკე, როცა მოვა".

**Observer** სწორედ ეს მორიგეა:

```js
const observer = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) {
      console.log("now visible:", entry.target);
    }
  }
});

observer.observe(document.querySelector("#photo"));
```

სამი ნაბიჯია: **შექმენი** observer ფუნქციით, `observe`-ით **დაასახელე**, რას უყუროს, და ფუნქციაში **მოახდინე რეაგირება** შეტყობინებაზე.

ფუნქცია სიას იღებს, რადგან ერთდროულად შეიძლება რამდენიმე ელემენტი გამოჩნდეს.
:::

:::deep

## როდის ეშვება callback {#timing}

`MutationObserver` microtask-ად გვატყობინებს, მიმდინარე კოდის შემდეგ მაშინვე. `ResizeObserver` layout-სა და paint-ს შორის ეშვება, ამიტომ ცვლილება იმავე სურათში ჩანს. `IntersectionObserver` კადრში ერთხელ ითვლის და შეტყობინებას task-ად გვაწვდის. ის **დასაწყისშიც ყოველთვის ერთხელ** გვატყობინებს, თუნდაც ელემენტი არ ჩანდეს. არ დაგავიწყდეს `isIntersecting`-ის შემოწმება.

## ზუსტი გამართვა {#options}

`rootMargin: "200px"` დასაკვირვებელ ზონას აფართოებს, რომ სურათებმა ჩატვირთვა გამოჩენამდე დაიწყოს. `threshold: [0, 0.5, 1]` 0, 50 და 100 %-იან ხილვადობაზე გვატყობინებს. `root` ფანჯრის ნაცვლად გადასახვევ კონტეინერს აყენებს.

## უსასრულო წრეები {#loops}

თუ `ResizeObserver`-ში დაკვირვებული ელემენტის ზომას ცვლი, ეს ახალ შეტყობინებას იწვევს. ბრაუზერი ასეთ ჯაჭვს წყვეტს და გვატყობინებს: "ResizeObserver loop completed with undelivered notifications". მსგავსად ამისა, `MutationObserver`, რომელიც იმას ცვლის, რასაც აკვირდება, თავის თავს ისევ და ისევ იძახებს.

## Navigation API {#navigation-api}

უფრო ახალი Navigation API აერთიანებს იმას, რაც ადრე რამდენიმე event-ზე იყო გაბნეული. ერთი listener `navigate`-ზე მოიცავს ბმულებს, ფორმებსა და უკან დაბრუნების ღილაკს, `event.intercept({ handler })` კი ნავიგაციას საკუთარ თავზე იღებს. შეამოწმე, უჭერს თუ არა მხარს შენი სამიზნე ბრაუზერები.
:::

## ოთხი observer ერთად {#overview}

| Observer               | რას გვატყობინებს                                   | ტიპური გამოყენება                             |
| ---------------------- | -------------------------------------------------- | --------------------------------------------- |
| `IntersectionObserver` | ელემენტი ხილულ ზონაში შემოდის ან ტოვებს            | გადავადებული ჩატვირთვა, უსასრულო სია, სტატისტიკა |
| `ResizeObserver`       | ელემენტი ზომას იცვლის                              | დიაგრამები, ადგილზე მორგებული კომპონენტები    |
| `MutationObserver`     | DOM-ში რაღაც იცვლება                               | უცხო კოდსა და გაფართოებებზე რეაგირება         |
| `PerformanceObserver`  | ახალი გაზომვებია ხელმისაწვდომი                     | ნამდვილი სტუმრების ჩატვირთვის დროის გაზომვა   |

ყველას აქვს `observe` და `disconnect`. დაკვირვება ყოველთვის დაასრულე, როცა აღარ არის საჭირო.

## მაგალითი: უსასრულო სია {#infinite-list}

სიის ბოლოს უხილავი ელემენტი დგას. როგორც კი ის ხილულ ზონაში შემოვა, მომდევნო ნაწილი იტვირთება:

```js title="infinite.js"
const sentinel = document.querySelector("#end-of-list");
let loading = false;

const observer = new IntersectionObserver(
  async ([entry]) => {
    if (!entry.isIntersecting || loading) return;
    loading = true;
    const hasMore = await loadNextPage();
    loading = false;
    if (!hasMore) observer.disconnect();
  },
  { rootMargin: "300px" },
);

observer.observe(sentinel);
```

მხოლოდ სურათებისთვის JavaScript საერთოდ არ გჭირდება: `<img loading="lazy" src="..." alt="..." width="600" height="400" />`. სიგანისა და სიმაღლის მეშვეობით ბრაუზერი ადგილს წინასწარ ინახავს, რომ არაფერი გადახტეს.

## მისამართის შეცვლა თავიდან ჩატვირთვის გარეშე {#push-state}

კლასიკური გვერდი ყოველ ბმულზე ახალ დოკუმენტს ტვირთავს. **Single-page აპლიკაცია** მხოლოდ შიგთავსს ცვლის და მისამართს თავად არგებს:

```js title="navigate.js"
function navigate(path) {
  history.pushState({ path }, "", path); // new address, new entry in the history
  render(path); // you have to change the content yourself
}

window.addEventListener("popstate", () => {
  render(location.pathname); // back or forward was pressed
});
```

| გამოძახება                        | შედეგი                                                    |
| --------------------------------- | --------------------------------------------------------- |
| `history.pushState(state, "", url)` | ახალი ჩანაწერი, "უკან" ძველ მისამართზე მიდის            |
| `history.replaceState(state, "", url)` | მიმდინარე ჩანაწერს ცვლის, "უკან" მას გამოტოვებს      |
| `history.back()`                  | უკან დაბრუნების ღილაკივით                                 |

მიაქციე ყურადღება, რომ `pushState` `popstate`-ს **არ** იწვევს. ამას მხოლოდ ისტორიაში გადაადგილება აკეთებს. ამიტომ არის `render` ორ ადგილას საჭირო.

## მისამართიდან შიგთავსამდე {#routing}

**Router** path-ს შაბლონებს ადარებს. არსებითად ის მარტივია:

```js title="router.js" runnable
function route(path) {
  const parts = path.split("/").filter(Boolean);

  if (parts.length === 0) return "home";
  if (parts[0] === "teas" && parts.length === 1) return "list of teas";
  if (parts[0] === "teas" && parts.length === 2) return `tea ${parts[1]}`;
  return "not found";
}

console.log(route("/")); // home
console.log(route("/teas/sencha")); // tea sencha
console.log(route("/shop/x")); // not found
```

თუ ვინმე `/teas/sencha`-ს პირდაპირ ხსნის ან გვერდს თავიდან ტვირთავს, ამ მისამართს **სერვერს** სთხოვენ. მან path უნდა იცოდეს ან მის პასუხად საწყისი გვერდი გასცეს. სხვა შემთხვევაში 404 გამოჩნდება. Next.js-ის მსგავსი framework-ები ამ ყველაფერს თავად აგვარებს.

## მდგომარეობის ადგილი მისამართშია {#url-state}

ფილტრები, დახარისხება და გვერდის ნომერი ყველაზე კარგად მისამართში ინახება: `?sort=price&page=2`. ასე თავიდან ჩატვირთვაც მუშაობს და ბმულიც სხვებს ზუსტად იმავეს აჩვენებს.

```js title="filters.js" runnable
const url = new URL("https://shop.example/teas?sort=price");

url.searchParams.set("page", "2");
url.searchParams.delete("sort");

console.log(url.pathname + url.search); // /teas?page=2
```

მცირე ცვლილებებისთვის, მაგალითად ძებნის ყოველი ასოსთვის, გამოიყენე `replaceState`. თორემ ადამიანს "უკან" ღილაკზე ოცჯერ მოუწევს დაჭერა.

## ხშირი შეცდომები {#mistakes}

:::mistake[isIntersecting-ის შემოწმების დავიწყება]
პირველი შეტყობინება მაშინვე მოდის, უხილავი ელემენტებისთვისაც. შემოწმების გარეშე ყველაფერი ერთად იტვირთება.
:::

:::mistake[დაკვირვების დაუსრულებლობა]
Observer ელემენტებს მეხსიერებაში ინარჩუნებს და შეტყობინებებს აგრძელებს. გამოიძახე `unobserve(element)` ან `disconnect()`.
:::

:::mistake[მოლოდინი, რომ pushState გვერდს შეცვლის]
ის მხოლოდ მისამართს ცვლის. შიგთავსი თავად უნდა განაახლო.
:::

:::mistake[ბმულის click-ით აწყობა href-ის ნაცვლად]
`href`-ის გარეშე ახალ ჩანართში გახსნა, კოპირება და კლავიატურა აღარ მუშაობს. გამოიყენე ნამდვილი ბმული და მხოლოდ ჩვეულებრივი დაწკაპუნება ჩაიჭირე.
:::

## პრაქტიკა {#practice}

::exercise{slug="observers-load-images"}

::exercise{slug="observers-predict-history"}

::exercise{slug="observers-fix-back-button"}

::exercise{slug="observers-complete-observer"}

::exercise{slug="observers-which-one"}

::exercise{slug="observers-match-route"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
