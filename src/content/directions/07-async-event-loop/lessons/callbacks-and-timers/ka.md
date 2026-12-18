---
title: Callback-ები და ტაიმერები
summary: ზოგ სამუშაოს დრო სჭირდება, JavaScript კი ლოდინისას ერთ ადგილას არ დგას. ამ გაკვეთილში გაიგებ, რა არის ასინქრონული კოდი, როგორ მუშაობს callback-ები და ტაიმერები და რატომ მიგვიყვანა callback-ების ჯაჭვებმა promise-ების გამოგონებამდე.
objectives:
  - სინქრონული კოდის გარჩევა ასინქრონულისგან
  - კოდის მოგვიანებით ან განმეორებით გაშვება ტაიმერებით და მისი გაჩერება
  - error-first callback-იანი ფუნქციის წაკითხვა და დაწერა
  - ჩადგმული callback-ების პრობლემების ჩამოთვლა
---

## რატომ არის ეს მნიშვნელოვანი {#why}

სერვერთან მოთხოვნას შეიძლება ნახევარი წამი დასჭირდეს. პროცესორისთვის ეს მარადისობაა. JavaScript-ს უბრალოდ რომ დაეცადა, გვერდი გაიყინებოდა: ვერც გადაახვევდი, ვერც აკრეფდი, ვერც დააწკაპუნებდი. ამის ნაცვლად ის სამუშაოს იწყებს, სხვა რამეს აგრძელებს და ბრუნდება, როცა შედეგი მზადაა. ვინც ვებისთვის პროგრამირებს, მას ასეთი აზროვნება ყოველდღე სჭირდება.

:::beginner
წარმოიდგინე, რომ პიცას უკვეთავ. კართან არ დგახარ, სანამ მოიტანენ. ტოვებ მისამართს, შენს საქმეს აგრძელებ და როცა მოიტანენ, ზარს დარეკავენ.

კოდს, რომელიც ყოველ ნაბიჯს ელოდება, **სინქრონული** ჰქვია. კოდს, რომელიც აგრძელებს და მოგვიანებით იღებს შეტყობინებას, **ასინქრონული** ჰქვია. ფუნქცია, რომელსაც მოგვიანებით იძახებენ, **callback**-ია, ანუ შენი მისამართი შეტყობინებისთვის.

```js runnable
console.log("order"); // order

setTimeout(() => {
  console.log("pizza arrives");
}, 100);

console.log("continue reading"); // continue reading
```

`setTimeout` იღებს ფუნქციასა და დროს მილიწამებში. ის პროგრამას არ აჩერებს. მხოლოდ ჩაინიშნავს: "ეს ფუნქცია 100 მილიწამში გამოიძახე". ამიტომ `continue reading` ჩნდება `pizza arrives`-ზე ადრე.

1000 მილიწამი ერთი წამია.
:::

:::deep

## დაყოვნება მინიმუმია {#minimum}

`setTimeout(fn, 100)` არ გვპირდება, რომ `fn` ზუსტად 100 მილიწამში შესრულდება. ამ დროის შემდეგ callback task queue-ში თავსდება. ის მაშინ სრულდება, როცა call stack ცარიელია და მის წინ მდგომი task-ები დასრულებულია. გრძელი გამოთვლა ყველა ტაიმერს აგვიანებს.

ბრაუზერები დამატებით წესებსაც იყენებენ. მეხუთე ჩადგმული ტაიმერიდან დაყოვნება სულ მცირე 4 მილიწამია. ფონურ ჩანართებში ტაიმერები წამში ერთხელამდე ან უფრო მეტადაც კი ნელდება. ამიტომ დრო გამოძახებების დათვლით არასდროს გაზომო. `performance.now()`-ის დროის ნიშნულები შეადარე.

## setInterval-ის გადაცდენა {#drift}

`setInterval` task-ს რიგში რეგულარული ინტერვალებით ათავსებს. თუ callback-ს ინტერვალზე მეტი დრო სჭირდება, გაშვებები ერთმანეთს პაუზის გარეშე მოსდევს. თუ ყოველი გაშვება მხოლოდ წინას დასრულების შემდეგ უნდა დაიწყოს, `setTimeout`-ები გადააბი:

```js
function poll() {
  checkServer(() => {
    setTimeout(poll, 5000); // the pause begins after the answer
  });
}
```

## სინქრონული ან ასინქრონული, მაგრამ არა ორივე {#zalgo}

ფუნქცია, რომელიც callback-ს ხან მაშინვე იძახებს, ხან მოგვიანებით, ხაფანგია, რადგან მის შემდეგ დაწერილი ხაზების თანმიმდევრობა იცვლება:

```js runnable
const cache = new Map([["a", 1]]);

function load(key, callback) {
  if (cache.has(key)) {
    queueMicrotask(() => callback(cache.get(key))); // also asynchronous
    return;
  }
  setTimeout(() => callback(0), 10);
}

const order = [];
load("a", () => order.push("callback"));
order.push("after load");

queueMicrotask(() => console.log(order.join(", "))); // after load, callback
```

`queueMicrotask` სწრაფ შემთხვევასაც ასინქრონულად აქცევს, ამიტომ გამომძახებელი ერთ თანმიმდევრობას დაეყრდნობა. Promise-ებს ეს თვისება თავიდანვე აქვს.
:::

## ორი სახის callback {#two-kinds}

ყველა callback ასინქრონული არ არის. `map` და `forEach` თავის ფუნქციას მაშინვე იძახებს და მომდევნო ხაზამდე სრულდება:

```js runnable
const order = [];

[1, 2].forEach((n) => order.push(n));
order.push("after forEach");

console.log(order.join(", ")); // 1, 2, after forEach
```

`setTimeout`, event listener-ები და ქსელური ფუნქციები მას მოგვიანებით იძახებს. სინტაქსში ეს განსხვავება არ ჩანს. ის უნდა იცოდე ან დოკუმენტაციაში მოძებნო.

## ტაიმერები {#timers}

| ფუნქცია               | რას აკეთებს                                         |
| --------------------- | --------------------------------------------------- |
| `setTimeout(fn, ms)`  | `fn`-ს ერთხელ უშვებს, სულ მცირე `ms` მილიწამში      |
| `setInterval(fn, ms)` | `fn`-ს ამ ინტერვალით ისევ და ისევ უშვებს            |
| `clearTimeout(id)`    | აუქმებს timeout-ს, რომელიც ჯერ არ ამოქმედებულა      |
| `clearInterval(id)`   | აჩერებს interval-ს                                  |

ორივე აბრუნებს id-ს, რომელიც გასაჩერებლად გჭირდება:

```js title="countdown.js" runnable
let seconds = 3;

const id = setInterval(() => {
  seconds--;
  if (seconds === 0) {
    clearInterval(id);
  }
}, 10);

const cancelled = setTimeout(() => console.log("never"), 10);
clearTimeout(cancelled);

console.log("timers started"); // timers started
```

Interval, რომელსაც არავინ აჩერებს, მუშაობას აგრძელებს და აცოცხლებს ყველაფერს, რასაც მისი callback იყენებს.

## შედეგი callback-ის გავლით {#results}

ფუნქციას არ შეუძლია `return`-ით დააბრუნოს ის, რაც ჯერ არ არსებობს. ამის ნაცვლად შედეგს callback-ს გადასცემს. Node.js-ში შეთანხმება ჩამოყალიბდა: პირველი პარამეტრი შეცდომაა ან `null`, მეორე კი შედეგი. ამას **error-first callback** ჰქვია.

```js title="load-user.js" runnable
function loadUser(id, callback) {
  setTimeout(() => {
    if (id < 1) {
      callback(new Error("Invalid id"));
      return;
    }
    callback(null, { id, name: "Ana" });
  }, 10);
}

loadUser(1, (error, user) => {
  if (error) {
    console.log("failed");
    return;
  }
  console.log(user.name);
});

console.log("request sent"); // request sent
```

ჯერ შეცდომა მოწმდება, `return` კი უზრუნველყოფს, რომ დანარჩენი არ შესრულდეს.

## სად აღწევს callback ზღვარს {#limits}

როგორც კი რამდენიმე ნაბიჯი ერთმანეთზეა დამოკიდებული, კოდი მარჯვნივ იზრდება:

```js
loadUser(1, (error, user) => {
  if (error) return showError(error);
  loadOrders(user, (error, orders) => {
    if (error) return showError(error);
    loadDetails(orders[0], (error, details) => {
      if (error) return showError(error);
      show(details);
    });
  });
});
```

ამ ფორმას მეტსახელად **callback hell** ჰქვია. მისი ნამდვილი პრობლემები აბზაცებზე ღრმაა:

- ყოველმა ნაბიჯმა შეცდომა თავად უნდა დაამუშაოს. თუ ერთი შემოწმება დაგავიწყდა, შეცდომა ქრება.
- `try`/`catch` ვერ გვეხმარება, რადგან callback მაშინ სრულდება, როცა `try` ბლოკი დიდი ხანია დასრულდა.
- რამდენიმე რამის ერთდროულად გაშვება და ყველას დალოდება ხელით უნდა დაპროგრამდეს.
- სხვის ფუნქციას ენდობი, რომ შენს callback-ს ზუსტად ერთხელ გამოიძახებს.

Promise-ები, რომლებიც მომდევნო გაკვეთილის თემაა, ოთხივეს აგვარებს.

## რეალური გამოყენება {#uses}

Callback სწორ ხელსაწყოდ რჩება მოვლენებისთვის, რომლებიც რამდენჯერმე შეიძლება მოხდეს: დაწკაპუნება, კლავიშის დაჭერა, შემოსული შეტყობინება. Promise იმ შედეგს უხდება, რომელიც ზუსტად ერთხელ მოდის.

```js title="autosave.js"
let timer;

editor.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => save(editor.value), 500);
});
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ფუნქციის გამოძახება გადაცემის ნაცვლად]
`setTimeout(save(), 500)` `save`-ს მაშინვე უშვებს. დაწერე `setTimeout(save, 500)` ან `setTimeout(() => save(text), 500)`.
:::

:::mistake[შედეგის ნაადრევი გამოყენება]
`loadUser(1, (e, user) => { result = user; });`-ის შემდეგ ცვლადი `result` მომდევნო ხაზზე ჯერ ისევ ცარიელია. ყველაფერი, რასაც შედეგი სჭირდება, callback-ში უნდა იყოს.
:::

:::mistake[შეცდომის დაჭერა გამოძახების გარშემო]
`try { setTimeout(() => { throw new Error(); }, 0); } catch {}` ვერაფერს იჭერს. `try` callback-ის შიგნით უნდა იყოს.
:::

:::mistake[შეცდომის შემდეგ return-ის დავიწყება]
`return`-ის გარეშე ფუნქცია `callback(error)`-ის შემდეგ აგრძელებს და callback-ს მეორედ იძახებს.
:::

## პრაქტიკა {#practice}

::exercise{slug="callbacks-run-in-order"}

::exercise{slug="callbacks-predict-timers"}

::exercise{slug="callbacks-fix-twice"}

::exercise{slug="callbacks-complete-stop"}

::exercise{slug="callbacks-which-async"}

::exercise{slug="callbacks-countdown"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
