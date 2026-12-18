---
title: JSON, Proxy და Reflect
summary: JSON მონაცემს ტექსტად აქცევს, რომ მისი შენახვა ან გაგზავნა შეიძლებოდეს. Proxy ობიექტის წინ დგას და მასთან ყოველი მიმართვის დანახვა ან შეცვლა შეუძლია. ამ გაკვეთილში ორივეს გაეცნობი, მათ შორის იმას, რა მონაცემს კარგავს JSON ჩუმად და როდის ღირს Proxy-ის გამოყენება.
objectives:
  - მონაცემის JSON-ად გარდაქმნა და უკან დაბრუნება, და იმის ჩამოთვლა, რა იკარგება
  - გარდაქმნის მართვა toJSON-ით, replacer-ითა და reviver-ით
  - ობიექტთან მიმართვის ჩაჭრა Proxy-ით
  - Reflect-ის გამოყენება საწყისი ოპერაციის შესასრულებლად
---

## რატომ არის ეს მნიშვნელოვანი {#why}

ობიექტი მხოლოდ ერთი პროგრამის მეხსიერებაში ცხოვრობს. როგორც კი მონაცემი სერვერზე, ფაილში ან ბრაუზერის საცავში უნდა მოხვდეს, ის ტექსტად უნდა იქცეს. ამისთვის საერთო ფორმატი JSON-ია, მისი ხარვეზები კი ძნელად საპოვნელ ბაგებს იწვევს. Proxy სხვა ამოცანას წყვეტს: ბიბლიოთეკას საშუალებას აძლევს, შენიშნოს, როცა property-ს კითხულობ ან ცვლი. Vue და MobX თავის რეაქტიულობას სწორედ ამაზე აგებს.

:::beginner
**JSON** ტექსტია, რომელიც JavaScript-ის ობიექტს თითქმის ჰგავს. ორი ფუნქცია საკმარისია:

```js runnable
const user = { name: "Ana", age: 24 };

const text = JSON.stringify(user);
console.log(text); // {"name":"Ana","age":24}
console.log(typeof text); // string

const copy = JSON.parse(text);
console.log(copy.name); // Ana
```

`stringify` ობიექტს ტექსტში ფუთავს, `parse` კი ისევ შლის. ასლი ახალი ობიექტია.

JSON-ში ყველა გასაღები და ტექსტი ორმაგ ბრჭყალებშია, კომენტარი კი არ არსებობს. დასაშვებია ტექსტი, რიცხვი, `true`, `false`, `null`, მასივი და ობიექტი. სხვა არაფერი.

**Proxy** მიმღების თანამშრომელს ჰგავს. ვისაც ობიექტისგან რამე უნდა, ჯერ მას მიმართავს, ის კი თხოვნას გადასცემს, ჩაინიშნავს ან უარს ამბობს:

```js runnable
const settings = { theme: "dark" };

const watched = new Proxy(settings, {
  get(target, key) {
    console.log(`reading ${key}`); // reading theme
    return target[key];
  },
});

console.log(watched.theme); // dark
```
:::

:::deep

## რას ტოვებს stringify {#losses}

`JSON.stringify` ყველაფრისთვის, რაც JSON-მა არ იცის, ფიქსირებულ წესებს მიჰყვება:

| მნიშვნელობა                          | ობიექტში            | მასივში             |
| ------------------------------------ | ------------------- | ------------------- |
| `undefined`, ფუნქციები, symbol-ები   | გამოტოვებულია       | `null`              |
| `NaN`, `Infinity`                    | `null`              | `null`              |
| `Date`                               | ტექსტი ISO ფორმატში | ტექსტი ISO ფორმატში |
| `Map`, `Set`                         | `{}`                | `{}`                |
| `BigInt`                             | `TypeError`         | `TypeError`         |
| წრიული მიმართვა                      | `TypeError`         | `TypeError`         |

```js runnable
const data = { a: undefined, b: NaN, c: new Set([1]), d: [undefined] };
console.log(JSON.stringify(data)); // {"b":null,"c":{},"d":[null]}
```

კიდევ ერთი ხაფანგი დიდი მთელი რიცხვებია. JSON მათ ზომას არ ზღუდავს, `JSON.parse` კი ჩვეულებრივ რიცხვებს ქმნის. `id`, რომელიც `Number.MAX_SAFE_INTEGER`-ს აღემატება, ყოველგვარი გაფრთხილების გარეშე იცვლება. ასეთი მნიშვნელობები სერვერმა ტექსტად უნდა გამოგზავნოს.

## ინვარიანტები {#invariants}

Proxy-ს უსაზღვროდ მოტყუება არ შეუძლია. თუ target-ის property მხოლოდ წასაკითხია და არ არის configurable, `get` trap-მა მისი ნამდვილი მნიშვნელობა უნდა დააბრუნოს. `ownKeys` ყველა არა-configurable გასაღებს უნდა შეიცავდეს. ძრავი ასეთ **ინვარიანტებს** ამოწმებს და დარღვევისას `TypeError`-ს იწვევს.

## რისთვის გვჭირდება Reflect და receiver {#receiver}

`Reflect` შეიცავს ფუნქციას თითოეული ოპერაციისთვის, რომლის ჩაჭრაც Proxy-ს შეუძლია, იმავე პარამეტრებით. `get`-ის მესამე პარამეტრი, `receiver`, getter-ებისთვის გვჭირდება. მისი წყალობით getter-ში `this` proxy-ს მიმართავს და არა target-ს:

```js runnable
const person = {
  first: "Ana",
  get greeting() {
    return `Hello ${this.first}`;
  },
};

const keys = [];
const proxy = new Proxy(person, {
  get(target, key, receiver) {
    keys.push(key);
    return Reflect.get(target, key, receiver);
  },
});

console.log(proxy.greeting); // Hello Ana
console.log(keys.join(", ")); // greeting, first
```

`Reflect.get`-ის ნაცვლად `target[key]` რომ გვეწერა, `first`-თან მიმართვა შეუმჩნეველი დარჩებოდა.

ობიექტები, რომლებსაც შიდა slot-ები ან პირადი ველები აქვს, მაგალითად `Map`, `Date` ან `#name`-იანი კლასები, Proxy-ის გავლით პირდაპირ არ მუშაობს. მათი მეთოდები `this`-ად ნამდვილ ობიექტს ელოდება.
:::

## გარდაქმნის მართვა {#control}

`JSON.stringify`-ს კიდევ ორი პარამეტრი აქვს. მეორე მნიშვნელობებს არჩევს ან ცვლის, მესამე კი ტექსტს აბზაცებად ალაგებს:

```js runnable
const user = { name: "Ana", password: "secret", tags: ["a", "b"] };

console.log(JSON.stringify(user, ["name", "tags"])); // {"name":"Ana","tags":["a","b"]}

const safe = JSON.stringify(user, (key, value) => (key === "password" ? undefined : value));
console.log(safe.includes("secret")); // false
```

`JSON.stringify(user, null, 2)` ხაზებად დაყოფილ, ადვილად წასაკითხ ტექსტს ქმნის, რაც ფაილებისა და debugging-ისთვის გამოდგება.

თუ ობიექტს მეთოდი `toJSON` აქვს, ობიექტის ნაცვლად მისი შედეგი გარდაიქმნება. ამას `Date`-იც იყენებს:

```js runnable
const money = {
  amount: 5,
  currency: "GEL",
  toJSON() {
    return `${this.amount} ${this.currency}`;
  },
};

console.log(JSON.stringify({ price: money })); // {"price":"5 GEL"}
```

უკან დასაბრუნებლად `JSON.parse` იღებს **reviver**-ს, ფუნქციას, რომელსაც ყოველი მნიშვნელობის შეცვლა შეუძლია:

```js runnable
const text = '{"title":"Meeting","date":"2026-05-01T10:00:00.000Z"}';

const event = JSON.parse(text, (key, value) => (key === "date" ? new Date(value) : value));

console.log(event.date instanceof Date); // true
console.log(event.date.getUTCFullYear()); // 2026
```

## უსაფრთხო წაკითხვა {#safe-parsing}

არასწორ ტექსტზე `JSON.parse` `SyntaxError`-ს იწვევს. სწორი JSON-იც კი მხოლოდ ჩაწერის ფორმას გვპირდება და არა შიგთავსს. გარედან მოსული მონაცემი გამოყენებამდე შეამოწმე:

```js title="load.js" runnable
function loadSettings(text) {
  try {
    const data = JSON.parse(text);
    return { size: Number.isInteger(data?.size) ? data.size : 14 };
  } catch {
    return { size: 14 };
  }
}

console.log(loadSettings('{"size":20}').size); // 20
console.log(loadSettings('{"size":"big"}').size); // 14
console.log(loadSettings("{oops").size); // 14
```

## Proxy-ის trap-ები {#traps}

`new Proxy`-ის მეორე არგუმენტი **handler**-ია. მის მეთოდებს **trap**-ები ჰქვია. ყველაზე მნიშვნელოვანია:

| Trap             | როდის გამოიძახება                    |
| ---------------- | ------------------------------------ |
| `get`            | `proxy.name`                         |
| `set`            | `proxy.name = value`                 |
| `has`            | `"name" in proxy`                    |
| `deleteProperty` | `delete proxy.name`                  |
| `ownKeys`        | `Object.keys(proxy)`                 |
| `apply`          | `proxy()`, თუ target ფუნქციაა        |

თუ trap არ არის დაწერილი, ოპერაცია უცვლელად გადაეცემა. `set` trap-მა `true` უნდა დააბრუნოს, თუ მინიჭება გამოვიდა. Strict mode-ში `false` `TypeError`-მდე მიდის.

## რეალური გამოყენება {#uses}

ობიექტი, რომელიც არასწორ მნიშვნელობას მაშინვე უარყოფს:

```js title="validated.js" runnable
function validated(target, rules) {
  return new Proxy(target, {
    set(object, key, value, receiver) {
      if (rules[key] && !rules[key](value)) {
        throw new TypeError(`Invalid value for ${key}`);
      }
      return Reflect.set(object, key, value, receiver);
    },
  });
}

const product = validated({ price: 10 }, { price: (value) => value >= 0 });

product.price = 20;
console.log(product.price); // 20

try {
  product.price = -5;
} catch (error) {
  console.log(error.message); // Invalid value for price
}
```

Proxy მაშინ გამოიყენე, როცა property-ების სახელები წინასწარ არ იცი ან სხვის ობიექტებს ქცევა გარედან უნდა დაუმატო. თუ ისედაც წერ კლასს ცნობილი ველებით, getter-ები და setter-ები უფრო მარტივი და სწრაფია, debugging-იც უფრო ადვილია.

## ხშირი შეცდომები {#mistakes}

:::mistake[მოლოდინი, რომ თარიღი უკან დაბრუნდება]
`JSON.parse`-ის შემდეგ თარიღი ტექსტია და `event.date.getFullYear()` იშლება. გამოიყენე reviver ან ველი შემდეგ გარდაქმენი.
:::

:::mistake[JSON-ით კოპირება]
`JSON.parse(JSON.stringify(object))` კარგავს `undefined`-ს, თარიღებს, `Map`-სა და `Set`-ს. `structuredClone(object)` მათ სწორად აკოპირებს.
:::

:::mistake[set trap-ში proxy-ზე ჩაწერა]
Trap-ში დაწერილი `proxy[key] = value` trap-ს ხელახლა იძახებს და ასე უსასრულოდ. ჩაწერე target-ში ან გამოიყენე `Reflect.set`.
:::

:::mistake[target-ის გამოყენების გაგრძელება]
პირდაპირ target-ში გაკეთებული ცვლილება Proxy-ს გვერდს უვლის. გარეთ მხოლოდ proxy გაეცი, target კი ფუნქციის შიგნით დატოვე.
:::

## პრაქტიკა {#practice}

::exercise{slug="json-restore-dates"}

::exercise{slug="json-predict-losses"}

::exercise{slug="proxy-fix-set"}

::exercise{slug="json-complete-indent"}

::exercise{slug="proxy-when-useful"}

::exercise{slug="proxy-track-changes"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
