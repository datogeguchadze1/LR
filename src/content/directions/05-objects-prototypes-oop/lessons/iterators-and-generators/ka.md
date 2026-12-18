---
title: Iterator-ები და Generator-ები
summary: ციკლი for...of, spread და destructuring მასივებთან, სტრიქონებთან, Map-თან და Set-თან მუშაობს, რადგან ყველა მათგანი ერთ პატარა შეთანხმებას იცავს. ამ გაკვეთილში გაიგებ, რა შეთანხმებაა ეს, როგორ გახადო საკუთარი ობიექტი iterable და რა არის generator, რომელიც მნიშვნელობას მხოლოდ საჭიროებისას ქმნის.
objectives:
  - იმის ახსნა, რა აქცევს მნიშვნელობას iterable-ად
  - iterator-ის ნაბიჯ-ნაბიჯ გამოყენება next-ით
  - generator ფუნქციის დაწერა yield-ით
  - დიდი ან უსასრულო მიმდევრობის ზარმაცად (lazy) დამუშავება
---

## რატომ არის ეს მნიშვნელოვანი {#why}

მასივი ყველა მნიშვნელობას ერთდროულად ინახავს. ზოგჯერ ეს შეუძლებელია ან ფუჭია: უზარმაზარი ფაილის ხაზები, ძებნის შედეგების გვერდები, რიცხვების უსასრულო მიმდევრობა. გინდა, მნიშვნელობები სათითაოდ მოითხოვო და გაჩერდე, როცა საკმარისი გექნება. ამისთვის JavaScript-ში საერთო შეთანხმება არსებობს და `for...of` სწორედ მასზეა აგებული.

:::beginner
წარმოიდგინე რიგის ნომრების აპარატი. მასში დაბეჭდილი ნომრების დასტა არ დევს. ღილაკს აჭერ და მომდევნო ნომერს იღებ. **Generator** ასეთი აპარატია მნიშვნელობებისთვის.

Generator `function*`-ით იწერება. `return`-ის ნაცვლად ის `yield`-ს იყენებს, რომელიც მნიშვნელობას გასცემს და შემდეგ ჩერდება:

```js runnable
function* countToThree() {
  yield 1;
  yield 2;
  yield 3;
}

for (const number of countToThree()) {
  console.log(number); // 1, then 2, then 3
}
```

ციკლი ღილაკს აჭერს, სანამ მნიშვნელობები არ ამოიწურება. ყოველი `yield`-ის შემდეგ ფუნქცია ჩერდება და ახსოვს, სად იყო. მომდევნო მოთხოვნაზე იქიდან აგრძელებს.

ყველა მნიშვნელობის მასივში შეგროვებაც შეგიძლია:

```js runnable
function* countToThree() {
  yield 1;
  yield 2;
  yield 3;
}

console.log([...countToThree()].length); // 3
```

ყველაფერს, რაც `for...of`-თან მუშაობს, **iterable** ჰქვია: მასივები, სტრიქონები, `Map`, `Set` და generator-ები.
:::

:::deep

## ორი პროტოკოლი {#protocols}

**Iterable** არის ობიექტი, რომელსაც მეთოდი აქვს გასაღებით `Symbol.iterator`. ეს მეთოდი **iterator**-ს აბრუნებს. Iterator არის ობიექტი მეთოდით `next()`, რომელიც აბრუნებს ობიექტს `value`-თი და `done`-ით.

```js runnable
const list = ["a", "b"];
const iterator = list[Symbol.iterator]();

console.log(JSON.stringify(iterator.next())); // {"value":"a","done":false}
console.log(JSON.stringify(iterator.next())); // {"value":"b","done":false}
console.log(JSON.stringify(iterator.next())); // {"done":true}
```

ბოლო შედეგში `value` არის `undefined`, რომელსაც JSON გამოტოვებს. ამ გამიჯვნას მიზანი აქვს. Iterable-ის გავლა რამდენჯერაც გინდა, იმდენჯერ შეიძლება, რადგან `[Symbol.iterator]()`-ის ყოველი გამოძახება ახალ iterator-ს ქმნის საკუთარი პოზიციით.

## დასუფთავება {#cleanup}

თუ ციკლს ნაადრევად ტოვებ `break`-ით, `return`-ით ან შეცდომის გამო, `for...of` iterator-ის არასავალდებულო მეთოდს `return()`-ს იძახებს. Generator-ში ეს `finally` ბლოკებს ასრულებს. რესურსების გასათავისუფლებლად ეს სწორი ადგილია:

```js runnable
function* readLines() {
  try {
    yield "line 1";
    yield "line 2";
  } finally {
    console.log("file closed"); // file closed
  }
}

for (const line of readLines()) {
  break;
}
```

## მნიშვნელობები ორივე მიმართულებით {#two-way}

`next(value)` მნიშვნელობას generator-ში აგზავნის, სადაც ის შეჩერებული `yield` გამოსახულების შედეგი ხდება. პირველი გამოძახება ვერაფერს გადასცემს, რადგან ჯერ არცერთი `yield` არ ელოდება. `throw(error)` შეცდომას შეჩერების ადგილას იწვევს. `async`/`await`-ის პირველი განხორციელებები სწორედ შეჩერებისა და გაგრძელების ამ უნარზე იყო აგებული.

```js runnable
function* average() {
  let sum = 0;
  let count = 0;
  let result;
  while (true) {
    sum += yield result;
    count++;
    result = sum / count;
  }
}

const avg = average();
avg.next();
console.log(avg.next(10).value); // 10
console.log(avg.next(20).value); // 15
```
:::

## საკუთარი ობიექტის iterable-ად ქცევა {#own-iterable}

უმოკლესი გზაა generator მეთოდი სახელით `[Symbol.iterator]`:

```js title="playlist.js" runnable
class Playlist {
  #songs = [];

  add(song) {
    this.#songs.push(song);
    return this;
  }

  *[Symbol.iterator]() {
    for (const song of this.#songs) {
      yield song;
    }
  }
}

const playlist = new Playlist().add("Intro").add("Finale");

console.log([...playlist].join(", ")); // Intro, Finale
const [first] = playlist;
console.log(first); // Intro
```

ამ ერთი მეთოდით `for...of`, spread, destructuring და `Array.from` ერთიანად მუშაობს, პირადი მასივი კი დამალული რჩება.

## ზარმაცი მიმდევრობები {#lazy}

Generator წინასწარ არაფერს ითვლის. ამიტომ მას უსასრულო მიმდევრობის აღწერაც შეუძლია, თუ მომხმარებელი ოდესმე გაჩერდება:

```js runnable
function* naturals() {
  let n = 1;
  while (true) {
    yield n++;
  }
}

const found = [];
for (const n of naturals()) {
  if (n % 7 === 0) found.push(n);
  if (found.length === 3) break;
}

console.log(found.join(", ")); // 7, 14, 21
```

`[...naturals()]` არასდროს დასრულდებოდა, რადგან spread-ს ყველა მნიშვნელობა სურს.

Generator-ების გადაბმა საამწყობო ხაზის სადგურებივით შეიძლება. თითოეული მნიშვნელობა მთელ ხაზს გაივლის, სანამ მომდევნო შეიქმნება:

```js title="pipeline.js" runnable
function* filter(source, test) {
  for (const value of source) {
    if (test(value)) yield value;
  }
}

function* map(source, change) {
  for (const value of source) yield change(value);
}

const numbers = [1, 2, 3, 4];
const result = map(filter(numbers, (n) => n % 2 === 0), (n) => n * 10);

console.log([...result].join(", ")); // 20, 40
```

უფრო ახალ გარემოში ეს მეთოდები პირდაპირ iterator-ებზეა, მაგალითად `naturals().filter(...).take(3).toArray()`.

## დელეგირება yield*-ით {#delegation}

`yield*` სხვა iterable-ის ყველა მნიშვნელობას გასცემს. რეკურსიასთან ერთად ის ხის გავლას ძალიან მოკლეს ხდის:

```js title="tree.js" runnable
function* walk(node) {
  yield node.name;
  for (const child of node.children ?? []) {
    yield* walk(child);
  }
}

const menu = {
  name: "Home",
  children: [{ name: "Shop", children: [{ name: "Tea" }] }, { name: "About" }],
};

console.log([...walk(menu)].join(" > ")); // Home > Shop > Tea > About
```

## როდის რა გამოვიყენოთ {#choice}

| სიტუაცია                                                    | რა უხდება                         |
| ----------------------------------------------------------- | --------------------------------- |
| მცირე სია, რომელიც რამდენჯერმე გჭირდება                     | მასივი `map`-ითა და `filter`-ით   |
| შეიძლება ბოლომდე არ ჩახვიდე                                 | Generator                         |
| მნიშვნელობების გამოთვლა ძვირია ან ისინი უსასრულოა           | Generator                         |
| საკუთარი კოლექცია `for...of`-თან უნდა მუშაობდეს             | `*[Symbol.iterator]()`            |

პატარა სიებისთვის მასივი უფრო მარტივია და, როგორც წესი, უფრო სწრაფიც. Generator მაშინ ღირს, როცა სამუშაოს ან მეხსიერებას ზოგავს.

## ხშირი შეცდომები {#mistakes}

:::mistake[Generator ობიექტის ორჯერ გამოყენება]
Generator-ის გავლა მხოლოდ ერთხელ შეიძლება. შემდეგ ის ამოწურულია და მნიშვნელობებს აღარ იძლევა. ახალი გავლისთვის generator ფუნქცია ხელახლა გამოიძახე.
:::

:::mistake[მოლოდინი, რომ ფუნქციის ტანი მაშინვე შესრულდება]
`countToThree()`-ის გამოძახება არაფერს ასრულებს. კოდი პირველი `next()`-ით იწყება, ამიტომ ტანში არსებული შეცდომებიც მხოლოდ მაშინ ჩნდება.
:::

:::mistake[უსასრულო მიმდევრობის გაშლა]
`[...naturals()]` ან `Array.from(naturals())` პროგრამას ბლოკავს, სანამ მეხსიერება არ ამოიწურება. ჯერ მიმდევრობა შეზღუდე.
:::

:::mistake[yield callback-ის შიგნით]
`list.forEach((x) => { yield x; })` `SyntaxError`-ია, რადგან `yield` თავად generator ფუნქციას ეკუთვნის. გამოიყენე `for...of`.
:::

## პრაქტიკა {#practice}

::exercise{slug="iterators-range"}

::exercise{slug="iterators-predict-pause"}

::exercise{slug="iterators-fix-reuse"}

::exercise{slug="iterators-complete-generator"}

::exercise{slug="iterators-which-iterable"}

::exercise{slug="iterators-take"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
