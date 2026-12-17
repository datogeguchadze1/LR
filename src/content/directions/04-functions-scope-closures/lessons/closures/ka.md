---
title: Closure-ები
summary: Closure არის ფუნქცია იმ გარემოსთან ერთად, რომელშიც ის შეიქმნა. Closure-ის წყალობით ფუნქციას შეუძლია ჰქონდეს პირადი მდგომარეობა, შექმნას სპეციალიზებული ფუნქციები და ახსოვდეს კონტექსტი მაშინაც, როცა გარე ფუნქციამ მუშაობა დიდი ხნის წინ დაასრულა.
objectives:
  - ახსნა, რა არის closure, ლექსიკური გარემოსა (lexical environment) და scope chain-ის ტერმინებით
  - წინასწარ განსაზღვრა, რომელ მნიშვნელობებს ხედავს closure, მათ შორის var-ით და let-ით დაწერილ ციკლებში
  - closure-ის გამოყენება პირადი მდგომარეობისთვის, function factory-ებისა და memoization-ისთვის
  - იმის ამოცნობა, როდის აკავებს closure მეხსიერებას და როგორ ავიცილოთ თავიდან memory leak
---

## რატომ არის closure მნიშვნელოვანი {#why}

თითქმის ყველა სერიოზული JavaScript პროგრამა closure-ს ეყრდნობა, ხშირად ისე, რომ ამას სახელსაც არ არქმევენ. Event handler, რომელსაც ახსოვს, რომელ ელემენტს ეკუთვნის, React-ის hook-ები, debounce და throttle დამხმარე ფუნქციები, მოდულის პირადი ცვლადები და middleware-ების ჯაჭვი სწორედ იმიტომ მუშაობს, რომ ფუნქცია ინარჩუნებს წვდომას იმ ცვლადებზე, რომლებიც მის დაწერის ადგილას იყო ხელმისაწვდომი.

:::beginner
წარმოიდგინე, რომ ფუნქციას ზურგზე პატარა ჩანთა აქვს. როცა ფუნქციას სხვა ფუნქციის შიგნით ქმნი, JavaScript ამ ჩანთაში დებს მიმართვას (reference) გარშემო არსებულ ცვლადებზე. შიდა ფუნქცია სადაც არ უნდა მოხვდეს მოგვიანებით, მას ყოველთვის შეუძლია ჩანთის გახსნა და ამ ცვლადების გამოყენება.

```js title="greeter.js" runnable
function makeGreeter(greeting) {
  // `greeting` lives in makeGreeter's scope
  return function greet(name) {
    return `${greeting}, ${name}!`;
  };
}

const sayHello = makeGreeter("Hello");
const sayHi = makeGreeter("Hi");

console.log(sayHello("Ada")); // Hello, Ada!
console.log(sayHi("Linus")); // Hi, Linus!
```

როცა `sayHello("Ada")` გამოიძახება, `makeGreeter` უკვე დასრულებულია, მაგრამ `greet`-მა მაინც იცის `greeting`. `makeGreeter`-ის ყოველი გამოძახება ახალ, დამოუკიდებელ ჩანთას ქმნის, ამიტომ `sayHello`-სა და `sayHi`-ს სხვადასხვა მისალმება ახსოვთ.

მთავარი სიტყვა აქ არის **reference**: ჩანთაში არ ინახება მნიშვნელობის ასლი იმ მომენტისთვის, როცა ფუნქცია შეიქმნა. მასში თავად ცვლადია. თუ ცვლადი მოგვიანებით შეიცვლება, closure ახალ მნიშვნელობას დაინახავს.

```js runnable
function makeCounter() {
  let count = 0;
  return function increment() {
    count += 1;
    return count;
  };
}

const next = makeCounter();
console.log(next()); // 1
console.log(next()); // 2
console.log(next()); // 3
```

`makeCounter`-ის გარეთ ვერავინ წაიკითხავს ან შეცვლის `count`-ს პირდაპირ. მასთან შეხება მხოლოდ `next`-ის გავლით შეიძლება. ასე გვაძლევს closure პირად მდგომარეობას (private state).
:::

:::deep

## ლექსიკური გარემო {#lexical-environments}

სპეციფიკაცია scope-ს **Environment Record**-ებით აღწერს. ყოველ ჯერზე, როცა კოდი შედის ფუნქციის გამოძახებაში, `let`/`const`-იან ბლოკში, მოდულში ან გლობალურ scope-ში, ძრავი ქმნის Environment Record-ს, რომელიც იდენტიფიკატორებს binding-ებთან აკავშირებს. თითოეულ record-ს აქვს `[[OuterEnv]]` მიმართვა იმ კოდის record-ზე, რომელიც მას _საწყის ტექსტში_ გარს აკრავს. `[[OuterEnv]]` ბმულების ჯაჭვი არის **scope chain**.

როცა ფუნქციის ობიექტი იქმნება, `OrdinaryFunctionCreate` მიმდინარე გარემოს ინახავს ფუნქციის შიდა `[[Environment]]` slot-ში. როცა ფუნქციას მოგვიანებით გამოიძახებენ, ახალი ფუნქციის Environment Record იღებს `[[OuterEnv]] = F.[[Environment]]`. ეს ერთი მინიჭება არის closure-ის მთელი მექანიზმი: ფუნქციის შიგნით სახელის ძებნა მიდის მისი საკუთარი record-იდან იმ record-მდე, სადაც ფუნქცია _განისაზღვრა_, და არა იქამდე, სადაც ის _გამოიძახეს_.

```js runnable
const label = "global";

function outer() {
  const label = "outer";
  return function inner() {
    return label;
  };
}

function caller(fn) {
  const label = "caller";
  return fn();
}

console.log(caller(outer())); // "outer": lexical, not dynamic, scope
```

::visualization{id="closures"}

## კონკრეტულად რას იჭერს closure {#what-is-captured}

Closure იჭერს **binding**-ებს და არა მნიშვნელობებს. ერთსა და იმავე გამოძახებაში შექმნილი ორი ფუნქცია ერთ Environment Record-ს იზიარებს, ამიტომ ერთი მეორის ცვლილებებს ხედავს:

```js runnable
function makeAccount(initial) {
  let balance = initial;
  return {
    deposit(amount) {
      balance += amount;
    },
    getBalance() {
      return balance;
    },
  };
}

const account = makeAccount(100);
account.deposit(50);
console.log(account.getBalance()); // 150, both methods share `balance`
```

ძრავები ამას ოპტიმიზაციას უკეთებენ. V8 parse-ის დროს აანალიზებს თითოეულ ფუნქციას და heap-ზე გამოყოფილ _Context_ ობიექტში მხოლოდ იმ ცვლადებს ათავსებს, რომლებსაც შიდა ფუნქციები იყენებენ. დანარჩენი ლოკალური ცვლადები რეგისტრებში ან stack-ზე რჩება და გამოძახების დასრულებისას ქრება. პრაქტიკაში closure ცოცხლად ინახავს თავისი scope chain-ის context ობიექტებს, ხოლო ისინი შეიცავს ყველა იმ ცვლადს, რომელსაც ამ scope-ის _რომელიმე_ შიდა ფუნქცია იყენებს.

## Closure-ები ციკლებში {#loops}

`var` ფუნქციის scope-ს ეკუთვნის, ამიტომ `var`-იან ციკლს აქვს ერთი binding, რომელსაც ყველა იტერაცია იზიარებს. `for`-ის თავში `let` ყოველ იტერაციაზე ახალ binding-ს ქმნის (ES2015, სპეციფიკაციაში `CreatePerIterationEnvironment`).

```js runnable
const withVar = [];
for (var i = 0; i < 3; i++) {
  withVar.push(() => i);
}
console.log(withVar.map((f) => f())); // [3, 3, 3]

const withLet = [];
for (let j = 0; j < 3; j++) {
  withLet.push(() => j);
}
console.log(withLet.map((f) => f())); // [0, 1, 2]
```

## მეხსიერება და სიცოცხლის ხანგრძლივობა {#memory}

Context ობიექტი მისაწვდომი რჩება მანამ, სანამ მისაწვდომია მასზე closure-ის მქონე ერთი ფუნქცია მაინც. ეს სწორი ქცევაა, მაგრამ შეიძლება მოსალოდნელზე მეტი შეინახოს:

```js
function attachLogger(element) {
  const hugeReport = buildReport(); // several MB
  const summary = hugeReport.summary;

  element.addEventListener("click", () => {
    console.log(summary);
  });
}
```

აქ მხოლოდ `summary` გამოიყენება, ამიტომ ძრავები, რომლებიც context-ს მხოლოდ გამოყენებული ცვლადებისთვის ქმნიან, გამოძახების შემდეგ `hugeReport`-ს გაათავისუფლებენ. რისკი ჩნდება მაშინ, როცა იმავე scope-ის სხვა შიდა ფუნქცია დიდ ობიექტს მიმართავს: მაშინ ის საერთო context-ში რჩება მანამ, სანამ click handler ცოცხალია. პრაქტიკული წესები:

- გრძელვადიანი callback-ის შექმნამდე საჭირო მონაცემი პატარა ცვლადში გადაიტანე.
- მფლობელის გაქრობისას წაშალე event listener-ები, გაასუფთავე interval-ები და გააუქმე subscription-ები, თორემ closure და ყველაფერი, რასაც ის აკავებს, მისაწვდომი დარჩება.
- როცა მეხსიერება იზრდება, გამოიყენე DevTools-ის heap snapshot და retainers პანელში შეხედე _(closure)_ და _Context_ ჩანაწერებს.
  :::

## რეალური გამოყენება {#uses}

| Pattern                             | რას ინახავს closure                                        |
| ----------------------------------- | ---------------------------------------------------------- |
| პირადი მდგომარეობა (module pattern) | ცვლადებს, რომლებიც გარედან არ უნდა იყოს მისაწვდომი         |
| Function factory                    | კონფიგურაციას, მაგალითად base URL-ს ან მამრავლს            |
| Partial application                 | წინასწარ მიწოდებულ არგუმენტებს, მაგ. `const add5 = add(5)` |
| Event handler                       | ელემენტს, ინდექსს ან id-ს, რომელსაც handler ეკუთვნის       |
| Memoization                         | გამოძახებებს შორის გაზიარებულ cache-ს                      |
| Debounce და throttle                | მომლოდინე timer-ის id-ს და ბოლო გამოძახების დროს           |

```js title="memoize.js" runnable
function memoize(fn) {
  const cache = new Map();
  return function memoized(arg) {
    if (cache.has(arg)) return cache.get(arg);
    const result = fn(arg);
    cache.set(arg, result);
    return result;
  };
}

const slowSquare = (n) => {
  for (let i = 0; i < 1e6; i++); // simulate work
  return n * n;
};

const fastSquare = memoize(slowSquare);
console.log(fastSquare(12)); // computed
console.log(fastSquare(12)); // from cache
```

## ხშირი შეცდომები {#mistakes}

:::mistake[მნიშვნელობის "ფოტოს" მოლოდინი]
Closure ცვლადს მაშინ კითხულობს, როცა თვითონ სრულდება, და არა მაშინ, როცა შეიქმნა. თუ ცვლადი შექმნასა და გამოძახებას შორის შეიცვალა, closure ბოლო მნიშვნელობას დაინახავს.
:::

:::mistake[var-ის გამოყენება callback-იან ციკლებში]
ყველა callback ერთ `var` binding-ს იზიარებს და მის საბოლოო მნიშვნელობას ხედავს. გამოიყენე `let` (ან `const` `for...of`-ში), რომ ყოველ იტერაციას საკუთარი binding ჰქონდეს.
:::

:::mistake[Closure-ების ზედმეტად შექმნა "ცხელ" ციკლებში]
Performance-ისთვის კრიტიკული ციკლის ყოველ იტერაციაზე ახალი ფუნქციის შექმნა ობიექტებსა და context record-ებს გამოყოფს. თუ ფუნქციას იტერაციის მონაცემები არ სჭირდება, ციკლის გარეთ გაიტანე.
:::

:::mistake[გრძელვადიანი callback-ების გაუთავისუფლებლობა]
Listener, interval ან subscription ცოცხლად ინახავს თავის closure-ს და ყველაფერს, რასაც closure მიმართავს, სანამ მას არ წაშლი.
:::

## პრაქტიკა {#practice}

::exercise{slug="closures-make-counter"}

::exercise{slug="closures-loop-output"}

::exercise{slug="closures-fix-loop"}

::exercise{slug="closures-what-is-captured"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
