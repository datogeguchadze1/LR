---
title: Interfaces and Inheritance
summary: Write code that works with things it does not know yet. You will describe abilities with interfaces, share code between related classes through inheritance, and learn when to use which.
objectives:
  - Define an interface and implement it in several classes
  - Derive classes and override methods
  - Use abstract classes for shared code
  - Decide between interface, inheritance and composition
---

## Why describe abilities {#why}

A shop sends its order confirmations by e-mail. Later, text messages are added, then a messenger. If the code for orders knows every kind of message, it has to be changed each time. It would be better if it only said: "I need something that can send a message." An **interface** describes exactly such an ability, and any class can offer it.

:::beginner
An interface lists what a class must be able to do. It contains no code, only names, parameters and results:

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

The colon in `class Square(...) : IShape` means: this class fulfils the interface. The names of interfaces begin with `I`.

The loop does not know which shape it has in front of it. It only knows that there is a method `Area`. Each object executes its own version. A circle could be added without changing the loop.
:::

:::deep

## How the right method is found {#dispatch}

Every object knows its class. When a `virtual` method or a method of an interface is called, the runtime looks in a table of this class to see which version applies. The type of the **variable** decides which members you may call, and the type of the **object** decides what is executed. This is called **polymorphism**.

With `new` instead of `override`, a method hides the inherited one. Then the type of the variable decides, which is almost never what you want:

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

## Replaceable without surprises {#liskov}

Wherever the base class is expected, a derived class must work too. If a class `ReadOnlyList` inherits from `List` and raises an exception on `Add`, it breaks this promise. Such a class should not be derived from `List`.

## Closed classes: sealed {#sealed}

`sealed` in front of a class forbids deriving from it. This is a sensible default for classes that were not designed for it, and it gives the compiler room for faster calls.

## Extending interfaces later {#default-methods}

If a method is added to an interface, all classes that implement it have to follow. With a default implementation, that is not necessary. In your own small projects, you rarely need this. Libraries use it so as not to break the code of others.
:::

## What the compiler checks {#contract}

If a class promises an interface but does not fulfil it, the program does not compile:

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

`'Circle' does not implement interface member 'IShape.Name'`. As you can see, interfaces may demand properties as well.

A class can implement several interfaces, separated by commas. Many are already part of .NET. `IComparable<T>`, for example, says how objects are sorted:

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

`CompareTo` returns a negative number if the object comes before the other one, 0 if both are equal, and otherwise a positive number.

## Inheritance {#inheritance}

If classes do not only have the same abilities but also the same code, one can be derived from the other. The derived class has everything that the base class has, and adds its own:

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

- `: Employee(name, salary)` names the base class and passes the values to its constructor.
- `virtual` allows derived classes to replace the method, and `override` does so.
- `base.MonthlyPay()` calls the original version.

A class can have only **one** base class, but any number of interfaces.

## Abstract classes {#abstract}

An `abstract` class is a half-finished base class. It contains shared code, leaves gaps, and cannot be created with `new`:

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

`protected` means: visible in this class and in derived classes, but not from outside. The frame stands in `Build` only once, and each report fills in only its own part.

## Which one? {#choosing}

- **Interface**: different things should be usable in the same way. This is the most frequent case.
- **Abstract class**: closely related classes share code and a fixed procedure.
- **Composition**: a class **has** another one as a property. An order has a customer, but it is not a customer.

Test it with a sentence: "A manager **is an** employee" sounds right. "A shopping basket is a list" sounds right only at first glance, because a basket should not offer everything that a list can do. If in doubt, choose composition and interfaces. Deep hierarchies of classes are hard to change.

:::note[Coming from JavaScript]
- JavaScript has no interfaces. A TypeScript interface describes the form of any object. In C#, a class must name the interface explicitly.
- `extends` and `implements` are both written as a colon. The base class comes first, then the interfaces.
- Methods can be overridden only if they are marked `virtual` or `abstract`, and you have to write `override`.
- `super.method()` is `base.Method()`.
:::

## In a real program {#uses}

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

`OrderService` knows only interfaces. In a test, it gets a `MemoryLog`, and in the finished program a class that writes to a file. This idea leads to dependency injection, which has its own lesson.

## Common mistakes {#mistakes}

:::mistake[Forgetting override]
Without `override`, the method hides the inherited one. The compiler warns with CS0114. Do not ignore it.
:::

:::mistake[Inheriting to save typing]
If two classes merely happen to have the same property, they are not related. Inheritance ties them together for a long time.
:::

:::mistake[An interface for every class]
An interface with a single implementation that nobody ever replaces is only an additional file. Introduce it when a second one appears or a test needs it.
:::

:::mistake[Asking for the type]
Long chains of `if (shape is Square)` show that a method is missing in the interface. Let the object decide itself.
:::

## Practice {#practice}

::exercise{slug="cs-notifiers"}

::exercise{slug="cs-predict-override"}

::exercise{slug="cs-fix-discounts"}

::exercise{slug="cs-choose-relation"}

::exercise{slug="cs-export-formats"}

## Check your knowledge {#check}

::knowledge-check
