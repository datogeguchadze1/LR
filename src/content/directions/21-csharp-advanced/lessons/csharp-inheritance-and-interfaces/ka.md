---
title: ინტერფეისები და მემკვიდრეობა
summary: დაწერე კოდი, რომელიც იმასთანაც მუშაობს, რასაც ჯერ არ იცნობს. შესაძლებლობებს ინტერფეისებით აღწერ, მონათესავე კლასებს კოდს მემკვიდრეობით გაუზიარებ და ისწავლი, როდის რომელი გამოიყენო.
objectives:
  - ინტერფეისის აღწერა და მისი იმპლემენტაცია რამდენიმე კლასში
  - კლასების მემკვიდრეობით შექმნა და მეთოდების გადაფარვა
  - აბსტრაქტული კლასების გამოყენება საერთო კოდისთვის
  - ინტერფეისს, მემკვიდრეობასა და კომპოზიციას შორის არჩევანი
---

## რატომ უნდა აღვწეროთ შესაძლებლობები {#why}

მაღაზია შეკვეთის დადასტურებას ელფოსტით აგზავნის. შემდეგ SMS-ები ემატება, მერე მესენჯერი. თუ შეკვეთების კოდი შეტყობინების ყველა სახეობას იცნობს, მისი შეცვლა ყოველ ჯერზე მოგიწევს. უკეთესია, მან მხოლოდ თქვას: "მჭირდება რაღაც, რასაც შეტყობინების გაგზავნა შეუძლია." **ინტერფეისი** სწორედ ასეთ შესაძლებლობას აღწერს და მისი შეთავაზება ნებისმიერ კლასს შეუძლია.

:::beginner
ინტერფეისი ჩამოთვლის, რა უნდა შეეძლოს კლასს. მასში კოდი არ არის, მხოლოდ სახელები, პარამეტრები და შედეგები:

```csharp title="interface.cs" runnable
IShape[] shapes = [new Square(3), new Rectangle(2, 5)];

foreach (IShape shape in shapes)
{
    Console.WriteLine(shape.Area());
}

interface IShape
{
    double Area();
}

class Square(double side) : IShape
{
    public double Area() => side * side;
}

class Rectangle(double width, double height) : IShape
{
    public double Area() => width * height;
}
```

ორწერტილი `class Square(...) : IShape`-ში ნიშნავს: ეს კლასი ინტერფეისს ასრულებს. ინტერფეისების სახელები `I`-თი იწყება.

ციკლმა არ იცის, რომელი ფიგურა აქვს წინ. მან მხოლოდ ის იცის, რომ არსებობს მეთოდი `Area`. ყოველი ობიექტი საკუთარ ვერსიას ასრულებს. წრის დამატება ციკლის შეუცვლელად შეიძლებოდა.
:::

:::deep

## როგორ მოიძებნება სწორი მეთოდი {#dispatch}

ყოველმა ობიექტმა იცის თავისი კლასი. როცა `virtual` მეთოდს ან ინტერფეისის მეთოდს იძახებ, runtime ამ კლასის ცხრილში ნახულობს, რომელი ვერსია მოქმედებს. **ცვლადის** ტიპი წყვეტს, რომელი წევრების გამოძახება შეგიძლია, **ობიექტის** ტიპი კი იმას, რა შესრულდება. ამას **პოლიმორფიზმი** ჰქვია.

თუ `override`-ის ნაცვლად `new` წერია, მეთოდი მემკვიდრეობით მიღებულს მალავს. მაშინ ცვლადის ტიპი წყვეტს, რაც თითქმის არასდროს გინდა:

```csharp runnable
Animal animal = new Cat();
Console.WriteLine(animal.Sound()); // meow
Console.WriteLine(animal.Name()); // animal

class Animal
{
    public virtual string Sound() => "...";
    public string Name() => "animal";
}

class Cat : Animal
{
    public override string Sound() => "meow";
    public new string Name() => "cat";
}
```

## ჩანაცვლება სიურპრიზების გარეშე {#liskov}

სადაც საბაზო კლასს ელიან, იქ მემკვიდრე კლასმაც უნდა იმუშაოს. თუ კლასი `ReadOnlyList` `List`-ის მემკვიდრეა და `Add`-ზე გამონაკლისს იწვევს, ამ პირობას არღვევს. ასეთი კლასი `List`-ის მემკვიდრე არ უნდა იყოს.

## დახურული კლასები: sealed {#sealed}

კლასის წინ `sealed` კრძალავს მისგან მემკვიდრეობას. ეს გონივრული არჩევანია კლასებისთვის, რომლებიც ამისთვის არ შექმნილა, და კომპილატორს უფრო სწრაფი გამოძახებების საშუალებას აძლევს.

## ინტერფეისის მოგვიანებით გაფართოება {#default-methods}

თუ ინტერფეისს მეთოდი ემატება, ყველა მის შემსრულებელ კლასსაც მოუწევს დამატება. ნაგულისხმევი იმპლემენტაციით ეს საჭირო აღარ არის. საკუთარ პატარა პროექტებში ეს იშვიათად გჭირდება. ბიბლიოთეკები იმისთვის იყენებს, რომ სხვების კოდი არ გაფუჭდეს.
:::

## რას ამოწმებს კომპილატორი {#contract}

თუ კლასი ინტერფეისს გვპირდება, მაგრამ არ ასრულებს, პროგრამა არ კომპილირდება:

```csharp title="missing-member.cs" runnable
Console.WriteLine("Start");

interface IShape
{
    double Area();
    string Name { get; }
}

class Circle(double radius) : IShape // error
{
    public double Area() => Math.PI * radius * radius;
}
```

`'Circle' does not implement interface member 'IShape.Name'`. როგორც ხედავ, ინტერფეისს თვისებების მოთხოვნაც შეუძლია.

კლასს რამდენიმე ინტერფეისის შესრულება შეუძლია, მძიმით გამოყოფილის. ბევრი უკვე .NET-ის ნაწილია. მაგალითად, `IComparable<T>` ამბობს, როგორ დახარისხდეს ობიექტები:

```csharp title="comparable.cs" runnable
List<Version> versions = [new(2, 1), new(1, 9), new(2, 0)];
versions.Sort();
Console.WriteLine(string.Join(", ", versions)); // 1.9, 2.0, 2.1

class Version(int major, int minor) : IComparable<Version>
{
    private readonly int _major = major;
    private readonly int _minor = minor;

    public int CompareTo(Version? other)
    {
        if (other is null)
        {
            return 1;
        }
        int byMajor = _major.CompareTo(other._major);
        return byMajor != 0 ? byMajor : _minor.CompareTo(other._minor);
    }

    public override string ToString() => $"{_major}.{_minor}";
}
```

`CompareTo` უარყოფით რიცხვს აბრუნებს, თუ ობიექტი მეორეზე წინ დგას, 0-ს, თუ ორივე ტოლია, სხვა შემთხვევაში კი დადებით რიცხვს.

## მემკვიდრეობა {#inheritance}

თუ კლასებს მხოლოდ ერთნაირი შესაძლებლობები კი არა, ერთნაირი კოდიც აქვს, ერთი მეორისგან შეიძლება წარმოიშვას. მემკვიდრე კლასს ყველაფერი აქვს, რაც საბაზოს, და საკუთარსაც ამატებს:

```csharp title="inheritance.cs" runnable
var manager = new Manager("Nino", 3000m, 500m);
Console.WriteLine(manager.Name); // Nino
Console.WriteLine(manager.MonthlyPay()); // 3500

Employee employee = new Employee("Luka", 2000m);
Console.WriteLine(employee.MonthlyPay()); // 2000

class Employee(string name, decimal salary)
{
    public string Name { get; } = name;

    public virtual decimal MonthlyPay() => salary;
}

class Manager(string name, decimal salary, decimal bonus) : Employee(name, salary)
{
    public override decimal MonthlyPay() => base.MonthlyPay() + bonus;
}
```

- `: Employee(name, salary)` საბაზო კლასს ასახელებს და მნიშვნელობებს მის კონსტრუქტორს გადასცემს.
- `virtual` მემკვიდრე კლასებს მეთოდის შეცვლის უფლებას აძლევს, `override` კი ცვლის.
- `base.MonthlyPay()` თავდაპირველ ვერსიას იძახებს.

კლასს მხოლოდ **ერთი** საბაზო კლასი შეიძლება ჰქონდეს, ინტერფეისები კი რამდენიც გინდა.

## აბსტრაქტული კლასები {#abstract}

`abstract` კლასი ნახევრად მზა საბაზო კლასია. ის საერთო კოდს შეიცავს, ადგილებს ცარიელს ტოვებს და `new`-თი ვერ შეიქმნება:

```csharp title="abstract.cs" runnable
Report report = new SalesReport();
Console.WriteLine(report.Build());

abstract class Report
{
    public string Build() => $"== {Title} ==\n{Body()}\n-- end --";

    protected abstract string Title { get; }
    protected abstract string Body();
}

class SalesReport : Report
{
    protected override string Title => "Sales";
    protected override string Body() => "42 orders";
}
```

`protected` ნიშნავს: ჩანს ამ კლასსა და მემკვიდრე კლასებში, მაგრამ არა გარედან. ჩარჩო `Build`-ში მხოლოდ ერთხელ წერია, ყოველი ანგარიში კი მხოლოდ თავის ნაწილს ავსებს.

## რომელი ავირჩიოთ? {#choosing}

- **ინტერფეისი**: სხვადასხვა რამის გამოყენება ერთნაირად უნდა შეიძლებოდეს. ეს ყველაზე ხშირი შემთხვევაა.
- **აბსტრაქტული კლასი**: ახლო ნათესავი კლასები კოდსა და ფიქსირებულ პროცედურას იზიარებს.
- **კომპოზიცია**: კლასს მეორე კლასი თვისებად **აქვს**. შეკვეთას მომხმარებელი აქვს, მაგრამ თავად მომხმარებელი არ არის.

წინადადებით შეამოწმე: "მენეჯერი თანამშრომელი **არის**" სწორად ჟღერს. "კალათა სია არის" მხოლოდ ერთი შეხედვით ჟღერს სწორად, რადგან კალათამ ყველაფერი არ უნდა შემოგთავაზოს, რაც სიას შეუძლია. თუ ეჭვი გაქვს, აირჩიე კომპოზიცია და ინტერფეისები. კლასების ღრმა იერარქიის შეცვლა ძნელია.

:::note[თუ JavaScript იცი]
- JavaScript-ში ინტერფეისები არ არის. TypeScript-ის ინტერფეისი ნებისმიერი ობიექტის ფორმას აღწერს. C#-ში კლასმა ინტერფეისი ცხადად უნდა დაასახელოს.
- `extends` და `implements` ორივე ორწერტილით იწერება. ჯერ საბაზო კლასია, შემდეგ ინტერფეისები.
- მეთოდის გადაფარვა მხოლოდ მაშინ შეიძლება, თუ ის `virtual`-ით ან `abstract`-ით არის მონიშნული, და `override` აუცილებლად უნდა დაწერო.
- `super.method()` არის `base.Method()`.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="orders.cs" runnable
var log = new MemoryLog();
var service = new OrderService([new EmailSender(), new SmsSender()], log);
service.Confirm("Nino", 42);

Console.WriteLine(log.Lines.Count); // 1

interface IMessageSender
{
    void Send(string to, string text);
}

interface ILog
{
    void Write(string line);
}

class EmailSender : IMessageSender
{
    public void Send(string to, string text) => Console.WriteLine($"E-mail to {to}: {text}");
}

class SmsSender : IMessageSender
{
    public void Send(string to, string text) => Console.WriteLine($"SMS to {to}: {text}");
}

class MemoryLog : ILog
{
    public List<string> Lines { get; } = [];

    public void Write(string line) => Lines.Add(line);
}

class OrderService(IEnumerable<IMessageSender> senders, ILog log)
{
    public void Confirm(string customer, int orderId)
    {
        foreach (IMessageSender sender in senders)
        {
            sender.Send(customer, $"Order {orderId} confirmed");
        }
        log.Write($"Order {orderId}: confirmation sent");
    }
}
```

`OrderService` მხოლოდ ინტერფეისებს იცნობს. ტესტში ის `MemoryLog`-ს იღებს, მზა პროგრამაში კი კლასს, რომელიც ფაილში წერს. ამ იდეას dependency injection-მდე მივყავართ, რომელსაც ცალკე გაკვეთილი აქვს.

## ხშირი შეცდომები {#mistakes}

:::mistake[override-ის დავიწყება]
`override`-ის გარეშე მეთოდი მემკვიდრეობით მიღებულს მალავს. კომპილატორი CS0114-ით გვაფრთხილებს. ყურადღება მიაქციე.
:::

:::mistake[მემკვიდრეობა ნაკლები წერისთვის]
თუ ორ კლასს უბრალოდ შემთხვევით აქვს ერთნაირი თვისება, ისინი ნათესავები არ არიან. მემკვიდრეობა მათ დიდი ხნით აკავშირებს.
:::

:::mistake[ინტერფეისი ყველა კლასისთვის]
ინტერფეისი ერთადერთი იმპლემენტაციით, რომელსაც არავინ შეცვლის, მხოლოდ ზედმეტი ფაილია. შემოიტანე, როცა მეორე გამოჩნდება ან ტესტს დასჭირდება.
:::

:::mistake[ტიპის გამოკითხვა]
`if (shape is Square)`-ის გრძელი ჯაჭვი აჩვენებს, რომ ინტერფეისს მეთოდი აკლია. გადაწყვეტილება თავად ობიექტს მიანდე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-notifiers"}

::exercise{slug="cs-predict-override"}

::exercise{slug="cs-fix-discounts"}

::exercise{slug="cs-choose-relation"}

::exercise{slug="cs-export-formats"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
