---
title: მასივები
summary: მასივი ბევრ მნიშვნელობას თანმიმდევრობით ინახავს ერთი სახელით. ამ გაკვეთილში ისწავლი მასივის წაკითხვასა და შეცვლას, მეთოდებს, რომლებიც ციკლების უმეტესობას ცვლის, და განსხვავებას მასივის შეცვლასა და ახლის შექმნას შორის.
objectives:
  - მასივის შექმნა, ელემენტების წაკითხვა და მნიშვნელობების დამატება ან წაშლა
  - map-ის, filter-ის, find-ისა და reduce-ის გამოყენება ყველა ციკლის ხელით წერის ნაცვლად
  - იმის გარჩევა, რომელი მეთოდი ცვლის საწყის მასივს და რომელი აბრუნებს ახალს
  - მასივის ასლის შექმნა და რიცხვების სწორად დახარისხება
---

## რატომ გვჭირდება მასივები {#why}

პროგრამა იშვიათად მუშაობს ერთადერთ მნიშვნელობასთან. კალათაში პროდუქტებია, ჩატში შეტყობინებები, ძებნა კი შედეგების სიას აბრუნებს. **მასივი** (array) დალაგებული სიაა, რომელიც ნებისმიერი რაოდენობის მნიშვნელობას ერთი სახელით ინახავს. ამიტომ ერთი და იგივე კოდი სამ ელემენტზეც მუშაობს და სამ ათასზეც.

:::beginner
მასივი კვადრატულ ფრჩხილებში იწერება, მნიშვნელობები კი მძიმით გამოიყოფა. თითოეულ მნიშვნელობას **ელემენტი** ჰქვია. ყველა ელემენტს აქვს პოზიცია, ანუ **ინდექსი**, და დათვლა 0-დან იწყება.

```js title="shopping.js" runnable
const list = ["bread", "milk", "tea"];

console.log(list[0]); // bread
console.log(list[2]); // tea
console.log(list.length); // 3
```

პირველი ელემენტის ინდექსი 0-ია, ამიტომ ბოლოსი `length - 1` არის. არარსებული ინდექსის წაკითხვა შეცდომას არ იწვევს და `undefined`-ს იძლევა.

ელემენტის ბოლოში დასამატებლად გამოიყენე `push`, ბოლო ელემენტის წასაშლელად კი `pop`:

```js runnable
const queue = ["Nino"];
queue.push("Giorgi");
queue.push("Ana");
console.log(queue.length); // 3

const last = queue.pop();
console.log(last); // Ana
console.log(queue.length); // 2
```

მასივი `const`-ით გამოვაცხადეთ და მაინც შეიცვალა. `const` სახელს `queue` იცავს და არა მასივის შიგთავსს.
:::

:::deep

## მასივი ობიექტია {#objects}

მასივი ობიექტია, რომლის property-ების გასაღებები ინდექსებია. მას აქვს განსაკუთრებული property `length`, რომელიც ყოველთვის უდიდეს ინდექსზე მეტია. ცვლადში ამ ობიექტზე მიმართვა (reference) ინახება. როცა მასივს სხვა ცვლადს ანიჭებ, მიმართვა კოპირდება და არა ელემენტები.

```js runnable
const original = [1, 2, 3];
const same = original;
const copy = [...original];

same.push(4);

console.log(original.length); // 4
console.log(copy.length); // 3
console.log(original === same); // true
console.log([1] === [1]); // false
```

Spread სინტაქსი `[...original]` **ზედაპირულ** (shallow) ასლს ქმნის. ელემენტები კოპირდება, მაგრამ თუ ელემენტი თავად ობიექტია, ორივე მასივი ერთსა და იმავე ობიექტს მიმართავს. `structuredClone(original)` ჩვეულებრივი მონაცემების ღრმა ასლს ქმნის.

## გავრცელებული ოპერაციების ფასი {#cost}

ბოლოში დამატება და წაშლა (`push`, `pop`) მასივის ზომაზე არ არის დამოკიდებული. დასაწყისში დამატება და წაშლა (`unshift`, `shift`) ყველა დანარჩენ ელემენტს ახალ პოზიციაზე გადაიტანს, ამიტომ რაც უფრო დიდია მასივი, მით მეტ დროს მოითხოვს. `includes` და `indexOf` ელემენტებს სათითაოდ ამოწმებს. თუ ერთსა და იმავე დიდ კოლექციაში ბევრჯერ ეძებ, `Set` უკეთესი არჩევანია.

## ცარიელი პოზიციები {#holes}

ბოლოდან შორს ჩაწერა ცარიელ პოზიციებს (holes) ქმნის. `forEach` და `map` მათ ტოვებს, `for...of` კი `undefined`-ად კითხულობს. ეცადე, ასეთი პოზიციები არ შექმნა.

```js runnable
const sparse = ["a"];
sparse[3] = "d";

console.log(sparse.length); // 4
console.log(1 in sparse); // false
console.log(sparse.filter(() => true).length); // 2
```
:::

## წაკითხვა და ძებნა {#reading}

| კოდი                     | შედეგი                                                    |
| ------------------------ | --------------------------------------------------------- |
| `list[i]`                | ელემენტი `i` ინდექსზე                                     |
| `list.at(-1)`            | ბოლო ელემენტი                                             |
| `list.includes(value)`   | `true`, თუ მნიშვნელობა მასივშია                           |
| `list.indexOf(value)`    | მნიშვნელობის ინდექსი ან `-1`                              |
| `list.find(test)`        | პირველი ელემენტი, რომელიც პირობას აკმაყოფილებს, ან `undefined` |
| `list.some(test)`        | `true`, თუ ერთი ელემენტი მაინც აკმაყოფილებს პირობას       |
| `list.every(test)`       | `true`, თუ ყველა ელემენტი აკმაყოფილებს პირობას            |
| `list.slice(start, end)` | ახალი მასივი საწყისის ნაწილით                             |
| `list.join(text)`        | ერთი სტრიქონი, სადაც ელემენტებს შორის ტექსტია             |

## მეთოდები, რომლებიც ფუნქციას იღებს {#callbacks}

მასივის ბევრი მეთოდი პატარა ფუნქციას იღებს და მას თითოეული ელემენტისთვის ერთხელ იძახებს. ჩვეულებრივ მას ისრით, მოკლე ფორმით წერენ: `(n) => n * 2` ნიშნავს "აიღე `n` და დააბრუნე `n * 2`".

`map` ყველა ელემენტს გარდაქმნის და იმავე სიგრძის ახალ მასივს ქმნის. `filter` ქმნის ახალ მასივს მხოლოდ იმ ელემენტებით, რომლებიც პირობას აკმაყოფილებს.

```js runnable
const prices = [10, 25, 40];

const withDelivery = prices.map((price) => price + 5);
const cheap = prices.filter((price) => price < 30);

console.log(withDelivery.join(", ")); // 15, 30, 45
console.log(cheap.join(", ")); // 10, 25
console.log(prices.length); // 3
```

მათი ჯაჭვად გადაბმა შეიძლება, რადგან თითოეული მასივს აბრუნებს:

```js runnable
const people = [
  { name: "Ana", age: 17 },
  { name: "Luka", age: 24 },
  { name: "Mariam", age: 31 },
];

const adults = people.filter((person) => person.age >= 18).map((person) => person.name);

console.log(adults.join(", ")); // Luka, Mariam
```

`reduce` ყველა ელემენტს ერთ მნიშვნელობად აერთიანებს. მისი ფუნქცია იღებს აქამდე დაგროვილ შედეგს და მომდევნო ელემენტს. `reduce`-ის მეორე არგუმენტი, აქ `0`, საწყისი მნიშვნელობაა.

```js runnable
const amounts = [12, 30, 8];
const total = amounts.reduce((sum, amount) => sum + amount, 0);

console.log(total); // 50
```

საწყისი მნიშვნელობა ყოველთვის გადაეცი. მის გარეშე ცარიელ მასივზე `reduce` `TypeError`-ს იწვევს.

## შეცვლა თუ ახლის შექმნა {#mutation}

ზოგი მეთოდი იმ მასივს ცვლის, რომელზეც გამოიძახე. სხვები მას ხელს არ ახლებს და ახალს აბრუნებს. მათი არევა შეცდომების ერთ-ერთი ყველაზე ხშირი მიზეზია.

| ცვლის საწყისს                     | აბრუნებს ახალ მასივს                  |
| --------------------------------- | ------------------------------------- |
| `push`, `pop`, `shift`, `unshift` | `concat`, `slice`, `[...list, value]` |
| `splice`                          | `filter`, `toSpliced`                 |
| `sort`, `reverse`                 | `toSorted`, `toReversed`              |
| `list[i] = value`                 | `map`, `with(i, value)`               |

თუ ფუნქციამ მასივი სხვისგან მიიღო, ნუ შეცვლის მას. დააბრუნე ახალი მასივი, რომ გამომძახებელს მოულოდნელობა არ შეხვდეს.

## დახარისხება {#sorting}

არგუმენტის გარეშე `sort` ელემენტებს ტექსტად აქცევს და ასო-ასო ადარებს. რიცხვებისთვის ეს არასწორ თანმიმდევრობას იძლევა. გადაეცი ფუნქცია, რომელიც უარყოფით რიცხვს აბრუნებს, როცა პირველი `a` უნდა იყოს, და დადებითს, როცა პირველი `b` უნდა იყოს.

```js runnable
const numbers = [10, 9, 1];

console.log([...numbers].sort().join(", ")); // 1, 10, 9
console.log([...numbers].sort((a, b) => a - b).join(", ")); // 1, 9, 10
console.log(numbers.join(", ")); // 10, 9, 1
```

`sort` მასივს ცვლის, ამიტომ მაგალითი ასლებს ახარისხებს და `numbers` თანმიმდევრობას ინარჩუნებს.

## რეალური გამოყენება {#uses}

```js title="search.js" runnable
const products = [
  { name: "Green tea", price: 12, inStock: true },
  { name: "Black tea", price: 9, inStock: true },
  { name: "Tea pot", price: 45, inStock: false },
  { name: "Coffee", price: 18, inStock: true },
];

const results = products
  .filter((product) => product.inStock)
  .filter((product) => product.name.toLowerCase().includes("tea"))
  .sort((a, b) => a.price - b.price)
  .map((product) => `${product.name} (${product.price})`);

console.log(results.join(", ")); // Black tea (9), Green tea (12)
```

თითოეულ ნაბიჯს ერთი დანიშნულება აქვს და წინადადებასავით იკითხება. `sort`-ის გამოძახება აქ უსაფრთხოა, რადგან `filter`-მა ახალი მასივი უკვე შექმნა.

## ხშირი შეცდომები {#mistakes}

:::mistake[მოლოდინი, რომ მინიჭება ასლს ქმნის]
`const backup = list;`-ის შემდეგ მასივი ისევ ერთია, უბრალოდ ორი სახელი აქვს. დაწერე `const backup = [...list];`.
:::

:::mistake[return-ის დავიწყება ფიგურულფრჩხილებიან ფუნქციაში]
`list.map((n) => { n * 2 })` აბრუნებს `undefined`-ებით სავსე მასივს. ფიგურული ფრჩხილების შემთხვევაში `return` აუცილებელია. მათ გარეშე მნიშვნელობა ავტომატურად ბრუნდება.
:::

:::mistake[map-ის გამოყენება მხოლოდ კოდის გასაშვებად]
`map` დაბრუნებული მნიშვნელობებისგან ახალ მასივს აწყობს. თუ ეს მასივი არ გჭირდება, გამოიყენე `for...of` ან `forEach`.
:::

:::mistake[push-ის შედეგის შენახვა]
`push` ახალ სიგრძეს აბრუნებს და არა მასივს. `const list2 = list.push(5)` `list2`-ში რიცხვს ჩაწერს.
:::

:::mistake[მასივის შემოწმება if (list)-ით]
ცარიელი მასივი truthy-ა. იმის გასაგებად, არის თუ არა მასში რამე, დაწერე `list.length > 0`.
:::

## პრაქტიკა {#practice}

::exercise{slug="arrays-affordable-names"}

::exercise{slug="arrays-predict-output"}

::exercise{slug="arrays-fix-mutation"}

::exercise{slug="arrays-complete-chain"}

::exercise{slug="arrays-which-mutate"}

::exercise{slug="arrays-average"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
