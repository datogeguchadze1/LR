---
title: Event Loop, Task-ები და Microtask-ები
summary: JavaScript ერთდროულად მხოლოდ ერთ კოდს ასრულებს. Event loop წყვეტს, რა შესრულდეს შემდეგ - task queue-დან იღებს task-ებს და მათ შორის microtask queue-ს ცლის. ამ წესების ცოდნა გეხმარება output-ის რიგის წინასწარ განსაზღვრაში, ინტერფეისის რეაგირების შენარჩუნებასა და დროსთან დაკავშირებული ფარული შეცდომების თავიდან აცილებაში.
objectives:
  - ახსნა, რატომ არის JavaScript ერთნაკადიანი და მაინც როგორ ამუშავებს ბევრ ასინქრონულ ოპერაციას
  - call stack-ის, task queue-სა და microtask queue-ს აღწერა და იმის ახსნა, როგორ გადაადგილდება მათ შორის event loop
  - სინქრონული გამოძახებების, ტაიმერების, promise-ებისა და await-ის შემცველი კოდის output-ის რიგის წინასწარ განსაზღვრა
  - რენდერინგის ან task queue-ს დამბლოკავი კოდის ამოცნობა და გასწორება
---

## ერთი ნაკადი, ბევრი მომლოდინე ოპერაცია {#one-thread}

JavaScript ძრავი შენს კოდს ერთ ნაკადზე ასრულებს. სანამ ფუნქცია მუშაობს, იმავე realm-ში სხვა არაფერი სრულდება: არც click handler, არც ტაიმერის callback, არც promise-ის reaction. მიუხედავად ამისა, ვებგვერდს ერთდროულად შეუძლია ფაილების ჩამოტვირთვა, ტაიმერების მოლოდინი და მომხმარებლის მოქმედებებზე რეაგირება. საიდუმლო ისაა, რომ მოლოდინი JavaScript-ში არ ხდება. მას host გარემო (ბრაუზერი ან Node.js) ასრულებს და, როცა რამე მზადაა, callback-ს რიგში აყენებს. **Event loop** არის მექანიზმი, რომელიც ამ callback-ებს იღებს და სათითაოდ უშვებს.

:::beginner
წარმოიდგინე ერთი მოლარე (JavaScript-ის ნაკადი) და მყიდველების ორი რიგი.

- **Task queue**-ში ჩვეულებრივი callback-ები დგას: ტაიმერები, click-ები, ქსელის event-ები.
- **Microtask queue**-ში promise-ების reaction-ები და `queueMicrotask`-ის callback-ები დგას. ამ მყიდველებს პრიორიტეტი აქვთ.

მოლარე ყოველთვის ბოლომდე ემსახურება მიმდინარე მყიდველს. შემდეგ, სანამ შემდეგ ჩვეულებრივ მყიდველს დაუძახებს, პრიორიტეტულ რიგში მდგომ **ყველას** ემსახურება. მხოლოდ მაშინ, როცა ეს რიგი ცარიელდება, მიდის წინ შემდეგი ჩვეულებრივი მყიდველი.

```js title="order.js" runnable
console.log("1: synchronous");

setTimeout(() => console.log("4: task (timer)"), 0);

Promise.resolve().then(() => console.log("3: microtask (promise)"));

console.log("2: synchronous");
```

`0`-იანი დაყოვნების შემთხვევაშიც კი ტაიმერის callback ბოლოს სრულდება. დაყოვნება მოლოდინის მინიმალური დროა და არა დაპირება, რომ კოდი მაშინვე შესრულდება: callback-მა მაინც უნდა დაელოდოს მიმდინარე კოდის დასრულებას და ყველა microtask-ის შესრულებას.
:::

:::deep

## დამუშავების მოდელი {#processing-model}

HTML Standard განსაზღვრავს event loop-ს, რომელსაც ერთი ან მეტი **task queue** და ერთი **microtask queue** აქვს. Loop-ის ყოველი ბრუნი დაახლოებით ასე გამოიყურება:

1. task queue-დან იღებს უძველეს შესრულებად task-ს და ბოლომდე ასრულებს. საწყისი script მთლიანად ასევე task-ია.
2. ასრულებს **microtask checkpoint**-ს: უშვებს microtask-ებს, სანამ microtask queue არ დაცარიელდება, მათ შორის იმ microtask-ებსაც, რომლებიც სხვა microtask-ებმა დაამატეს.
3. თუ რენდერინგის დროა, უშვებს `requestAnimationFrame` callback-ებს, ითვლის სტილებსა და layout-ს და ხატავს.
4. იმეორებს.

თავად ECMAScript-მა მხოლოდ **job**-ების შესახებ იცის. როცა promise სრულდება, სპეციფიკაცია იძახებს `HostEnqueuePromiseJob`-ს, ბრაუზერები კი მას microtask-ის რიგში დაყენებით ახორციელებენ. სწორედ ამიტომ არის microtask ყოველი `.then`, `.catch`, `.finally` და `await`-ის შემდეგ ყოველი გაგრძელება.

::visualization{id="event-loop"}

## await promise reaction-ების სინტაქსური შაქარია {#await}

`async` ფუნქცია სინქრონულად სრულდება პირველ `await`-მდე. ამ მომენტში ის გამომძახებელს pending promise-ს უბრუნებს, ხოლო საკუთარ გაგრძელებას promise reaction-ად, ანუ microtask-ად გეგმავს.

```js runnable
async function work() {
  console.log("B: inside work, before await");
  await null;
  console.log("D: after await (microtask)");
}

console.log("A: start");
work();
console.log("C: after calling work");
```

Output არის `A, B, C, D`. `work()` სინქრონულად ბეჭდავს B-ს და ჩერდება. C სრულდება, რადგან გამომძახებელი აგრძელებს მუშაობას. D script-ის task-ის დასრულების შემდეგ, microtask checkpoint-ში სრულდება.

## Loop-ის "შიმშილი" {#starvation}

რადგან microtask checkpoint რიგის დაცარიელებამდე გრძელდება, microtask, რომელიც სულ ახალ microtask-ებს ამატებს, ხელს უშლის ნებისმიერ task-სა და რენდერინგს:

```js
function forever() {
  queueMicrotask(forever); // the page freezes: rendering never gets a turn
}
```

იგივე ხდება ხანგრძლივი სინქრონული მუშაობისას. ციკლი, რომელიც 300 ms გრძელდება, 300 ms-ით ბლოკავს click-ებს, ტაიმერებსა და ხატვას. ხანგრძლივი სამუშაო task-ებად დაგეგმილ ნაწილებად უნდა დაიყოს (მაგალითად `setTimeout`-ით ან, სადაც მხარდაჭერილია, `scheduler.postTask`-ით), ან Web Worker-ში გადავიდეს, რომელსაც საკუთარი ნაკადი და საკუთარი event loop აქვს.

## განსხვავებები Node.js-ში {#node}

Node.js libuv-ს იყენებს და task-ებს ფაზებად ყოფს (timers, pending callbacks, poll, check, close). პრაქტიკაში ორი დეტალია მნიშვნელოვანი:

- `process.nextTick`-ის callback-ები promise-ის microtask-ებზე ადრე სრულდება.
- ფაზებს შორის Node.js ჯერ `nextTick` callback-ებს ცლის, შემდეგ კი microtask-ებს, ზუსტად ისე, როგორც ბრაუზერები ცლიან microtask-ებს task-ებს შორის.

მთავარი მოდულიდან გამოძახებული `setTimeout(fn, 0)`-ისა და `setImmediate(fn)`-ის რიგი გარანტირებული არ არის, მაგრამ I/O callback-ის შიგნით `setImmediate` ყოველთვის პირველი სრულდება.
:::

## სად აქვს ამას მნიშვნელობა {#uses}

| სიტუაცია                                           | რას ხსნის event loop                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------- |
| Spinner არასდროს ჩანს                              | სინქრონულმა მუშაობამ რენდერინგი დასრულებამდე დაბლოკა                 |
| Framework-ში `setState`-ის შემდეგ state ძველი ჩანს | განახლებები ჯგუფდება და მოგვიანებით microtask-ში ან task-ში სრულდება |
| ტესტები მხოლოდ დამატებითი `await`-ით გადის         | ტესტირებადი კოდი მოგვიანებით microtask-ში სრულდება                   |
| ტაიმერი მოთხოვნილზე გვიან ირთვება                  | ნაკადი დაკავებული იყო; დაყოვნება მინიმუმია                           |
| ლოგები მოულოდნელი რიგით ჩნდება                     | microtask-ები ადრე დაგეგმილ task-ებზე ადრე სრულდება                  |

## ხშირი შეცდომები {#mistakes}

:::mistake[იმის მოლოდინი, რომ setTimeout(fn, 0) მაშინვე შესრულდება]
Callback task ხდება. ის მიმდინარე კოდისა და ყველა microtask-ის შემდეგ სრულდება. ბრაუზერები ჩადგმულ ტაიმერებს მინიმუმ 4 ms-მდეც ზღუდავენ.
:::

:::mistake[ნაკადის დაბლოკვა მძიმე სინქრონული ციკლებით]
ციკლის დასრულებამდე სხვა ვერაფერი შესრულდება, ხატვის ჩათვლით. დაყავი სამუშაო ნაწილებად ან გადაიტანე Worker-ში.
:::

:::mistake[Microtask-ების რეკურსიული დამატება]
Microtask queue შემდეგ task-მდე მთლიანად ცარიელდება, ამიტომ რეკურსიული microtask-ები გვერდს ყინავს.
:::

:::mistake[დავიწყება, რომ await-ის შემდეგ კოდი მოგვიანებით სრულდება]
`await`-ის შემდეგ ყველაფერი გაგრძელებაა. ცვლადები შეიძლება შეცვლილი იყოს, გამომძახებელი კი უკვე წინ წავიდა.
:::

## პრაქტიკა {#practice}

::exercise{slug="event-loop-order"}

::exercise{slug="event-loop-sleep"}

::exercise{slug="event-loop-await-first"}

::exercise{slug="event-loop-fill-promise"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
