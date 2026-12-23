---
title: Classes and Objects
summary: Combine data with the methods that belong to it. You will design your own types with properties, constructors and methods, and protect them against values that make no sense.
objectives:
  - Define a class with properties and create objects
  - Set up objects with constructors and required properties
  - Add methods that work with the data of an object
  - Protect data with private set and checks
---

## Why classes {#why}

In the lesson on lists, the names and prices of the products stood in two separate lists. If one of them is sorted, nothing fits any more. Name and price belong together, and so does the rule that a price must not be negative. A **class** describes such a thing: which data it has and what it can do.

:::beginner
A class is a blueprint, and an **object** is a thing built from it. The pieces of data are called **properties**:

```csharp title="product.cs" runnable
var tea = new Product();
tea.Name = "tea";
tea.Price = 3.50m;

var cake = new Product { Name = "cake", Price = 7.25m };

Console.WriteLine($"{tea.Name}: {tea.Price}"); // tea: 3.50
Console.WriteLine($"{cake.Name}: {cake.Price}"); // cake: 7.25

class Product
{
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
}
```

`new` creates an object. Each object has its own values. `public` means that the property may be used from outside, and `{ get; set; }` that it can be read and written.

In a file with statements, classes stand **below** the statements.

A class can have methods as well. They work with the data of their object:

```csharp title="method.cs" runnable
var line = new OrderLine { Price = 3.50m, Quantity = 4 };
Console.WriteLine(line.Total()); // 14.00

class OrderLine
{
    public decimal Price { get; set; }
    public int Quantity { get; set; }

    public decimal Total() => Price * Quantity;
}
```
:::

:::deep

## Fields and properties {#fields}

A **field** is a variable inside the object, usually `private` and written with an underscore: `_items`. A property looks like a field from outside, but consists of two methods, `get` and `set`. For `{ get; set; }`, the compiler creates the field itself. If you want to check a value, write out `set`. `value` is the new value, and since C# 14 `field` is the hidden field:

```csharp runnable
var room = new Room { Temperature = 21 };
Console.WriteLine(room.Temperature); // 21
room.Temperature = -300;

class Room
{
    public double Temperature
    {
        get;
        set
        {
            if (value < -273.15)
            {
                throw new ArgumentOutOfRangeException(nameof(value)); // error
            }
            field = value;
        }
    }
}
```

## Classes are references {#references}

A variable of a class type contains a reference to the object, as with lists. After `var b = a;`, both variables mean the same object. `==` compares the references: two objects with the same content are not equal. If you want them to be, a `record` is the right choice. It has its own lesson.

## Memory {#memory}

Objects are stored on the **heap**. The garbage collector of .NET removes them as soon as nothing refers to them any more. You never release them yourself. Only things outside of the memory, such as files and connections, have to be closed.
:::

## Constructors {#constructors}

In the examples above, a product without a name can exist. A **constructor** is executed at `new` and demands the values that an object needs:

```csharp title="constructor.cs" runnable
var product = new Product("tea", 3.50m);
Console.WriteLine(product.Name); // tea

class Product
{
    public string Name { get; }
    public decimal Price { get; }

    public Product(string name, decimal price)
    {
        if (price < 0)
        {
            throw new ArgumentException("The price must not be negative");
        }
        Name = name;
        Price = price;
    }
}
```

A constructor has the name of the class and no type for a result. `{ get; }` without `set` can only be assigned in the constructor and never changes afterwards. `throw` stops with an exception. More on this in the next lesson.

If there is nothing to check, a **primary constructor** behind the name of the class is shorter. The parameters are available in the whole class:

```csharp title="primary.cs" runnable
var point = new Point(3, 4);
Console.WriteLine(point.DistanceFromOrigin()); // 5

class Point(double x, double y)
{
    public double DistanceFromOrigin() => Math.Sqrt(x * x + y * y);
}
```

## Required properties {#required}

As an alternative, `required` forces everyone who creates the object to set the property. `init` allows setting it only while the object is being created:

```csharp title="required.cs" runnable
var user = new User { Name = "Nino", Email = "nino@example.com" };
Console.WriteLine($"{user.Name}, {user.Role}");

var incomplete = new User { Name = "Luka" }; // error

class User
{
    public required string Name { get; init; }
    public required string Email { get; init; }
    public string Role { get; set; } = "reader";
}
```

The compiler finds the forgotten address before the program starts, so nothing is printed.

## Protecting data {#encapsulation}

If everybody can write to `Balance`, nobody can guarantee that it is right. With `private set`, only the class itself changes it, and its methods check the rules:

```csharp title="account.cs" runnable
var account = new Account("Nino");
account.Deposit(100);
Console.WriteLine(account.Withdraw(30)); // True
Console.WriteLine(account.Withdraw(500)); // False
Console.WriteLine(account.Balance); // 70

class Account(string owner)
{
    public string Owner { get; } = owner;
    public decimal Balance { get; private set; }

    public void Deposit(decimal amount) => Balance += amount;

    public bool Withdraw(decimal amount)
    {
        if (amount > Balance)
        {
            return false;
        }
        Balance -= amount;
        return true;
    }
}
```

`account.Balance = 1000;` from outside is a compiler error. This principle is called **encapsulation**. What is not marked `public` is `private` within a class.

## Calculated properties and ToString {#computed}

A property can also be calculated each time. `ToString` decides how an object is printed:

```csharp title="tostring.cs" runnable
var person = new Person { First = "Ana", Last = "Lomidze" };
Console.WriteLine(person.FullName); // Ana Lomidze
Console.WriteLine(person); // Person Ana Lomidze

class Person
{
    public required string First { get; init; }
    public required string Last { get; init; }

    public string FullName => $"{First} {Last}";

    public override string ToString() => $"Person {FullName}";
}
```

`override` replaces the method that every class has from the start. Without it, only the name of the class would be printed.

## What belongs to all: static {#static}

A `static` member belongs to the class itself, not to a single object. It is called with the name of the class, such as `Math.Sqrt`:

```csharp title="static.cs" runnable
var first = new Ticket();
var second = new Ticket();
Console.WriteLine($"{first.Number} {second.Number}"); // 1 2
Console.WriteLine(Ticket.Issued); // 2

class Ticket
{
    public static int Issued { get; private set; }

    public int Number { get; } = ++Issued;
}
```

:::note[Coming from JavaScript]
- All properties have to be declared. `product.color = "red"` does not work if the class has no `Color`.
- `this` is hardly needed: inside a class, `Price` is enough. It also never gets lost, as can happen in JavaScript callbacks.
- `private` is checked by the compiler and corresponds to `#name`.
- There are no loose objects such as `{ name: "tea" }`. For small bundles of data, you use a record or a tuple.
:::

## In a real program {#uses}

```csharp title="basket.cs" runnable
var basket = new Basket();
basket.Add("tea", 3.50m, 2);
basket.Add("cake", 7.25m);
basket.Add("tea", 3.50m);

Console.WriteLine($"{basket.Lines.Count} lines, total {basket.Total}"); // 2 lines, total 17.75

class Basket
{
    private readonly List<Line> _lines = [];

    public IReadOnlyList<Line> Lines => _lines;
    public decimal Total => _lines.Sum(line => line.Price * line.Quantity);

    public void Add(string product, decimal price, int quantity = 1)
    {
        foreach (Line line in _lines)
        {
            if (line.Product == product)
            {
                line.Quantity += quantity;
                return;
            }
        }
        _lines.Add(new Line { Product = product, Price = price, Quantity = quantity });
    }
}

class Line
{
    public required string Product { get; init; }
    public required decimal Price { get; init; }
    public int Quantity { get; set; }
}
```

The list itself is private. From outside, it can only be read, so every new line has to go through `Add`.

## Common mistakes {#mistakes}

:::mistake[Forgetting public]
Without `public`, a member of a class is private, and you read "is inaccessible due to its protection level".
:::

:::mistake[Classes above the statements]
In a file with top-level statements, all statements must come first and the classes after them. Otherwise the error is CS8803.
:::

:::mistake[Making everything changeable]
`{ get; set; }` everywhere makes it hard to find out who changed a value. Begin with `{ get; }` or `init`, and open only what is needed.
:::

:::mistake[Copying with =]
`var copy = product;` gives the same object a second name. A change to `copy` also changes `product`.
:::

## Practice {#practice}

::exercise{slug="cs-bank-account"}

::exercise{slug="cs-predict-objects"}

::exercise{slug="cs-fix-temperature"}

::exercise{slug="cs-choose-access"}

::exercise{slug="cs-playlist"}

## Check your knowledge {#check}

::knowledge-check
