---
title: Higher-Order ფუნქციები
summary: Higher-order ფუნქცია სხვა ფუნქციას იღებს, აბრუნებს ან ორივეს აკეთებს. ამ გაკვეთილში ნახავ, როგორ მოაშორო მათი დახმარებით გამეორება, დაუმატო არსებულ ფუნქციას ლოდინი ან cache და ააწყო დიდი ფუნქცია პატარებისგან.
objectives:
  - higher-order ფუნქციის ამოცნობა და იმის ახსნა, რა შესაძლებლობებს იძლევა
  - ისეთი ფუნქციის დაწერა, რომელიც სპეციალიზებულ ფუნქციას ქმნის და აბრუნებს
  - ფუნქციის შეფუთვა, რომ ქცევა დაემატოს მის შეუცვლელად
  - partial application-ის, currying-ისა და კომპოზიციის გამოყენება იქ, სადაც სასარგებლოა
---

## რატომ არის ეს მნიშვნელოვანი {#why}

პროგრამებში არის გამეორება, რომლის დანახვაც რთულია. ათი ფუნქცია ერთმანეთისგან ერთი ხაზით განსხვავდება, ან ხუთ ადგილას ელოდები, სანამ მომხმარებელი კრეფას შეწყვეტს. ასეთ გამეორებას მხოლოდ ცვლადებით ვერ მოაშორებ, რადგან განსხვავებული ნაწილი მოქმედებაა. ფუნქციები, რომლებიც სხვა ფუნქციებთან მუშაობს, საშუალებას გაძლევს, უცვლელი ნაწილი ცვალებადისგან გამიჯნო.

:::beginner
JavaScript-ში ფუნქცია მნიშვნელობაა, როგორც რიცხვი ან ტექსტი. შეგიძლია ის სხვა ფუნქციას გადასცე, ფუნქციამ კი ფუნქცია დაგიბრუნოს. ფუნქციას, რომელიც ამათგან ერთ-ერთს მაინც აკეთებს, **higher-order ფუნქცია** ჰქვია.

პირველ სახეს უკვე იცნობ. `map` ფუნქციას იღებს და თავად წყვეტს, როდის გამოიძახოს:

```js runnable
const prices = [10, 20];
console.log(prices.map((price) => price * 2).join(", ")); // 20, 40
```

მეორე სახე ფუნქციებს ქმნის. წარმოიდგინე მანქანა, რომელიც მანქანებს აწყობს:

```js runnable
function multiplyBy(factor) {
  return (number) => number * factor;
}

const double = multiplyBy(2);
const triple = multiplyBy(3);

console.log(double(5)); // 10
console.log(triple(5)); // 15
```

`multiplyBy(2)` ჯერ არაფერს ამრავლებს. ის აბრუნებს ახალ ფუნქციას, რომელსაც `2` ახსოვს. ამ ფუნქციას სახელს არქმევ და რამდენჯერაც გინდა, იმდენჯერ იყენებ.
:::

:::deep

## Currying და partial application {#currying}

**Partial application** ფუნქციის ზოგიერთ არგუმენტს აფიქსირებს და დანარჩენისთვის ფუნქციას აბრუნებს. **Currying** რამდენიმეპარამეტრიან ფუნქციას ერთპარამეტრიანი ფუნქციების ჯაჭვად აქცევს.

```js runnable
const add = (a) => (b) => a + b;
console.log(add(2)(3)); // 5

function partial(fn, ...fixed) {
  return (...rest) => fn(...fixed, ...rest);
}

const log = (level, area, text) => `[${level}] ${area} - ${text}`;
const warn = partial(log, "warn");
console.log(warn("cart", "empty")); // [warn] cart - empty
```

ორივე closure-ს ეყრდნობა. პირველი ის პარამეტრი დაწერე, რომელიც ყველაზე იშვიათად იცვლება, რომ მის დაფიქსირებას აზრი ჰქონდეს. ზოგად `curry` ფუნქციას შეუძლია `fn.length`-ის, ანუ გამოცხადებული პარამეტრების რაოდენობის გამოყენება. გაითვალისწინე, რომ `length` არ ითვლის rest პარამეტრს და არც იმ პარამეტრებს, რომლებიც პირველი ნაგულისხმევმნიშვნელობიანიდან იწყება.

## this-ის შენარჩუნება შეფუთვისას {#wrappers-this}

მეთოდის შემფუთავმა ფუნქციამ `this` უნდა გადასცეს. გარე arrow ფუნქცია `this`-ს არასწორი ადგილიდან აიღებდა, ამიტომ ჩვეულებრივი ფუნქცია და `call` ან `apply` გამოიყენე:

```js runnable
function logged(fn) {
  return function (...args) {
    const result = fn.apply(this, args);
    return `${fn.name} -> ${result}`;
  };
}

const account = {
  balance: 50,
  withdraw: logged(function withdraw(amount) {
    this.balance -= amount;
    return this.balance;
  }),
};

console.log(account.withdraw(20)); // withdraw -> 30
```

## რა ღირს ეს {#cost}

Factory-ის ყოველი გამოძახება ახალ ფუნქციას ქმნის და მის closure-ს აცოცხლებს. ეს იშვიათად არის მნიშვნელოვანი, იდენტურობა კი ხშირად. ერთი factory-ის შექმნილი ორი ფუნქცია არასდროს არის ტოლი. ამიტომ კოდი, რომელიც ფუნქციებს ადარებს, მაგალითად `removeEventListener` ან React-ის dependency სიები, ყოველ ჯერზე ახალ მნიშვნელობას ხედავს.
:::

## ფუნქციის შეფუთვა {#wrapping}

შემფუთავი ფუნქციას იღებს და აბრუნებს ფუნქციას, რომელიც თითქმის ისევე იქცევა, ოღონდ რაღაც დამატებულია. საწყისი უცვლელი რჩება.

```js title="measure.js" runnable
function countCalls(fn) {
  function wrapped(...args) {
    wrapped.calls++;
    return fn(...args);
  }
  wrapped.calls = 0;
  return wrapped;
}

const max = countCalls(Math.max);
console.log(max(3, 8)); // 8
console.log(max(1, 2, 3)); // 3
console.log(max.calls); // 2
```

კარგ შემფუთავს სამი თვისება აქვს: `...args`-ით ყველა არგუმენტს გადასცემს, შედეგს აბრუნებს და შეცდომებს არ მალავს.

## Debounce და throttle {#timing}

საძიებო ველი ყოველ კლავიშზე event-ს უშვებს. სერვერისთვის ყოველ ჯერზე მიმართვა ფუჭი იქნებოდა. **Debounce** პაუზას ელოდება:

```js title="debounce.js"
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

const search = debounce((text) => console.log(`Searching for ${text}`), 300);
input.addEventListener("input", () => search(input.value));
```

ყოველი გამოძახება წინა ტაიმერს აუქმებს, ამიტომ სწრაფ სერიაში მხოლოდ ბოლო მოქმედებს. **Throttle** მსგავსი იდეაა: ფუნქცია დროის მონაკვეთში მაქსიმუმ ერთხელ გამოიძახება, მაგალითად გვერდის გადახვევისას.

| სიტუაცია                                  | რა გამოვიყენოთ |
| ----------------------------------------- | -------------- |
| ძებნა კრეფისას, ფორმის შენახვა            | Debounce       |
| გადახვევა, გადათრევა, ზომის შეცვლა        | Throttle       |

## კომპოზიცია {#composition}

პატარა ფუნქციები შეიძლება ისე გადააბა, რომ ერთის შედეგი მომდევნოს მონაცემი გახდეს:

```js title="slug.js" runnable
const pipe =
  (...steps) =>
  (value) =>
    steps.reduce((result, step) => step(result), value);

const trim = (text) => text.trim();
const lower = (text) => text.toLowerCase();
const dashes = (text) => text.replaceAll(" ", "-");

const createSlug = pipe(trim, lower, dashes);

console.log(createSlug("  Hello New World ")); // hello-new-world
```

`createSlug` ნაბიჯების სიასავით იკითხება. თითოეული ნაბიჯის ცალკე შემოწმება და სხვაგან გამოყენებაც შეიძლება.

## როდის ჯობია უბრალო ფუნქცია {#when-not}

ეს ხერხები ხელსაწყოებია და არა მიზანი. თუ ფუნქცია მხოლოდ ერთხელ გჭირდება, პირდაპირ დაწერე. ჯაჭვი `f(a)(b)(c)` არაფერს გიზოგავს, თუ სამივე მნიშვნელობა ერთდროულად არის ცნობილი, წაკითხვა და debugging კი უფრო რთულია.

Higher-order ფუნქციის კარგი ნიშანია, როცა ერთი და იგივე სტრუქტურა სამჯერ დაწერე და მასში მხოლოდ ერთი მოქმედება განსხვავდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[გამოძახება გადაცემის ნაცვლად]
`debounce(search(), 300)` `search`-ს მაშინვე უშვებს და მის შედეგს გადასცემს. გადაეცი თავად ფუნქცია: `debounce(search, 300)`.
:::

:::mistake[შემფუთავში შედეგის დავიწყება]
თუ შიდა ფუნქცია არ აკეთებს `return fn(...args)`-ს, ყველა შეფუთული ფუნქცია უცებ `undefined`-ს დააბრუნებს.
:::

:::mistake[Debounce-იანი ფუნქციის ყოველ event-ზე შექმნა]
`input.oninput = () => debounce(search, 300)()` ყოველ ჯერზე ახალ ტაიმერს ქმნის, ამიტომ არაფერი უქმდება. Debounce-იანი ფუნქცია ერთხელ, handler-ის გარეთ შექმენი.
:::

:::mistake[არასავალდებულოპარამეტრებიანი ფუნქციის map-ისთვის გადაცემა]
`["1", "2", "3"].map(parseInt)` იძლევა `[1, NaN, NaN]`-ს, რადგან `map` ინდექსსაც გადასცემს, `parseInt` კი მას თვლის სისტემის ფუძედ იღებს. დაწერე `map((text) => Number(text))`.
:::

## პრაქტიკა {#practice}

::exercise{slug="hof-pipe"}

::exercise{slug="hof-predict-factory"}

::exercise{slug="hof-fix-once"}

::exercise{slug="hof-complete-partial"}

::exercise{slug="hof-recognise"}

::exercise{slug="hof-debounce"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
