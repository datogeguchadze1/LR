---
title: CORS
summary: "იშვიათად აბნევს რომელიმე შეცდომა დამწყებს ისე, როგორც \"blocked by CORS policy\". მის უკან დაცვა დგას, რომელიც უცხო გვერდებს შენს მონაცემებს არ აკარებს. ამ გაკვეთილში ნახავ წესს, გამონაკლისს და როგორ მოაგვარო პრობლემა სწორ ადგილას."
objectives:
  - იმის განსაზღვრა, აქვს თუ არა ორ მისამართს ერთნაირი origin
  - იმის ახსნა, რისგან გვიცავს same-origin policy
  - preflight მოთხოვნის მსვლელობის გაყოლა
  - სერვერის ისე გამართვა, რომ მხოლოდ სასურველ გვერდებს მისცეს ნებართვა
---

## რატომ ბლოკავს ბრაუზერი {#why}

ბანკში შესული ხარ, მეორე ჩანართში კი სასაცილო სურათების გვერდს ხსნი. ამ გვერდს შეეძლო ჩუმად გამოეძახა `fetch("https://bank.example/account")`. შენი ბრაუზერი cookie-საც გაატანდა და უცხო გვერდი შენს ბალანსს წაიკითხავდა. ეს რომ არ მოხდეს, ბრაუზერებს ძირითადი წესი აქვთ: გვერდს არ შეუძლია წაიკითხოს, რაც სხვა origin-იდან მოდის. ხანდახან კი სწორედ ეს გვინდა, მაგალითად როცა შენი გვერდი სხვა მისამართზე არსებულ შენსავე API-ს იყენებს. ამისთვის არსებობს შეთანხმებული გამონაკლისი, რომელსაც **CORS** ჰქვია.

:::beginner
წარმოიდგინე მცველი სახლის წინ. უცნობი იქ მცხოვრებთა ფოსტას ითხოვს. მცველი (ბრაუზერი) მას უბრალოდ არ აძლევს. ჯერ მფლობელის (სერვერის) სიას უყურებს: "ვის შეუძლია აქ რამის წაღება?" თუ უცნობის სახელი სიაშია, ფოსტას მიიღებს, თუ არა და ვერა.

ეს სია სერვერის პასუხის header-ია:

```http
Access-Control-Allow-Origin: https://shop.example
```

"გვერდებს `https://shop.example`-იდან ამ პასუხის წაკითხვა შეუძლიათ".

ამ სურათიდან სამი რამ გამომდინარეობს, რომლებსაც ბევრი არასწორად იგებს:

- ნებართვა **სერვერმა** უნდა გასცეს. პრობლემას გვერდის კოდში ვერ მოაგვარებ.
- ამოწმებს **ბრაუზერი**. სხვა პროგრამებს, მაგალითად Postman-ს ან სერვერს, მცველი არ ჰყავს და პასუხს ნებისმიერ დროს იღებს.
- ის შენი მტერი არ არის. ის სტუმრებს იცავს.
:::

:::deep

## მოთხოვნა ჩვეულებრივ აღწევს {#arrives}

მარტივი მოთხოვნის დროს ბრაუზერი მოთხოვნას აგზავნის და მხოლოდ პასუხის **წაკითხვას** ბლოკავს. ესე იგი სერვერმა დავალება უკვე შეასრულა. ამიტომ CORS ყალბი მოთხოვნებისგან (CSRF) არ გვიცავს. მათ წინააღმდეგ `SameSite` cookie-ები და header `Origin`-ის შემოწმება გვეხმარება.

## რა იყო ყოველთვის ნებადართული {#always-allowed}

ჩასმა ამ წესზე ძველია და ნებადართული რჩება: `<img>`, `<script>`, `<link>`, `<iframe>` და ფორმების გაგზავნა. გვერდს უცხო სურათის ჩვენება შეუძლია, მისი პიქსელების წაკითხვა კი არა. თუ მას canvas-ზე დახატავ, canvas დაბინძურებულად ითვლება, თუ სერვერი ნებას არ გასცემს და შენ `crossorigin="anonymous"`-ს არ დაწერ.

## no-cors არ შველის {#no-cors}

`fetch(url, { mode: "no-cors" })` შეცდომის შეტყობინებას აქრობს, მასთან ერთად კი შიგთავსსაც. იღებ "opaque" პასუხს სტატუსით 0 და ცარიელი ტანით. ეს მხოლოდ service worker-ისთვისაა სასარგებლო, რომელიც რამეს დაუხედავად ინახავს.

## Header-ების წაკითხვა {#expose}

მაშინაც, როცა ტანი ნებადართულია, JavaScript მხოლოდ რამდენიმე უწყინარ header-ს ხედავს. სხვები, მაგალითად `X-Total-Count`, სერვერმა `Access-Control-Expose-Headers`-ით უნდა გახსნას.
:::

## ერთნაირია origin? {#origin}

**Origin** სამი ნაწილისგან შედგება: პროტოკოლი, host და port. Origin ერთნაირია მხოლოდ მაშინ, თუ სამივე ემთხვევა.

`https://shop.example/teas`-თან შედარებით:

| მისამართი                        | ერთნაირია?   | მიზეზი                             |
| -------------------------------- | ------------ | ---------------------------------- |
| `https://shop.example/account`   | კი           | path-ს მნიშვნელობა არ აქვს         |
| `http://shop.example`            | არა          | სხვა პროტოკოლი                     |
| `https://api.shop.example`       | არა          | სხვა host                          |
| `https://shop.example:8443`      | არა          | სხვა port                          |
| `https://shop.example:443`       | კი           | 443 https-ის სტანდარტული port-ია   |

```js title="origin.js" runnable
const origin = (address) => new URL(address).origin;

console.log(origin("https://shop.example:443/teas?page=2")); // https://shop.example
console.log(origin("http://localhost:3000/") === origin("http://localhost:8080/")); // false
```

მეორე ხაზი დეველოპმენტის ყველაზე ხშირ შემთხვევას აჩვენებს: გვერდი 3000 port-ზე მუშაობს, API კი 8080-ზე.

## მარტივი მოთხოვნები და preflight {#preflight}

ზოგი მოთხოვნის გაგზავნა ფორმებს ყოველთვის შეეძლო: `GET`, `HEAD` და `POST` ჩვეულებრივი შიგთავსით. მათ ბრაუზერი პირდაპირ აგზავნის.

ყველაფერს დანარჩენს შეეძლო ძველი სერვერი მოულოდნელობის წინაშე დაეყენებინა, მაგალითად `DELETE`-ს, header `Authorization`-ს ან `Content-Type: application/json`-ს. ამ დროს ბრაუზერი წინასწარ კითხულობს. ამ კითხვას **preflight** ჰქვია:

```http
OPTIONS /teas/5 HTTP/1.1
Origin: https://shop.example
Access-Control-Request-Method: DELETE
Access-Control-Request-Headers: authorization
```

სერვერი პასუხობს, რა არის ნებადართული:

```http
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://shop.example
Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Allow-Headers: Authorization, Content-Type
Access-Control-Max-Age: 86400
Vary: Origin
```

ნამდვილი მოთხოვნა მხოლოდ ამის შემდეგ მოდის. `Max-Age`-ით ბრაუზერი პასუხს იმახსოვრებს, რომ ყოველ ჯერზე აღარ იკითხოს. თუ Network პანელში `OPTIONS`-ს ხედავ, მიზეზი ესაა.

## Cookie-ებთან უფრო მკაცრია {#credentials}

საწყისად `fetch` სხვა origin-ებს cookie-ებს არ უგზავნის. თუ ისინი საჭიროა, ორივე მხარე უნდა დათანხმდეს:

```js
fetch("https://api.shop.example/account", { credentials: "include" });
```

```http
Access-Control-Allow-Origin: https://shop.example
Access-Control-Allow-Credentials: true
```

ამ დროს ვარსკვლავი `*` **აკრძალულია**. სერვერმა origin ზუსტად უნდა დაასახელოს.

## სერვერზე {#server}

შეადარე origin ფიქსირებულ სიას და დააბრუნე მხოლოდ მაშინ, თუ სიაშია:

```js title="cors.js"
const allowed = new Set(["https://shop.example", "http://localhost:3000"]);

function corsHeaders(request) {
  const origin = request.headers.origin;
  if (!allowed.has(origin)) return { Vary: "Origin" };
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}
```

`Vary: Origin` cache-ს ეუბნება, რომ პასუხი გამომგზავნზეა დამოკიდებული. სხვა შემთხვევაში ერთმა გვერდმა შეიძლება მეორესთვის განკუთვნილი ნებართვა მიიღოს.

## საუკეთესო გამოსავალი ხშირად CORS-ის გარეშეა {#avoid}

თუ გვერდსა და API-ს ერთნაირი origin აქვს, CORS საერთოდ არ ჩნდება. ორი ჩვეული გზა:

- **დეველოპმენტისას** მოთხოვნებს development სერვერი გადასცემს. Vite-ში: `server: { proxy: { "/api": "http://localhost:8080" } }`.
- **Production-ში** ორივე ერთ მისამართზე მუშაობს, მაგალითად `shop.example` და `shop.example/api`, ან უცხო სერვერს შენი სერვერი იძახებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[გამოსავლის გვერდში ძებნა]
`fetch`-ში დამატებითი header-ები არ შველის. პირიქით, ისინი preflight-ს იწვევს. ნებართვა სერვერიდან უნდა მოვიდეს.
:::

:::mistake[ყოველი origin-ის შეუმოწმებლად დაბრუნება]
ვინც `Origin`-ს დაუხედავად წერს `Allow-Origin`-ში და cookie-ებსაც რთავს ნებას, დაცვას მთლიანად თიშავს. გამოიყენე სია.
:::

:::mistake[endsWith-ით შედარება]
`origin.endsWith("shop.example")` იღებს `https://evil-shop.example`-საც. შეადარე მთლიანი origin-ები.
:::

:::mistake[საჯარო proxy-ის გამოყენება]
"CORS Anywhere" და მსგავსი სერვისები ყველა მონაცემს კითხულობს, წვდომის ტოკენებსაც. საკუთარი გაუშვი.
:::

## პრაქტიკა {#practice}

::exercise{slug="cors-same-origin"}

::exercise{slug="cors-predict-preflight"}

::exercise{slug="cors-fix-open-door"}

::exercise{slug="cors-complete-answer"}

::exercise{slug="cors-true-statements"}

::exercise{slug="cors-server-headers"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
