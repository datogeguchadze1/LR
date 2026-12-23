---
title: Records, Structs and Enums
summary: Not everything needs a full class. You will describe data in one line with records, compare objects by their content, create changed copies, and use structs and enums where they fit.
objectives:
  - Describe data with a record and compare it by content
  - Create changed copies with with
  - Explain the difference between value types and reference types
  - Use an enum instead of texts and numbers
---

## Why another kind of class {#why}

A price, an address, a point on a map: such things consist only of data. Two addresses with the same street and city are the same address, no matter where they are stored in memory. With a normal class, you would have to write the comparison, the output and the constructor yourself. A **record** does all of that in one line.

:::beginner
The values stand in parentheses after the name. The compiler creates a property for each of them:

```csharp title="record.cs" runnable
var a = new Address("Rustaveli 5", "Tbilisi");
var b = new Address("Rustaveli 5", "Tbilisi");

Console.WriteLine(a.City); // Tbilisi
Console.WriteLine(a == b); // True
Console.WriteLine(a); // Address { Street = Rustaveli 5, City = Tbilisi }

record Address(string Street, string City);
```

In contrast to classes, `==` compares the **content**, and printing shows all the values.

The properties of a record do not change after it is created. If you need a different value, create a copy with `with`:

```csharp title="with.cs" runnable
var tea = new Product("tea", 3.50m);
var expensive = tea with { Price = 4.20m };

Console.WriteLine(expensive); // Product { Name = tea, Price = 4.20 }
Console.WriteLine(tea.Price); // 3.50

record Product(string Name, decimal Price);
```

All values that are not named are taken over.
:::

:::deep

## Value types and reference types {#value-reference}

Types in C# belong to one of two groups:

- **Reference types**: `class`, `record`, `string`, arrays and lists. A variable contains a reference to the object. An assignment copies only the reference.
- **Value types**: `int`, `double`, `bool`, `struct`, `record struct`, `enum` and tuples. A variable contains the value itself. An assignment copies the whole value.

```csharp runnable
var c1 = new PointClass { X = 1 };
var c2 = c1;
c2.X = 9;
Console.WriteLine(c1.X); // 9

var s1 = new PointStruct { X = 1 };
var s2 = s1;
s2.X = 9;
Console.WriteLine(s1.X); // 1

class PointClass
{
    public int X { get; set; }
}

struct PointStruct
{
    public int X { get; set; }
}
```

Value types need no separate object on the heap, so a large array of them is compact and fast. In return, every assignment and every call copies them. Therefore structs should be small, up to about 16 bytes, and should not change.

If a value type is stored in a variable of the type `object`, it is packed into an object. This is called **boxing** and costs time and memory. Generic collections such as `List<int>` avoid it.

## Lists in records {#collections}

The comparison of a record uses the comparison of its parts. For a list, this is the comparison of references:

```csharp runnable
var first = new Team("A", ["Nino"]);
var second = new Team("A", ["Nino"]);
Console.WriteLine(first == second); // False

record Team(string Name, List<string> Members);
```

`with` also copies only the reference to the list. Both teams would then share the same list of members.
:::

## Records with rules and methods {#members}

A record can have a body like a class, with calculated properties, methods and checks:

```csharp title="record-body.cs" runnable
var range = new DateRange(new DateOnly(2026, 5, 1), new DateOnly(2026, 5, 8));
Console.WriteLine(range.Days); // 7

var wrong = new DateRange(new DateOnly(2026, 5, 8), new DateOnly(2026, 5, 1));

record DateRange(DateOnly Start, DateOnly End)
{
    public DateOnly End { get; } =
        End >= Start ? End : throw new ArgumentException("The end lies before the start"); // error

    public int Days => End.DayNumber - Start.DayNumber;
}
```

A property written out in the body replaces the automatic one. Without `init`, `with` cannot bypass the check either.

A record can be taken apart like a tuple:

```csharp title="deconstruct.cs" runnable
var (name, price) = new Product("tea", 3.50m);
Console.WriteLine($"{name} costs {price}"); // tea costs 3.50

record Product(string Name, decimal Price);
```

## Structs {#structs}

A `struct` looks like a class but is a value type like `int`. It is suited to small values that are needed in large numbers, such as coordinates or colours. The most convenient form is `readonly record struct`, which cannot change and compares by content:

```csharp title="struct.cs" runnable
var start = new Point(0, 0);
var target = new Point(3, 4);

Console.WriteLine(start.DistanceTo(target)); // 5
Console.WriteLine(target == new Point(3, 4)); // True
Console.WriteLine(default(Point)); // Point { X = 0, Y = 0 }

readonly record struct Point(double X, double Y)
{
    public double DistanceTo(Point other) =>
        Math.Sqrt(Math.Pow(X - other.X, 2) + Math.Pow(Y - other.Y, 2));
}
```

A struct is never `null`. Without an assignment, all of its fields are 0, `false` or `null`. That is the value of `default`.

## A fixed choice: enum {#enums}

If only a few values are possible, an `enum` gives them names. A typing error is then found by the compiler, which would not be the case with a text such as `"shiped"`:

```csharp title="enum.cs" runnable
var status = OrderStatus.Paid;
Console.WriteLine(status); // Paid
Console.WriteLine((int)status); // 1
Console.WriteLine(status < OrderStatus.Shipped); // True

string text = status switch
{
    OrderStatus.New => "waiting for payment",
    OrderStatus.Paid => "being packed",
    OrderStatus.Shipped => "on its way",
    _ => throw new ArgumentOutOfRangeException(nameof(status)),
};
Console.WriteLine(text); // being packed

bool known = Enum.TryParse("shipped", ignoreCase: true, out OrderStatus parsed);
Console.WriteLine($"{known} {parsed}"); // True Shipped

enum OrderStatus
{
    New,
    Paid,
    Shipped,
}
```

Behind the names are numbers, beginning with 0. If you store them in a database, write down the numbers explicitly (`Paid = 1`), so that a new entry in the middle does not shift anything.

## Which one? {#choosing}

| Kind                     | For                                                            |
| ------------------------ | -------------------------------------------------------------- |
| `class`                  | things with an identity and changing state, such as an account |
| `record`                 | data that is passed around, such as an address or a message    |
| `readonly record struct` | small values in large numbers, such as a point                 |
| `enum`                   | a choice from a few fixed names                                |

:::note[Coming from JavaScript]
- `product with { Price = 4 }` corresponds to `{ ...product, price: 4 }`.
- In JavaScript, two objects with the same content are never equal with `===`. Records are.
- `with` is a shallow copy like the spread syntax: lists inside are shared.
- In TypeScript, you would write `"new" | "paid" | "shipped"` instead of an `enum`.
:::

## In a real program {#uses}

```csharp title="cart.cs" runnable
var cart = new Cart([]);
cart = cart.Add(new Item("tea", 3.50m, 2));
cart = cart.Add(new Item("cake", 7.25m, 1));
Cart discounted = cart with { Discount = 0.10m };

Console.WriteLine($"{cart.Total:F2}"); // 14.25
Console.WriteLine($"{discounted.Total:F2}"); // 12.83

var perProduct = new Dictionary<Money, string> { [new Money(5, "EUR")] = "coupon" };
Console.WriteLine(perProduct[new Money(5, "EUR")]); // coupon

record Item(string Name, decimal Price, int Quantity)
{
    public decimal Total => Price * Quantity;
}

record Cart(IReadOnlyList<Item> Items, decimal Discount = 0)
{
    public decimal Total => Items.Sum(item => item.Total) * (1 - Discount);

    public Cart Add(Item item) => this with { Items = [.. Items, item] };
}

readonly record struct Money(decimal Amount, string Currency);
```

`Add` changes nothing but gives a new cart. So every earlier state remains valid, which makes "undo" and tests simple. Because records compare by content, they are also suitable as keys in a dictionary.

## Common mistakes {#mistakes}

:::mistake[Ignoring the result of with]
`product with { Price = 4 }` does not change `product`. Store the copy in a variable.
:::

:::mistake[Changing a struct in a list]
`points[0].X = 5;` does not compile, because `points[0]` gives a copy. Replace the whole value: `points[0] = points[0] with { X = 5 };`.
:::

:::mistake[Records for things with an identity]
Two customers named Nino in Tbilisi are not the same person. If identity matters, use a class or give the record an `Id`.
:::

:::mistake[Large structs]
A struct with twenty fields is copied completely with every call. Use a class or a record.
:::

## Practice {#practice}

::exercise{slug="cs-money-record"}

::exercise{slug="cs-predict-copies"}

::exercise{slug="cs-fix-enum"}

::exercise{slug="cs-choose-kind"}

::exercise{slug="cs-undo-history"}

## Check your knowledge {#check}

::knowledge-check
