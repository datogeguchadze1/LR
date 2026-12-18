---
title: Event-ები
summary: დაწკაპუნება, კლავიშის დაჭერა და დასრულებული ჩამოტვირთვა შენს პროგრამამდე event-ად მოდის. ამ გაკვეთილში ნახავ, როგორ მოუსმინო მათ, როგორ მოძრაობს event ხეში და როგორ ემსახურება ერთი listener მთელ სიას.
objectives:
  - Event listener-ის რეგისტრაცია და წაშლა
  - event ობიექტის გამოყენება იმის გასაგებად, რა მოხდა
  - capturing-ის, target-ისა და bubbling-ის ახსნა
  - ბევრი ელემენტის დამუშავება event delegation-ით
---

## რატომ არის event-ები მნიშვნელოვანი {#why}

გვერდი თავისი სამუშაოს უმეტესობას რაღაცაზე რეაქციად ასრულებს. ტიპური პრობლემები კი გასაოცარია: მოგვიანებით დამატებული ჩანაწერი დაწკაპუნებაზე არ რეაგირებს, ღილაკზე დაჭერა მის გარშემო მდგომ ბარათსაც ხურავს, ან ფორმა გვერდს თავიდან ტვირთავს, თუმცა მხოლოდ შემოწმება გინდოდა. სამივე ნათელი ხდება, როცა იცი, რა გზას გადის event გვერდზე.

:::beginner
Event listener კარის ზარს ჰგავს. ერთხელ ამბობ: "როცა ვინმე დარეკავს, ეს გააკეთე". შემდეგ სხვა საქმეს აგრძელებ. დარეკვისას შენი ფუნქცია გამოიძახება.

```js
const button = document.querySelector("#save");

button.addEventListener("click", () => {
  console.log("saved");
});
```

აქ სამი ნაწილია: **სად** უსმენ (`button`), **რას** (`"click"`) და **რა** უნდა მოხდეს (ფუნქცია).

ფუნქცია გადაეცემა და არ გამოიძახება. ამიტომ წერია `save` და არა `save()`:

```js
button.addEventListener("click", save); // right: call it later
button.addEventListener("click", save()); // wrong: called immediately
```

შენი ფუნქცია იღებს **event ობიექტს**, რომელიც აღწერს, რა მოხდა, მაგალითად რომელ კლავიშს დააჭირეს:

```js
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter") search();
});
```
:::

:::deep

## გზა ხეში {#phases}

Event სამ ფაზას გადის. ის ფანჯრიდან იწყება და ელემენტისკენ ჩადის (**capturing**), აღწევს მას (**target**) და ისევ ზემოთ ადის (**bubbling**). Listener-ები ჩვეულებრივ ასვლისას რეაგირებს. `{ capture: true }`-ით ისინი ჩასვლისას რეაგირებს, ყველა უფრო შიდა listener-ზე ადრე.

ზოგი event ზემოთ არ ადის, მათ შორის `focus`, `blur`, `mouseenter` და `load`. `focus`-ს აქვს შესატყვისი `focusin`, რომელიც ადის.

## ჩარევის ოთხი გზა {#stopping}

| გამოძახება                   | შედეგი                                                              |
| ---------------------------- | ------------------------------------------------------------------- |
| `preventDefault()`           | აჩერებს ბრაუზერის რეაქციას, event კი გრძელდება                      |
| `stopPropagation()`          | event ხეში აღარ აგრძელებს გზას                                      |
| `stopImmediatePropagation()` | იმავე ელემენტის სხვა listener-ებიც აღარ გამოიძახება                 |
| `return false`               | `addEventListener`-თან შედეგი არ აქვს                               |

`stopPropagation` იშვიათად გამოიყენე. გვერდის სხვა ნაწილები, მაგალითად მენიუ, რომელიც გარეთ დაჭერისას იხურება, event-ის მიღებაზეა დამოკიდებული.

## პარამეტრები {#options}

`{ once: true }`-ის შემთხვევაში listener პირველი გამოძახების შემდეგ თავად იშლება. `{ signal }` მას `AbortController`-თან აკავშირებს. `{ passive: true }` გვპირდება, რომ `preventDefault`-ს არ გამოიძახებს, ამიტომ ბრაუზერს გადახვევა შენი კოდის ლოდინის გარეშე შეუძლია.

## სინქრონული თუ არა {#dispatch}

თუ მომხმარებელი აწკაპუნებს, listener-ები event loop-ის task-ად ეშვება. `element.dispatchEvent(event)` და `element.click()` კი მათ **მაშინვე** იძახებს და მომდევნო ხაზი მხოლოდ ამის შემდეგ სრულდება.
:::

## event ობიექტი {#event-object}

| Property              | მნიშვნელობა                                             |
| --------------------- | ------------------------------------------------------- |
| `event.type`          | event-ის სახე, მაგალითად `"click"`                      |
| `event.target`        | ელემენტი, სადაც ის მოხდა                                |
| `event.currentTarget` | ელემენტი, რომელზეც listener დარეგისტრირდა               |
| `event.key`           | კლავიში, მაგალითად `"Enter"` ან `"a"`                   |
| `event.clientX`       | მაუსის მაჩვენებლის მდებარეობა                           |

მეორე და მესამე ხაზს შორის განსხვავება მნიშვნელოვანია. თუ ვინმე ღილაკში მყოფ სიმბოლოს დააჭერს, `target` სიმბოლოა, `currentTarget` კი ღილაკი.

## საწყისი ქცევის გაჩერება {#prevent-default}

ბრაუზერს საკუთარი რეაქციები აქვს: ბმული გვერდს ხსნის, ფორმა იგზავნება. `preventDefault` ამას თიშავს:

```js title="form.js"
form.addEventListener("submit", (event) => {
  event.preventDefault(); // do not reload the page
  sendInBackground(new FormData(form));
});
```

მოუსმინე `submit`-ს ფორმაზე და არა `click`-ს ღილაკზე. ასე Enter-ზე დაჭერაც მუშაობს.

## Listener-ის წაშლა {#removing}

Listener-ის წასაშლელად **იგივე** ფუნქცია გჭირდება. თავიდან დაწერილი arrow function სხვა ფუნქციაა, თუნდაც ზუსტად ისე გამოიყურებოდეს:

```js title="remove.js" runnable
const target = new EventTarget();
const hello = () => console.log("hello"); // hello

target.addEventListener("greet", hello);
target.dispatchEvent(new Event("greet"));

target.removeEventListener("greet", hello);
target.dispatchEvent(new Event("greet")); // nobody is listening any more
```

`EventTarget` ყველა ელემენტის უკან მდგომი კლასია. მისი გამოყენება გვერდის გარეშეც შეგიძლია, როგორც აქ.

## Bubbling და delegation {#delegation}

რადგან event-ები ზემოთ ადის, სიას თავის ჩანაწერებზე დაწკაპუნება ესმის. ას ღილაკზე ასი listener-ის ნაცვლად სიაზე ერთი საკმარისია:

```js title="delegation.js"
const list = document.querySelector("#tasks");

list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return; // clicked somewhere else

  button.closest("li").remove();
});
```

ამას **event delegation** ჰქვია. ორი უპირატესობა აქვს: მეხსიერებას ზოგავს და იმ ჩანაწერებზეც მუშაობს, რომლებიც **მოგვიანებით** დაემატა. `closest` საჭიროა, რადგან `target` შეიძლება ღილაკის შიდა სიმბოლო იყოს.

## საკუთარი event-ები {#custom}

`CustomEvent`-ით პროგრამის ნაწილები ერთმანეთს ისე ატყობინებს, რომ ერთმანეთს არ იცნობს. მონაცემი `detail`-შია:

```js title="custom.js" runnable
const shop = new EventTarget();

shop.addEventListener("order", (event) => {
  console.log(`packing ${event.detail.item}`); // packing tea
});
shop.addEventListener("order", (event) => {
  console.log(`invoice for ${event.detail.price}`); // invoice for 12
});

shop.dispatchEvent(new CustomEvent("order", { detail: { item: "tea", price: 12 } }));
```

თუ ელემენტმა მშობლებს უნდა შეატყობინოს, დაამატე `bubbles: true`.

## ხშირი შეცდომები {#mistakes}

:::mistake[ფუნქციის გამოძახება გადაცემის ნაცვლად]
`addEventListener("click", save())` `save`-ს მაშინვე უშვებს და მის შედეგს არეგისტრირებს. დაწერე `save`, ან `() => save(id)`, თუ არგუმენტები სჭირდება.
:::

:::mistake[ახალი ფუნქციის წაშლა]
`removeEventListener("click", () => save())` არაფერს შლის. შეინახე ფუნქცია ცვლადში ან გამოიყენე `{ signal }`.
:::

:::mistake[განმეორებით რეგისტრაცია]
თუ listener-ების დამრეგისტრირებელი ფუნქცია ყოველი ჩვენებისას ეშვება, ერთი დაწკაპუნება მალე ათ რეაქციას გამოიწვევს. დაარეგისტრირე ერთხელ ან გამოიყენე delegation.
:::

:::mistake[div-ის გამოყენება button-ის ნაცვლად]
`<div>` `click`-ით კლავიატურაზე არ რეაგირებს. `<button>` `click`-ს Enter-ითა და ჰარის კლავიშითაც იწვევს.
:::

## პრაქტიკა {#practice}

::exercise{slug="events-emit-and-listen"}

::exercise{slug="events-predict-order"}

::exercise{slug="events-fix-removal"}

::exercise{slug="events-complete-submit"}

::exercise{slug="events-true-statements"}

::exercise{slug="events-delegation"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
