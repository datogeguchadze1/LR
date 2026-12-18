---
title: დიზაინის შაბლონები
summary: ზოგი პრობლემა ყოველ პროგრამაში ბრუნდება და მათთვის არსებობს გამოცდილი გადაწყვეტები საკუთარი სახელებით. ამ გაკვეთილში ნახავ შაბლონებს, რომლებსაც JavaScript-ში მართლა შეხვდები, ენისთვის დამახასიათებელი მოკლე ფორმით, და იმასაც, როდის სჯობს მათ გარეშე.
objectives:
  - ხშირი შაბლონების ამოცნობა კოდში და მათი დასახელება
  - strategy, observer, adapter, decorator და command თანამედროვე JavaScript-ით
  - შაბლონის არჩევა პრობლემის მიხედვით
  - იმის ამოცნობა, როდის მატებს შაბლონი მხოლოდ სირთულეს
---

## რატომ აქვს გადაწყვეტებს სახელები {#why}

"წინ adapter-ს დავუდგამთ." ეს წინადადება ათწუთიან საუბარს ზოგავს, თუ სიტყვა ყველამ იცის. ეს არის დიზაინის შაბლონების უდიდესი სარგებელი: კოდი კი არა, საერთო ენა. ამ თემის კლასიკური წიგნი 1994 წელს გამოვიდა და აღწერს გადაწყვეტებს ენებისთვის, სადაც ფუნქციის უბრალოდ გადაცემა არ შეიძლებოდა. JavaScript-ში მისი ბევრი შაბლონი სამ ხაზამდე იკუმშება. მათ უკან მდგომი იდეები კი ისევ ისეთივე სასარგებლოა.

:::beginner
შაბლონებს ყოველდღიურობიდან იცნობ, უბრალოდ სხვა სახელით.

| ყოველდღიურობა                                                        | შაბლონი       |
| -------------------------------------------------------------------- | ------------- |
| სამოგზაურო გადამყვანი, რომლითაც შენი მოწყობილობა უცხო როზეტს ერგება   | **Adapter**   |
| გაზეთის გამოწერა: ვინც დარეგისტრირდა, ყოველ ნომერს იღებს              | **Observer**  |
| მანქანით, მატარებლით თუ ფეხით: ერთი მიზანი, რამდენიმე გზა             | **Strategy**  |
| სასაჩუქრე შეფუთვა: შიგთავსი იგივეა, გარეთ რაღაც ემატება               | **Decorator** |
| შეკვეთის ფურცელი სამზარეულოში: სურვილი იქცევა ნივთად, რომელსაც გადასცემ, აგროვებ და აუქმებ | **Command** |
| სასტუმროს მიმღები: ერთი მაგიდა ყველაფრისთვის, რაც მის უკანაა          | **Facade**    |

სამოგზაურო გადამყვანს არავინ იყენებს იმიტომ, რომ ელეგანტურია. იყენებენ, რადგან ჩანგალი არ ერგება. აქაც ასეა: **ჯერ პრობლემაა და მერე შაბლონი.** ვინც ახლად ნასწავლი შაბლონისთვის ადგილს ეძებს, მარტივ ამოცანას რთულ პროგრამას უწერს.
:::

:::deep

## შაბლონები, რომლებიც ენამ შეისრუტა {#absorbed}

| შაბლონი    | დღეს JavaScript-ში                                            |
| ---------- | ------------------------------------------------------------- |
| Iterator   | `for...of`, გენერატორები                                      |
| Singleton  | მოდული: ერთხელ ეშვება და ყველა იზიარებს                       |
| Prototype  | ჩაშენებულია, ასევე `structuredClone`                          |
| Proxy      | `new Proxy(...)`                                              |
| Module     | `import` და `export`                                          |
| Template method | ფუნქცია, რომელიც სხვა ფუნქციას პარამეტრად იღებს          |

## Dependency injection {#di}

ვინც ყველაფერ საჭიროს შიგნით ქმნის, მისი კოდი არც შემოწმდება და არც შეიცვლება ადვილად. პარამეტრად გადაცემა ორივე პრობლემას ჭრის და framework არ სჭირდება:

```js
const createOrders = ({ db, mailer, now = Date.now }) => ({
  /* ... */
});
```

არის **ერთი** ადგილი, სადაც ყველაფერი ერთიანდება, ჩვეულებრივ პროგრამის დასაწყისი. მას *composition root* ჰქვია.

## Observer-ის ფასი {#observer-cost}

დაუკავშირებლობა იმასაც ნიშნავს, რომ კოდში აღარ ჩანს, ვინ რეაგირებს. მოვლენას, რომელიც იწვევს მოვლენას, რომელიც იწვევს მოვლენას, ძნელად მიჰყვები. ერთი მოდულის შიგნით პირდაპირი გამოძახება თითქმის ყოველთვის სჯობს.

## Singleton-ები და სერვერები {#singletons}

მოდული ცვალებადი ცვლადით singleton-ია. ბრაუზერში ეს ხშირად უწყინარია. სერვერზე მას **ყველა** მოთხოვნა იზიარებს და ანას მონაცემი შეიძლება ბენთან მოხვდეს.
:::

## Strategy: შეცვლადი ქცევა {#strategy}

ნიშანია `if`-ის ან `switch`-ის გრძელი ჯაჭვი, სადაც ყოველი განშტოება ერთსა და იმავეს სხვადასხვანაირად აკეთებს. აქციე ის ფუნქციების ცხრილად:

```js title="strategy.js" runnable
const shipping = {
  standard: (weight) => 5 + weight,
  express: (weight) => 12 + weight * 2,
  pickup: () => 0,
};

function shippingCost(method, weight) {
  if (!Object.hasOwn(shipping, method)) throw new Error(`Unknown method: ${method}`);
  return shipping[method](weight);
}

console.log(shippingCost("express", 3)); // 18
console.log(shippingCost("pickup", 3)); // 0
```

ახალი მეთოდი ახალი ხაზია. დანარჩენი პროგრამა არ იცვლება.

## Observer: ვისაც აინტერესებს, რეგისტრირდება {#observer}

რაღაც ხდება და რამდენიმე ნაწილს, რომლებიც ერთმანეთს არ იცნობენ, რეაგირება სურს. ამას `addEventListener`-იდან და `EventEmitter`-იდან იცნობ:

```js title="observer.js" runnable
function createStore(state) {
  const listeners = new Set();
  return {
    get: () => state,
    set(next) {
      state = next;
      listeners.forEach((listener) => listener(state));
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

const seen = [];
const cart = createStore(0);
const stop = cart.subscribe((count) => seen.push(count));
cart.set(1);
cart.set(2);
stop();
cart.set(3);
console.log(seen); // [1,2]
```

State-ის მართვის ბიბლიოთეკები, მაგალითად Zustand და Redux, არსებითად ეს ოცი ხაზია, მოხერხებულობით შევსებული.

## Adapter და facade: საზღვარი უცხო კოდის გარშემო {#adapter}

**Adapter** ინტერფეისს თარგმნის იმად, რასაც შენი პროგრამა ელოდება. **Facade** რამდენიმე რთულ ნაბიჯს ერთი მარტივი ფუნქციის უკან მალავს. ორივე უცხო კოდისგან გიცავს:

```js title="adapter.js" runnable
// This is what the foreign weather service returns
const foreign = { temp_f: 68, cond: { txt: "Sunny" } };

// This is what the program works with
function toWeather(data) {
  return { celsius: Math.round(((data.temp_f - 32) * 5) / 9), description: data.cond.txt };
}

console.log(toWeather(foreign)); // {"celsius":20,"description":"Sunny"}
```

თუ პროვაიდერს შეცვლი, **ერთ** ფაილს ცვლი. ამ საზღვრის გარეშე `temp_f` ორმოც ადგილას იქნებოდა.

## Decorator: რაღაცის დამატება შეცვლის გარეშე {#decorator}

ფუნქცია იღებს ფუნქციას და გაფართოებულს აბრუნებს. საწყისი ამას ვერ ამჩნევს:

```js title="decorator.js" runnable
function withCache(fn) {
  const cache = new Map();
  return (key) => {
    if (!cache.has(key)) cache.set(key, fn(key));
    return cache.get(key);
  };
}

let calls = 0;
const square = withCache((n) => {
  calls += 1;
  return n * n;
});

console.log(square(4) + square(4), calls); // 32 1
```

ასევე ამატებ განმეორებით ცდებს, გაზომვებს, log-ებს ან უფლებების შემოწმებას. Express-ის middleware ამ იდეის ჯაჭვია.

## Command: მოქმედება ობიექტად {#command}

თუ მოქმედებას ნივთად აღწერ, შეგიძლია შეინახო, გაიმეორო, გაგზავნო და **გააუქმო**:

```js title="command.js" runnable
const addItem = (list, item) => ({
  run: () => list.push(item),
  undo: () => list.pop(),
});

const list = ["tea"];
const command = addItem(list, "cake");
command.run();
console.log(list.join(", ")); // tea, cake
command.undo();
console.log(list.join(", ")); // tea
```

ასე მუშაობს ტექსტის რედაქტორები, სახატავი პროგრამები და სერვერის რიგები.

## რომელი შაბლონი რომელ პრობლემას? {#choice}

| დაკვირვება                                              | განსახილველი შაბლონი   |
| ------------------------------------------------------- | ---------------------- |
| მზარდი `switch` ერთი ამოცანის ვარიანტებით               | Strategy               |
| ცვლილება რამდენიმე ნაწილმა უნდა გაიგოს                  | Observer               |
| უცხო ინტერფეისი არ ერგება                               | Adapter                |
| ხუთი ნაბიჯი, რომლებიც ყოველთვის ერთადაა                 | Facade                 |
| ერთი და იგივე დამატება ბევრი ფუნქციის გარშემო           | Decorator, middleware  |
| გაუქმება, გამეორება, მოგვიანებით დამუშავება             | Command                |
| ობიექტის შექმნას ცოდნა და გადაწყვეტილებები სჭირდება     | Factory ფუნქცია        |
| არცერთი მათგანი                                         | შაბლონი საჭირო არ არის |

## ხშირი შეცდომები {#mistakes}

:::mistake[შაბლონისთვის პრობლემის ძებნა]
Factory იმისთვის, რაც ერთხელ იქმნება, ან strategy ერთადერთი ვარიანტით მხოლოდ მეტი საკითხავია. დაელოდე, სანამ მეორე ან მესამე შემთხვევა მართლა გაჩნდება.
:::

:::mistake[Java-ს შაბლონების ერთი-ერთზე გადმოტანა]
`AbstractShippingStrategyFactory` JavaScript-ში სამფუნქციიანი ობიექტია.
:::

:::mistake[უცხო მონაცემთა სტრუქტურები მთელ პროგრამაში]
თარგმნე საზღვარზე. სხვაგვარად პროვაიდერი განსაზღვრავს, როგორ გამოიყურება შენი კოდი.
:::

:::mistake[მოვლენები იქ, სადაც გამოძახებაც კმარა]
თუ ზუსტად ერთი ნაწილი რეაგირებს და ორივე ერთად დგას, ფუნქცია პირდაპირ გამოიძახე.
:::

## პრაქტიკა {#practice}

::exercise{slug="patterns-middleware"}

::exercise{slug="patterns-predict-decorators"}

::exercise{slug="patterns-fix-observer"}

::exercise{slug="patterns-complete-names"}

::exercise{slug="patterns-when"}

::exercise{slug="patterns-undo-history"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
