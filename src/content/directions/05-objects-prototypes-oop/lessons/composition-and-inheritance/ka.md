---
title: მემკვიდრეობითობა და კომპოზიცია
summary: არსებული ქცევისგან ახალი ობიექტის აწყობის ორი გზა არსებობს. მემკვიდრეობითობა ამბობს, რომ რაღაც სხვა რამის განსაკუთრებული სახეა. კომპოზიცია ობიექტს სხვა ობიექტებს აძლევს სამუშაოდ. ამ გაკვეთილში ორივეს ნახავ და ისწავლი სწორ არჩევანს.
objectives:
  - კლასის გაფართოება extends-ითა და super-ით
  - მეთოდის გადაფარვა და პოლიმორფიზმის გამოყენება გრძელი პირობების ნაცვლად
  - ობიექტის ნაწილებისგან აწყობა კომპოზიციით
  - იმის გადაწყვეტა, კავშირი "არის" თუ "აქვს"
---

## რატომ არის ეს მნიშვნელოვანი {#why}

როგორც კი ორ კლასს საერთო უჩნდება, ჩნდება კითხვა, სად უნდა იყოს ეს საერთო ნაწილი. ნაჩქარევი პასუხის გამოსწორება მოგვიანებით რთულია, რადგან მასზე სხვა კოდი ხდება დამოკიდებული. ამ გაკვეთილის ორივე ხერხი გამეორებას გვაცილებს. ისინი იმით განსხვავდება, რამდენად მჭიდროდ აკავშირებს ნაწილებს.

:::beginner
**მემკვიდრეობითობა** (inheritance) ქმნის კლასს, რომელიც სხვისგან ყველაფერს იღებს და რაღაცას უმატებს. ახალ კლასს **ქვეკლასი** (subclass) ჰქვია, მეორეს კი **მშობელი კლასი**:

```js runnable
class Animal {
  constructor(name) {
    this.name = name;
  }

  move() {
    return `${this.name} moves`;
  }
}

class Bird extends Animal {
  sing() {
    return `${this.name} sings`;
  }
}

const robin = new Bird("Robin");
console.log(robin.move()); // Robin moves
console.log(robin.sing()); // Robin sings
```

`Bird`-ს არც საკუთარი `move` აქვს და არც საკუთარი constructor. ორივე `Animal`-ისგან მოდის.

**კომპოზიცია** (composition) სხვა გზით მიდის. ობიექტი სხვა ობიექტებს იღებს და იყენებს, როგორც მანქანა, რომელშიც ძრავაა:

```js runnable
class Engine {
  start() {
    return "engine running";
  }
}

class Car {
  constructor(engine) {
    this.engine = engine;
  }

  drive() {
    return `Car: ${this.engine.start()}`;
  }
}

console.log(new Car(new Engine()).drive()); // Car: engine running
```

არჩევაში მარტივი ტესტი გეხმარება. წინადადება ხმამაღლა თქვი: "ჩიტი **არის** ცხოველი" მემკვიდრეობითობას უხდება. "მანქანას **აქვს** ძრავა" კომპოზიციას უხდება.
:::

:::deep

## ორი ჯაჭვი {#two-chains}

`extends` ორ ბმულს ქმნის. `Bird.prototype`-ის prototype ხდება `Animal.prototype`, ამიტომ instance-ები მემკვიდრეობით მიღებულ მეთოდებს პოულობს. თავად `Bird`-ის prototype ხდება `Animal`, ამიტომ static მეთოდებიც მემკვიდრეობით გადადის.

```js runnable
class Animal {
  static create(name) {
    return new this(name);
  }
  constructor(name) {
    this.name = name;
  }
}
class Bird extends Animal {}

console.log(Object.getPrototypeOf(Bird.prototype) === Animal.prototype); // true
console.log(Object.getPrototypeOf(Bird) === Animal); // true
console.log(Bird.create("Robin") instanceof Bird); // true
```

Static მეთოდში `this` წერტილის წინ მდგომი კლასია. სწორედ ამიტომ ქმნის `Bird.create` ჩიტს.

## ვინ ქმნის ობიექტს {#creation}

ქვეკლასში ობიექტი არ არსებობს, სანამ `super()` არ დაბრუნდება, რადგან მას მშობელი კლასი ქმნის. უფრო ადრე `this`-ის გამოყენება `ReferenceError`-ს იწვევს. ქვეკლასის ველები უშუალოდ `super()`-ის შემდეგ ემატება. ამ თანმიმდევრობას შედეგი აქვს:

```js runnable
class Base {
  constructor() {
    this.info = this.describe();
  }
  describe() {
    return "base";
  }
}

class Derived extends Base {
  label = "derived";
  describe() {
    return `label is ${this.label}`;
  }
}

console.log(new Derived().info); // label is undefined
```

მშობლის constructor გადაფარულ მეთოდს მაშინ იძახებს, როცა ველი `label` ჯერ არ არსებობს. მოერიდე constructor-ში ისეთი მეთოდის გამოძახებას, რომელიც ქვეკლასმა შეიძლება გადაფაროს.

## ჩაშენებული კლასების გაფართოება {#built-ins}

`extends Error`, `extends Array` და `extends Map` მუშაობს, რადგან განსაკუთრებულ ობიექტს ჩაშენებული constructor ქმნის. `Array`-ს ქვეკლასზე ისეთი მეთოდები, როგორიცაა `map`, ქვეკლასის instance-ს აბრუნებს, რაც შეიძლება მოულოდნელი იყოს. პრაქტიკაში გავრცელებული მხოლოდ `Error`-ის გაფართოებაა.
:::

## super {#super}

Constructor-ში `super(...)` მშობელი კლასის constructor-ს იძახებს, `super.method()` კი მეთოდის მშობლისეულ ვერსიას:

```js title="employee.js" runnable
class Employee {
  constructor(name, salary) {
    this.name = name;
    this.salary = salary;
  }

  describe() {
    return `${this.name} earns ${this.salary}`;
  }
}

class Manager extends Employee {
  constructor(name, salary, team) {
    super(name, salary);
    this.team = team;
  }

  describe() {
    return `${super.describe()} and leads ${this.team.length} people`;
  }
}

const boss = new Manager("Nino", 5000, ["Ana", "Luka"]);
console.log(boss.describe()); // Nino earns 5000 and leads 2 people
```

თუ ქვეკლასს constructor აქვს, მან `super` `this`-ის გამოყენებამდე უნდა გამოიძახოს. თუ არ აქვს, არგუმენტები ავტომატურად გადაეცემა.

## პოლიმორფიზმი {#polymorphism}

სხვადასხვა კლასს ერთსა და იმავე გამოძახებაზე თავისებურად შეუძლია პასუხი. გამომძახებელმა კოდმა არ უნდა იცოდეს, რომელ კლასთან აქვს საქმე:

```js runnable
class Circle {
  constructor(radius) {
    this.radius = radius;
  }
  area() {
    return Math.PI * this.radius ** 2;
  }
}

class Square {
  constructor(side) {
    this.side = side;
  }
  area() {
    return this.side ** 2;
  }
}

const shapes = [new Circle(1), new Square(2)];
const total = shapes.reduce((sum, shape) => sum + shape.area(), 0);
console.log(total.toFixed(2)); // 7.14
```

პოლიმორფიზმის გარეშე აქ იქნებოდა `if (shape.type === "circle")`, რომელიც ყოველ ახალ ფიგურასთან ერთად უნდა გაზრდილიყო. შენიშნე, რომ ამ ორ კლასს საერთო მშობელი არ ჰყავს. JavaScript-ში საკმარისია, რომ ორივეს მეთოდი `area` ჰქონდეს.

## სად ქმნის მემკვიდრეობითობა პრობლემას {#problems}

წარმოიდგინე კლასი `Bird` მეთოდით `fly`. შემდეგ ჩნდება პინგვინი. ის ჩიტია, მაგრამ ვერ დაფრინავს, ამიტომ `fly`-ს შეცდომით ფარავ. მერე მოდის ღამურა და თვითმფრინავი, რომლებიც დაფრინავენ, მაგრამ ჩიტები არ არიან.

ქვეკლასი ყოველთვის **ყველაფერს** იღებს და მშობლის შიდა მოწყობაზეა მიბმული. ზემოთ გაკეთებულმა ცვლილებამ შეიძლება შორს, ქვემოთ მდგომი კლასები გააფუჭოს. ამიტომ ღრმა იერარქიის შეცვლა რთულია.

კომპოზიცია მხოლოდ იმას იღებს, რაც საჭიროა:

```js title="abilities.js" runnable
const canFly = (state) => ({
  fly: () => `${state.name} flies`,
});
const canSwim = (state) => ({
  swim: () => `${state.name} swims`,
});

function createDuck(name) {
  const state = { name };
  return { ...canFly(state), ...canSwim(state) };
}

function createPenguin(name) {
  const state = { name };
  return { ...canSwim(state) };
}

console.log(createDuck("Donna").fly()); // Donna flies
console.log(createPenguin("Pingu").swim()); // Pingu swims
console.log("fly" in createPenguin("Pingu")); // false
```

## როგორ ავირჩიოთ {#choice}

| მემკვიდრეობითობა, როცა                                   | კომპოზიცია, როცა                                        |
| -------------------------------------------------------- | ------------------------------------------------------- |
| ქვეკლასი ნამდვილად მშობლის განსაკუთრებული შემთხვევაა     | ობიექტი რაღაცას იყენებს ან მისგან შედგება               |
| მას ყველგან შეუძლია მშობლის ჩანაცვლება                   | შესაძლებლობები სხვადასხვანაირად ერთიანდება              |
| იერარქიას ერთი ან ორი დონე აქვს                          | ნაწილები შესაცვლელი უნდა იყოს, მაგალითად ტესტებში       |
| ამას framework მოითხოვს, როგორც custom element-ებთან     | დარწმუნებული არ ხარ                                     |

მარცხენა სვეტის მეორე ხაზს **ლისკოვის ჩანაცვლების პრინციპი** ჰქვია. თუ კოდი, რომელიც მშობელს ელოდება, ქვეკლასთან ფუჭდება, მემკვიდრეობითობა არასწორი ხელსაწყოა.

## რეალური გამოყენება {#uses}

მშობელი კლასი, რომლის გაფართოებაც ღირს, არის `Error`. საკუთარი ტიპის შეცდომები გამომძახებელს ზუსტი რეაგირების საშუალებას აძლევს:

```js title="errors.js" runnable
class ValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

function checkAge(age) {
  if (age < 18) throw new ValidationError("age", "Must be 18 or older");
  return true;
}

try {
  checkAge(15);
} catch (error) {
  if (error instanceof ValidationError) {
    console.log(`${error.field} - ${error.message}`); // age - Must be 18 or older
  }
}
```

`ValidationError` ყველანაირად შეცდომაა, ამიტომ stack trace აქვს და `catch`-თან ისევე მუშაობს, როგორც ყველა სხვა.

## ხშირი შეცდომები {#mistakes}

:::mistake[this-ის გამოყენება super-მდე]
ქვეკლასის constructor-ში `super(...)` პირველი უნდა იყოს. სხვა შემთხვევაში `ReferenceError`-ს მიიღებ.
:::

:::mistake[მემკვიდრეობითობა მხოლოდ კოდის ხელახლა გამოსაყენებლად]
კლასი `Invoice extends PdfWriter` ყველა ინვოისს ჩამწერის ყველა მეთოდს აძლევს. ინვოისი ჩამწერი არ არის. ჩამწერი ნაწილად გადაეცი.
:::

:::mistake[მშობლის ქცევის დაკარგვა]
გადაფარული მეთოდი საწყისს მთლიანად ცვლის. თუ ორივე უნდა შესრულდეს, გამოიძახე `super.method()`.
:::

:::mistake[ნაწილების კლასის შიგნით შექმნა]
Constructor-ში დაწერილი `this.engine = new Engine()` ნაწილს სამუდამოდ აფიქსირებს. თუ მას არგუმენტად მიიღებ, მისი შეცვლა შესაძლებელი გახდება, კლასის ტესტირება კი ადვილი.
:::

## პრაქტიკა {#practice}

::exercise{slug="inheritance-shapes"}

::exercise{slug="inheritance-predict-super"}

::exercise{slug="inheritance-fix-constructor"}

::exercise{slug="inheritance-complete-error"}

::exercise{slug="inheritance-is-or-has"}

::exercise{slug="inheritance-validators"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
