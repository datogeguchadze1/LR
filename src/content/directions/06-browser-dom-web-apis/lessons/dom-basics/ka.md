---
title: DOM-ის საფუძვლები
summary: ბრაუზერი HTML-ს ობიექტების ხედ აქცევს, JavaScript-ს კი ამ ხის წაკითხვა და შეცვლა შეუძლია. ამ გაკვეთილში ნახავ, როგორ იპოვო ელემენტები, შეცვალო მათი ტექსტი, კლასები და ატრიბუტები და უსაფრთხოდ შექმნა ახლები.
objectives:
  - DOM-ის აღწერა ობიექტების ხედ
  - ელემენტების პოვნა querySelector-ითა და querySelectorAll-ით
  - ტექსტის, კლასებისა და ატრიბუტების შეცვლა
  - ელემენტების უსაფრთხოდ შექმნა, ჩასმა და წაშლა
---

## რატომ არის DOM მნიშვნელოვანი {#why}

მთვლელი იზრდება, მენიუ იხსნება, ახალი შეტყობინება ჩნდება. რაც არ უნდა მოძრაობდეს გვერდზე, საბოლოოდ ვიღაცამ DOM შეცვალა. React-ის მსგავსი ბიბლიოთეკები ამას შენ მაგივრად აკეთებს, მაგრამ შიგნით ზუსტად იმავე მეთოდებს იყენებს. თუ მათ იცნობ, ისიც გესმის, რას აკეთებს ბიბლიოთეკა და რატომ არ ჩნდება რაღაც.

:::beginner
წარმოიდგინე გენეალოგიური ხე. თავში დოკუმენტია, მის ქვემოთ `<html>`, შემდეგ `<head>` და `<body>`, და ასე თითოეულ ტექსტამდე.

```html
<body>
  <h1 id="title">Tea House</h1>
  <p class="note">Open today</p>
</body>
```

აქ `body` **მშობელია**, `h1` და `p` კი მისი **შვილები** და ერთმანეთის **და-ძმები** (siblings).

JavaScript-ში თითოეული ეს ელემენტი ობიექტია. მასთან მუშაობა ყოველთვის ორი ნაბიჯია, ჯერ იპოვე, შემდეგ შეცვალე:

```js
const title = document.querySelector("#title");

title.textContent = "Welcome to the Tea House";
```

`document` მთელი გვერდია. `querySelector` სელექტორს იღებს, ზუსტად ისეთს, როგორიც CSS-შია, და პირველ შესაბამის ელემენტს აბრუნებს.

სცადე ახლავე. გახსენი developer tools, გადადი კონსოლში და ჩაწერე `document.querySelector("h1").textContent = "Hello"`.
:::

:::deep

## კვანძები და ელემენტები {#nodes}

ხე **კვანძებისგან** (node) შედგება. ელემენტი მათი მხოლოდ ერთი სახეა. ტექსტი და კომენტარიც კვანძია, ორ თეგს შორის ხაზის გადატანაც კი ტექსტური კვანძია. ამიტომ არსებობს property-ების ორი ნაკრები:

| ყველა კვანძი      | მხოლოდ ელემენტები          |
| ----------------- | -------------------------- |
| `childNodes`      | `children`                 |
| `firstChild`      | `firstElementChild`        |
| `nextSibling`     | `nextElementSibling`       |
| `parentNode`      | `parentElement`            |

თითქმის ყოველთვის მარჯვენა სვეტი გჭირდება.

## ცოცხალი და სტატიკური სიები {#live}

`querySelectorAll` **სტატიკურ** სიას აბრუნებს, ერთი მომენტის სურათს. `getElementsByClassName` და `children` **ცოცხალია**: ისინი გვერდთან ერთად იცვლება. ვინც ციკლში ცოცხალი სიიდან ელემენტებს შლის, ყოველ მეორეს გამოტოვებს. ჯერ მასივად აქციე: `[...parent.children]`.

## ატრიბუტები და property-ები {#attributes}

ატრიბუტი HTML-ში წერია, property კი ობიექტს ეკუთვნის. ჩვეულებრივ ისინი დაკავშირებულია, მაგრამ არა ყოველთვის. `<input value="a">`-ში ატრიბუტი **საწყის** მნიშვნელობას აღწერს, `input.value` კი მიმდინარეა. ხოლო `link.getAttribute("href")` აბრუნებს `/menu`-ს, `link.href` კი სრულ მისამართს.

## დიდი ნაწილების აწყობა {#fragment}

ყოველმა ჩასმამ შეიძლება ბრაუზერს გვერდის ხელახლა გამოთვლა მოსთხოვოს. `DocumentFragment` ბევრ ელემენტს გვერდის გარეთ აგროვებს და ერთი ნაბიჯით სვამს. რამდენიმე ელემენტით გამოძახებული `append(...elements)` იმავე შედეგს იძლევა.
:::

## ელემენტების პოვნა {#finding}

| მეთოდი                             | შედეგი                                       |
| ---------------------------------- | -------------------------------------------- |
| `document.querySelector(".note")`  | პირველი დამთხვევა ან `null`                  |
| `document.querySelectorAll("li")`  | ყველა დამთხვევის სია, შესაძლოა ცარიელი       |
| `document.getElementById("title")` | ელემენტი ამ id-ით ან `null`                  |
| `element.closest("article")`       | უახლოესი შესაბამისი წინაპარი ან თავად ის     |
| `element.matches(".active")`       | `true` ან `false`                            |

ძებნა ელემენტის შიგნითაც შეგიძლია: `card.querySelector("h2")` მხოლოდ ბარათში ეძებს.

თუ არაფერი ემთხვევა, `querySelector` აბრუნებს `null`-ს. ამის შემდეგ property-სთან მიმართვა ყველაზე ცნობილ შეცდომას იწვევს: `Cannot read properties of null`. ან სელექტორია არასწორი, ან სკრიპტი HTML-ის წაკითხვამდე გაეშვა. მეორე შემთხვევას `<script src="app.js" defer>` აგვარებს.

## ელემენტების შეცვლა {#changing}

```js title="change.js"
const card = document.querySelector(".card");

card.textContent = "Sold out"; // text
card.classList.add("inactive"); // add a class
card.classList.remove("new"); // remove a class
card.classList.toggle("open"); // add or remove
card.setAttribute("aria-expanded", "true"); // any attribute
card.hidden = true; // many attributes are also properties
card.dataset.productId = "42"; // data-product-id="42"
```

`style`-ის შეცვლას კლასების შეცვლა ამჯობინე. ასე გარეგნობა CSS-ში რჩება, JavaScript კი მხოლოდ იმას ამბობს, რომელი მდგომარეობაა.

## შექმნა და წაშლა {#creating}

```js title="list.js"
const list = document.querySelector("#teas");

for (const name of ["Sencha", "Oolong"]) {
  const item = document.createElement("li");
  item.textContent = name;
  list.append(item);
}

list.firstElementChild.remove();
```

შექმნილი ელემენტი ჯერ მხოლოდ მეხსიერებაში არსებობს. ის მაშინ ჩნდება, როცა ჩასვამ. `append` რამეს ბოლოში სვამს, `prepend` დასაწყისში, `before` და `after` ელემენტის გვერდით, `replaceChildren()` კი მთელ შიგთავსს ცვლის.

ნაბიჯ-ნაბიჯ, აი რა ხდება ხეში და გვერდზე:

::visualization{id="dom-tree"}

## ტექსტი თუ HTML? {#safe-text}

`innerHTML` ტექსტს HTML-ად აღიქვამს. ეს მოსახერხებელია და სახიფათო, როგორც კი ტექსტი მომხმარებლისგან მოდის:

```js
// If name contains <img src=x onerror="...">, its code will run!
list.innerHTML += `<li>${name}</li>`;

// Safe: the text remains text
item.textContent = name;
```

დაიმახსოვრე წესი: `textContent` ყველაფრისთვის, რაც გარედან მოდის, `innerHTML` კი მხოლოდ შენს მიერ დაწერილი ტექსტისთვის.

## ხეზე გავლა {#walking}

რადგან თითოეულ ელემენტს შვილები ჰყავს, რომლებსაც საკუთარი შვილები ჰყავს, ხეს რეკურსია უხდება. იგივე ჩვეულებრივ ობიექტებზეც მუშაობს, ამიტომ აქვე შეგიძლია სცადო:

```js title="walk.js" runnable
const page = {
  tag: "ul",
  children: [
    { tag: "li", children: [{ tag: "a", children: [] }] },
    { tag: "li", children: [] },
  ],
};

function printTree(node, depth = 0) {
  console.log("-".repeat(depth) + node.tag); // ul, then -li, then --a, then -li
  for (const child of node.children) {
    printTree(child, depth + 1);
  }
}

printTree(page);
```

ბრაუზერში `node.tag`-ის ნაცვლად იქნებოდა `node.tagName`, დანარჩენი კი იგივე დარჩებოდა.

## ხშირი შეცდომები {#mistakes}

:::mistake[null-ის გაუთვალისწინებლობა]
`querySelector` აბრუნებს `null`-ს, თუ არაფერი ემთხვევა. შეამოწმე სელექტორი და მომენტი, როცა სკრიპტი ეშვება.
:::

:::mistake[სიის ელემენტად გამოყენება]
`document.querySelectorAll("li").textContent = "x"` არაფერს აკეთებს. სია `for...of`-ით გაიარე.
:::

:::mistake[მომხმარებლის ტექსტის innerHTML-ით ჩასმა]
ეს უცხო კოდს კარს უღებს. გამოიყენე `textContent`.
:::

:::mistake[innerHTML += ციკლში]
ყოველ ჯერზე მთელი შიგთავსი იკითხება და თავიდან იწყობა. ველებში ჩაწერილი ტექსტი და event listener-ები იკარგება. შექმენი ელემენტები და `append`-ით ჩასვი.
:::

## პრაქტიკა {#practice}

::exercise{slug="dom-update-card"}

::exercise{slug="dom-predict-walk"}

::exercise{slug="dom-fix-missing-element"}

::exercise{slug="dom-complete-create"}

::exercise{slug="dom-safe-methods"}

::exercise{slug="dom-walk-tree"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
