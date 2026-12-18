---
title: CommonJS და თავსებადობა
summary: სანამ JavaScript-ს საკუთარი მოდულები ექნებოდა, Node.js-მა require და module.exports მოიგონა. მათ მილიონობით პაკეტი დღემდე იყენებს. ამ გაკვეთილში ნახავ, როგორ მუშაობს CommonJS, რით განსხვავდება ES მოდულებისგან და რა ქნა, როცა ორივე ერთმანეთს ხვდება.
objectives:
  - CommonJS მოდულების წაკითხვა და დაწერა
  - იმის ახსნა, როგორ პოულობს და ინახავს require მოდულს
  - Node.js-ისთვის იმის მითითება, რომელი სახის მოდულია ფაილი
  - ორივე სისტემის შერევისას გაჩენილი ტიპური შეცდომების გასწორება
---

## რატომ ხვდები მას დღემდე {#why}

"require is not defined" ან "Cannot use import statement outside a module": ამ ორი შეტყობინებიდან ერთ-ერთს ადრე თუ გვიან ყველა ნახავს. ისინი იმიტომ ჩნდება, რომ JavaScript-ს ორი მოდულური სისტემა აქვს. ახალი კოდი `import`-ს იყენებს. ძველი პაკეტები, კონფიგურაციის ფაილები და ინტერნეტში ნაპოვნი პასუხები კი `require`-ს. მისი დაწერა აღარ გჭირდება, წაკითხვა კი უნდა შეგეძლოს.

:::beginner
წარმოიდგინე ორი ქვეყანა სხვადასხვა როზეტით. დენი ორივეში ერთნაირია, მაგრამ ჩანგლები ერთმანეთს არ ერგება. უფრო ახალი სტანდარტი ES მოდულებია, ძველი კი **CommonJS**.

ერთი და იგივე ორივეში:

```js title="price.js (ES module)"
export function withTax(price) {
  return price * 1.18;
}
```

```js title="price.js (CommonJS)"
function withTax(price) {
  return price * 1.18;
}

module.exports = { withTax };
```

და გამოყენება:

```js
import { withTax } from "./price.js"; // ES module
const { withTax } = require("./price"); // CommonJS
```

`module.exports` ჩვეულებრივი ობიექტია. რასაც მასში ჩადებ, იმას მიიღებენ სხვები. `require` კი ჩვეულებრივი ფუნქციაა, რომელიც ამ ობიექტს აბრუნებს.
:::

:::deep

## ფუნქცია ყოველი ფაილის გარშემო {#wrapper}

CommonJS-ს ახალი სინტაქსი არ სჭირდება. გაშვებამდე Node.js თითოეულ ფაილს ფუნქციაში ახვევს:

```js
(function (exports, require, module, __filename, __dirname) {
  // your code
});
```

აქედან მოდის `require` და `__dirname` და ამიტომ არ ხდება ცვლადები გლობალური. ES მოდულებში ისინი არ არსებობს. მათ ნაცვლად არის `import.meta.dirname` და `import.meta.filename`.

## მნიშვნელობები კავშირის ნაცვლად {#copies}

`const { count } = require("./counter")` მიმდინარე მნიშვნელობას ახალ ცვლადში აკოპირებს. თუ მოდული `count`-ს მოგვიანებით შეცვლის, ამას ვერ შეამჩნევ. ES მოდულებში კავშირი ცოცხალი რჩება. `require` სინქრონულად ეშვება იმ მომენტში, როცა კოდი მასთან მივა, ამიტომ ის პირობაშიც შეიძლება იდგეს და ციკლშიც. ამის გამო დამოკიდებულებების წინასწარ საიმედოდ გაგება შეუძლებელია და tree shaking-იც შესაბამისად სუსტია.

## ორმაგი ეგზემპლარები {#dual-package}

ზოგი პაკეტი ორივე ვერსიას გვაწვდის. თუ შენი პროგრამის ერთი ნაწილი CommonJS ვერსიას ტვირთავს, მეორე კი ES-ს, ორივე გვერდიგვერდ არსებობს. ამ დროს `instanceof` აღარ მუშაობს და საერთო მდგომარეობა ორმაგდება. ამას **dual package hazard** ჰქვია.
:::

## როგორ მუშაობს require {#require}

`require("./price")`-ის გამოძახებისას ოთხი რამ ხდება:

1. **მოძებნა**: ტექსტი ფაილის სრულ მისამართად იქცევა. `./price` შეიძლება ნიშნავდეს `price.js`-ს, `price.json`-ს ან `price/index.js`-ს.
2. **Cache-ის ნახვა**: თუ ფაილი უკვე ჩატვირთულია, შედეგი იქიდან მოდის.
3. **გაშვება**: სხვა შემთხვევაში ფაილი სრულდება ცარიელი `module.exports`-ით.
4. **დაბრუნება**: შედეგია `module.exports`.

არსი რამდენიმე ხაზში ეტევა:

```js title="mini-require.js" runnable
const files = {
  "./price": (module) => {
    console.log("running price"); // running price
    module.exports = { tax: 0.18 };
  },
};
const cache = {};

function miniRequire(path) {
  if (cache[path]) return cache[path].exports;
  const module = (cache[path] = { exports: {} });
  files[path](module);
  return module.exports;
}

const first = miniRequire("./price");
const second = miniRequire("./price");
console.log(first === second); // true
```

მოდული მხოლოდ ერთხელ ეშვება და ორივე ერთსა და იმავე ობიექტს იღებს.

## exports მხოლოდ შემოკლებაა {#exports-shortcut}

თავიდან `exports` იმავე ობიექტზე მიუთითებს, რაზეც `module.exports`. ამიტომ მასში რამის დამატება შეგიძლია. მაგრამ თუ ახალ მნიშვნელობას მიანიჭებ, კავშირი წყდება:

```js title="shortcut.js" runnable
function load(code) {
  const module = { exports: {} };
  code(module, module.exports);
  return module.exports;
}

const good = load((module, exports) => {
  exports.name = "tea"; // adds to the shared object
});
const bad = load((module, exports) => {
  exports = { name: "tea" }; // only changes the local variable
});

console.log(good.name); // tea
console.log(bad.name); // undefined
```

თუ მთელი ობიექტის შეცვლა გინდა, დაწერე `module.exports = ...`.

## რომელი სახისაა ფაილი? {#which-kind}

| გაფართოება     | მნიშვნელობა Node.js-ში                                          |
| -------------- | --------------------------------------------------------------- |
| `.mjs`         | ყოველთვის ES მოდული                                             |
| `.cjs`         | ყოველთვის CommonJS                                              |
| `.js`          | უახლოესი `package.json`-ის `"type"`-ზეა დამოკიდებული            |

`"type": "module"`-ის შემთხვევაში ყველა `.js` ფაილი ES მოდულია, `"commonjs"`-ის შემთხვევაში კი CommonJS. ახალ პროექტში ეს ველი ცხადად მიუთითე, რომ არავის მოუწიოს გამოცნობა.

## ორივეს ერთად გამოყენება {#interop}

**CommonJS ES მოდულში**: ჩვეულებრივი import-ით მუშაობს. `module.exports` default export ხდება:

```js
import legacy from "old-package"; // always works
import { helper } from "old-package"; // often works, if Node.js can recognise the names
```

**ES მოდული CommonJS-ში**: Node.js-ის ახლანდელ ვერსიებში `require` მუშაობს, თუ მოდულს top-level `await` არ აქვს. ძველ ვერსიებში დინამიკური ფორმა გჭირდება, რომელიც ყველგან მუშაობს:

```js
async function main() {
  const { default: chalk } = await import("chalk");
}
```

## შეტყობინებების წაკითხვა {#messages}

| შეტყობინება                                     | მნიშვნელობა და გამოსავალი                                                     |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `Cannot use import statement outside a module`  | ფაილი CommonJS-ად ითვლება. მიუთითე `"type": "module"` ან გამოიყენე `.mjs`     |
| `require is not defined`                        | ფაილი ES მოდულია. გამოიყენე `import` ან დაარქვი `.cjs`                        |
| `does not provide an export named 'x'`          | დააიმპორტე default და `x` შემდეგ მისგან აიღე                                  |
| `ERR_REQUIRE_ESM`                               | Node.js-ის ძველი ვერსია. გამოიყენე `await import(...)` ან განაახლე            |

## ხშირი შეცდომები {#mistakes}

:::mistake[ორივე სისტემის ერთ ფაილში შერევა]
`import` და `module.exports` ერთად არ მუშაობს. თითო ფაილში ერთი აირჩიე.
:::

:::mistake[exports-ის შეცვლა]
`exports = function () {}` არაფერს აექსპორტებს. გამოიყენე `module.exports = ...`.
:::

:::mistake[.default-ის დავიწყება]
`const chart = await import("./chart.js")` მოდულის ობიექტს აბრუნებს. Default export არის `chart.default`-ში.
:::

:::mistake[ახალი კოდის CommonJS-ით წერა]
ES მოდულები სტანდარტია ბრაუზერებში, Node.js-სა და ყველა თანამედროვე ხელსაწყოში. CommonJS მხოლოდ იქ გამოიყენე, სადაც ძველი პროექტი მოითხოვს.
:::

## პრაქტიკა {#practice}

::exercise{slug="commonjs-build-require"}

::exercise{slug="commonjs-predict-cache"}

::exercise{slug="commonjs-fix-exports"}

::exercise{slug="commonjs-complete-translation"}

::exercise{slug="commonjs-or-esm"}

::exercise{slug="commonjs-default-helper"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
