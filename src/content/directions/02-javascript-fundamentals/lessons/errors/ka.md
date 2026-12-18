---
title: შეცდომები და try/catch
summary: შეცდომა გეუბნება, რა წავიდა არასწორად და სად. ამ გაკვეთილში ისწავლი შეცდომის შეტყობინების წაკითხვას, შეცდომების გავრცელებულ ტიპებს, წარუმატებლობის დამუშავებას try/catch-ით და საკუთარი შეცდომის გამოწვევას, როცა ფუნქცია თავის საქმეს ვერ ასრულებს.
objectives:
  - შეცდომის შეტყობინების წაკითხვა და იმ ხაზის პოვნა, რომელმაც ის გამოიწვია
  - SyntaxError-ის, ReferenceError-ის, TypeError-ისა და RangeError-ის ამოცნობა
  - მოსალოდნელი წარუმატებლობის დამუშავება try-ით, catch-ით და finally-ით
  - გასაგები შეცდომის გამოწვევა და იმის გადაწყვეტა, სად დამუშავდეს ის
---

## რატომ არის შეცდომები მნიშვნელოვანი {#why}

ყველა პროგრამა ხვდება სიტუაციას, რომელსაც თავს ვერ ართმევს: ფაილი არ არსებობს, სერვერი არ პასუხობს, მომხმარებელი რიცხვის ველში ასოებს წერს. შეცდომით JavaScript ამბობს: "აქედან ვეღარ ვაგრძელებ". თუ შეცდომების წაკითხვას ისწავლი, ბაგებს უფრო სწრაფად გაასწორებ. თუ მათ დამუშავებას ისწავლი, ერთი პატარა წარუმატებლობა მთელ პროგრამას აღარ გააჩერებს.

:::beginner
როცა რაღაც არასწორად მიდის, JavaScript ჩერდება და კონსოლში შეტყობინებას აჩვენებს. შეტყობინებას სამი სასარგებლო ნაწილი აქვს:

```text
TypeError: Cannot read properties of undefined (reading 'name')
    at showUser (app.js:12:20)
    at start (app.js:3:3)
```

- **ტიპი**, `TypeError`, ამბობს, რა სახის პრობლემაა.
- **აღწერა** ამბობს, რა მოხდა. აქ პროგრამამ სცადა `name`-ის წაკითხვა იქიდან, რაც `undefined`-ია.
- **ადგილი**, `app.js:12:20`, გვიჩვენებს ფაილს, ხაზსა და სვეტს. ძებნა იქიდან დაიწყე.

ქვედა ხაზები აჩვენებს, რომელმა ფუნქციამ რომელი გამოიძახა. ყველაზე ახალი ზემოთ წერია.

შეგიძლია JavaScript-ს უთხრა, რა გააკეთოს, თუ რომელიმე ნაწილი ვერ შესრულდა. სარისკო კოდი `try`-ში ჩაწერე, რეაგირება კი `catch`-ში:

```js title="settings.js" runnable
const text = "this is not JSON";

try {
  const settings = JSON.parse(text);
  console.log(settings.theme);
} catch (error) {
  console.log("Using the default settings"); // Using the default settings
}

console.log("The program continues"); // The program continues
```

თუ `try`-ის შიგნით რომელიმე ხაზი ვერ შესრულდა, `try` ბლოკის დანარჩენი ნაწილი გამოტოვებულია და `catch` სრულდება. `try`-ის გარეშე პროგრამა `JSON.parse`-ზე გაჩერდებოდა და ბოლო ხაზი აღარ შესრულდებოდა.
:::

:::deep

## როგორ მოძრაობს exception {#propagation}

`throw` მიმდინარე ფუნქციას მაშინვე ასრულებს. თუ ფუნქციას გარს `try` არ აკრავს, exception გამომძახებელთან გადადის, შემდეგ მის გამომძახებელთან და ასე გრძელდება, სანამ `catch` არ მოიძებნება. ამას **propagation** ჰქვია, ფუნქციების ამ გზით დატოვებას კი stack unwinding. თუ exception-ს ვერავინ იჭერს, ბრაუზერი მას კონსოლში აჩვენებს და მიმდინარე task სრულდება. Node.js-ში ნაგულისხმევად მთელი პროცესი სრულდება.

```js runnable
function readPrice(text) {
  const price = Number(text);
  if (Number.isNaN(price)) {
    throw new TypeError("Price must be a number");
  }
  return price;
}

function total(texts) {
  let sum = 0;
  for (const text of texts) {
    sum += readPrice(text);
  }
  return sum;
}

try {
  console.log(total(["10", "x", "5"]));
} catch (error) {
  console.log(`${error.name} - ${error.message}`); // TypeError - Price must be a number
}
```

`total`-მა წარუმატებლობის შესახებ არაფერი იცის. Exception მასში გაივლის და მიდის იქ, სადაც გადაწყვეტილების მიღება შეუძლიათ.

## დაამუშავე მოსალოდნელი, დანარჩენი გაუშვი {#rethrow}

`catch` ბლოკი თავისი `try`-ის ყველა exception-ს იღებს, მათ შორის შენივე ბეჭდვითი შეცდომით გამოწვეულს. შეამოწმე შეცდომის სახე და, თუ ის არ არის, რასაც ელოდი, ხელახლა გამოიწვიე. პარამეტრი `cause` საწყის შეცდომას ინახავს, როცა მას უფრო გასაგებით ცვლი.

```js runnable
function loadSettings(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error("The settings file is damaged", { cause: error });
    }
    throw error;
  }
}

try {
  loadSettings("{");
} catch (error) {
  console.log(error.message); // The settings file is damaged
  console.log(error.cause.name); // SyntaxError
}
```

## finally ყოველთვის სრულდება {#finally}

`finally` ბლოკი `try`-ისა და `catch`-ის შემდეგ სრულდება, მაშინაც კი, თუ მათში `return` წერია ან შეცდომა ხელახლა გამოიწვიეს. გამოიყენე ის დასალაგებლად. `finally`-ში `return` ნუ ჩაწერ, რადგან ის შედეგს ცვლის ან exception-ს მალავს.

```js runnable
function work() {
  try {
    return "result";
  } finally {
    console.log("cleaning up"); // cleaning up
  }
}

console.log(work()); // result
```
:::

## შეცდომების გავრცელებული ტიპები {#types}

| ტიპი             | ტიპური მიზეზი                                                        |
| ---------------- | -------------------------------------------------------------------- |
| `SyntaxError`    | კოდის წაკითხვა შეუძლებელია: აკლია ფრჩხილი ან ბრჭყალი                 |
| `ReferenceError` | სახელი არ არსებობს, ხშირად ბეჭდვითი შეცდომის გამო                    |
| `TypeError`      | მნიშვნელობას არასწორი ტიპი აქვს, მაგალითად გამოიძახე ის, რაც ფუნქცია არ არის |
| `RangeError`     | მნიშვნელობა დასაშვებ დიაპაზონს სცდება                                |

შენს ფაილში არსებული `SyntaxError` ნებისმიერი ხაზის შესრულებამდე აღმოჩნდება, ამიტომ იმავე ფაილის `try` მას ვერ დაიჭერს. დანარჩენები პროგრამის მუშაობისას ჩნდება.

```js runnable
const checks = [
  () => missingName,
  () => null.length,
  () => (5).toFixed(200),
  () => JSON.parse("{"),
];

for (const check of checks) {
  try {
    check();
  } catch (error) {
    console.log(error.name); // ReferenceError, then TypeError, then RangeError, then SyntaxError
  }
}
```

## საკუთარი შეცდომის გამოწვევა {#throw}

ფუნქციამ, რომელმაც შეუძლებელი მონაცემი მიიღო, ეს მაშინვე უნდა თქვას. არასწორი რიცხვის დაბრუნება შეცდომას პროგრამაში გაავრცელებდა და ის სადმე სხვაგან გამოჩნდებოდა, მიზეზისგან შორს.

```js runnable
function divide(a, b) {
  if (b === 0) {
    throw new RangeError("Cannot divide by zero");
  }
  return a / b;
}

console.log(divide(10, 4)); // 2.5

try {
  divide(1, 0);
} catch (error) {
  console.log(error.message); // Cannot divide by zero
}
```

ყოველთვის `Error` ობიექტი გამოიწვიე და არა უბრალო ტექსტი. მხოლოდ `Error` ინახავს ადგილს, სადაც შეიქმნა.

## როდის არ გვჭირდება try/catch {#when-not}

ბევრი წარუმატებლობის თავიდან აცილება უბრალო შემოწმებით შეიძლება, შემოწმება კი უფრო ადვილად იკითხება:

```js runnable
const user = { name: "Ana" };

console.log(user.address?.city); // undefined
console.log(user.address?.city ?? "No city"); // No city
```

`?.` არის **optional chaining**. თუ მის წინ მდგომი მნიშვნელობა `null` ან `undefined`-ია, ის ჩერდება და `TypeError`-ის ნაცვლად `undefined`-ს იძლევა.

`try`/`catch` გამოიყენე იქ, სადაც წინასწარი შემოწმება შეუძლებელია: გარედან მიღებული ტექსტის გარჩევისას, ფაილების კითხვისას და ქსელური მოთხოვნებისას. ჩვეულებრივი შემთხვევებისთვის, მაგალითად ცარიელი ველისთვის, პირობა გამოიყენე.

## რეალური გამოყენება {#uses}

```js title="cart-storage.js" runnable
function loadCart(text) {
  if (!text) {
    return []; // nothing saved yet: an ordinary case
  }
  try {
    const cart = JSON.parse(text);
    return Array.isArray(cart) ? cart : [];
  } catch {
    return []; // damaged data: start with an empty cart
  }
}

console.log(loadCart("").length); // 0
console.log(loadCart('["tea","mug"]').length); // 2
console.log(loadCart("{broken").length); // 0
```

შენახული მონაცემი შეიძლება არ არსებობდეს, დაზიანებული იყოს ან სხვა სტრუქტურა ჰქონდეს. ფუნქცია სამივე შემთხვევას ამუშავებს და მაღაზიის დანარჩენი ნაწილი ყოველთვის მასივს იღებს. `catch` პარამეტრის გარეშეც იწერება, როცა თავად შეცდომა არ გჭირდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ცარიელი catch ბლოკი]
`catch {}` ყველა პრობლემას მალავს, შენს ბაგებსაც. `console.error(error)`-ით მაინც აჩვენე შეცდომა, თუ მისი უგულებელყოფა შენი შეგნებული გადაწყვეტილება არ არის, რომელიც კომენტარში ახსენი.
:::

:::mistake[ზედმეტად ბევრი კოდი try-ში]
თუ `try` ბლოკში ოცი ხაზია, ვეღარ გაიგებ, რომელი ვერ შესრულდა. შიგნით მხოლოდ სარისკო ნაბიჯი დატოვე.
:::

:::mistake[მოლოდინი, რომ try/catch მოგვიანებით გაჩენილ შეცდომას დაიჭერს]
`setTimeout`-ისთვის გადაცემული callback `try` ბლოკის დასრულების შემდეგ სრულდება, ამიტომ მისი შეცდომები არ იჭირება. `try` თავად callback-ში ჩაწერე.
:::

:::mistake[პირველი შეცდომის უგულებელყოფა]
ერთი შეცდომა ხშირად რამდენიმე სხვას იწვევს. კონსოლში პირველი შეტყობინებით დაიწყე და არა ბოლოთი.
:::

## პრაქტიკა {#practice}

::exercise{slug="errors-safe-parse"}

::exercise{slug="errors-predict-order"}

::exercise{slug="errors-fix-hidden"}

::exercise{slug="errors-complete-throw"}

::exercise{slug="errors-choose-check"}

::exercise{slug="errors-validate-age"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
