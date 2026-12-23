---
title: Null Safety
summary: Sometimes there is no value, such as a missing phone number or a search without a result. You will mark such places with a question mark, let the compiler warn you, and handle the missing value with a few short operators.
objectives:
  - Say with a question mark that a value may be missing
  - Understand and resolve the compiler's null warnings
  - Use the operators ?., ?? and ??=
  - Decide when null is the right answer
---

## Why null is a problem {#why}

`null` means "there is nothing here". That is useful for a customer without a phone number. It becomes dangerous if the program does not expect it: whoever asks nothing for its length gets a `NullReferenceException`, one of the most frequent crashes of all. C# can find most of these places before the program starts, if you say where a value may be missing.

:::beginner
A question mark after the type says: here, there may be a value or `null`.

```csharp title="nullable.cs" runnable
string name = "Nino";
string? phone = null;

if (phone is null)
{
    Console.WriteLine($"{name} has no phone number"); // Nino has no phone number
}
```

`string` without a question mark promises that there is always a text. The compiler checks this promise.

It works in the same way for numbers. A normal `int` can never be `null`, but an `int?` can:

```csharp title="nullable-int.cs" runnable
int? rating = null;
Console.WriteLine(rating is null); // True

rating = 5;
Console.WriteLine(rating); // 5
```

`null` and 0 are different things: 0 stars is a very bad rating, `null` is no rating at all.
:::

:::deep

## What the question mark really is {#under-the-hood}

`int?` is a type of its own, `Nullable<int>`, with the properties `HasValue` and `Value`. `string?`, on the other hand, is the same type as `string` when the program is running. The question mark is only information for the compiler. Therefore the program may still receive a `null` in spite of all checks, for example from older libraries, from JSON, or from fresh arrays:

```csharp runnable
string[] names = new string[2];
names[0] = "Nino";

Console.WriteLine(names[0].Length); // 4
Console.WriteLine(names[1].Length); // error
```

The compiler does not warn here, although `names[1]` was never filled.

## Calculating with null {#arithmetic}

If one side is `null`, the result is `null` as well, and comparisons with `<` and `>` give `false`:

```csharp runnable
int? stock = null;
int? more = stock + 5;

Console.WriteLine(more is null); // True
Console.WriteLine(stock > 0); // False
Console.WriteLine(stock <= 0); // False
```

Both comparisons are `false`, so do not conclude the opposite from one of them.

## Telling the compiler what you know {#attributes}

If your method only returns `true` when a value exists, you can say so with an attribute. This is how `TryGetValue` does it:

```csharp runnable
using System.Diagnostics.CodeAnalysis;

if (TryFind("tea", out string? shelf))
{
    Console.WriteLine(shelf.ToUpper()); // A3
}

bool TryFind(string product, [NotNullWhen(true)] out string? shelf)
{
    shelf = product == "tea" ? "a3" : null;
    return shelf is not null;
}
```
:::

## The compiler warns {#warnings}

If you use a value that may be `null` without checking, you get a warning. The program still starts, but the place is marked:

```csharp title="warning.cs" runnable
string? nickname = FindNickname("Nino");
Console.WriteLine(nickname.Length); // warning: may be null

string? FindNickname(string name) => name == "Nino" ? "Nini" : null;
```

`CS8602: Dereference of a possibly null reference` means: for Nino it works, but for others it would crash. After a check, the compiler knows that there is a value, and the warning disappears:

```csharp title="checked.cs" runnable
string? nickname = FindNickname("Luka");

if (nickname is not null)
{
    Console.WriteLine(nickname.Length);
}
else
{
    Console.WriteLine("No nickname"); // No nickname
}

string? FindNickname(string name) => name == "Nino" ? "Nini" : null;
```

Take these warnings as seriously as errors. In many projects, they are set up to stop the build.

## Short ways of handling null {#operators}

| Operator | Meaning                                                     |
| -------- | ----------------------------------------------------------- |
| `a?.B`   | `B` of `a`, or `null` if `a` is `null`                      |
| `a ?? b` | `a`, or `b` if `a` is `null`                                |
| `a ??= b`| assign `b` to `a`, but only if `a` is `null`                |

```csharp title="operators.cs" runnable
string? city = null;

Console.WriteLine(city?.Length is null); // True
Console.WriteLine(city ?? "unknown"); // unknown
Console.WriteLine(city?.ToUpper() ?? "NO CITY"); // NO CITY

city ??= "Tbilisi";
city ??= "Batumi";
Console.WriteLine(city); // Tbilisi
```

`?.` can be chained: in `order?.Customer?.Address?.City`, the first `null` ends the whole expression.

## null or an exception? {#or-throw}

If a value must not be missing, end early with a clear message. `??` can also be followed by `throw`:

```csharp title="throw.cs" runnable
var settings = new Dictionary<string, string> { ["language"] = "ka" };

string language = Read("language");
Console.WriteLine(language); // ka
Read("currency");

string Read(string key) =>
    settings.GetValueOrDefault(key) ?? throw new InvalidOperationException($"{key} is missing"); // error
```

A rule of thumb: if it is normal that nothing is found, return `null` and mark it with `?`. If it is a fault, raise an exception. For collections, return an **empty list** rather than `null`. Then `foreach` works without a check.

## The exclamation mark {#forgiving}

Sometimes you know more than the compiler. `!` after an expression silences the warning. That is what you have been doing with `Console.ReadLine()!`:

```csharp title="forgiving.cs" runnable
// input: Nino
string name = Console.ReadLine()!;
Console.WriteLine($"Hello, {name}!"); // Hello, Nino!
```

The `!` checks nothing. If there is a `null` after all, the program crashes at the next use. In real programs, `Console.ReadLine() ?? ""` is the better choice.

:::note[Coming from JavaScript]
- There is only `null`, no `undefined`.
- `?.`, `??` and `??=` work as in JavaScript. For lists, it is `list?[0]` instead of `list?.[0]`.
- `||` does not help with `null`, because it only works with `bool`. Use `??`.
- If you know TypeScript with `strictNullChecks`: `string?` corresponds to `string | null`, and `!` means the same.
:::

## In a real program {#uses}

```csharp title="profile.cs" runnable
List<Customer> customers =
[
    new() { Name = "Nino", Address = new Address { City = "Tbilisi", Street = "Rustaveli 5" } },
    new() { Name = "Luka", Address = new Address { City = "Batumi" } },
    new() { Name = "Ana" },
];

foreach (Customer customer in customers)
{
    string city = customer.Address?.City ?? "no address";
    string street = customer.Address?.Street ?? "-";
    Console.WriteLine($"{customer.Name,-6}{city,-12}{street}");
}

Customer? found = customers.FirstOrDefault(c => c.Name == "Gio");
Console.WriteLine(found?.Name ?? "Gio was not found"); // Gio was not found

class Customer
{
    public required string Name { get; init; }
    public Address? Address { get; init; }
}

class Address
{
    public required string City { get; init; }
    public string? Street { get; init; }
}
```

The classes themselves show what is mandatory and what may be missing. `FirstOrDefault` returns `null` if nothing fits, and the question mark after `Customer` reminds you of it.

## Common mistakes {#mistakes}

:::mistake[Silencing warnings with !]
An `!` makes the warning go away, not the problem. Check with `is not null`, or give a replacement with `??`.
:::

:::mistake[Marking everything with ?]
If every property may be `null`, every use needs a check. Make required values mandatory with `required`.
:::

:::mistake[Using Value without checking]
`rating.Value` raises an exception for `null`. Use `rating ?? 0` or `if (rating is int stars)`.
:::

:::mistake[Returning null instead of a list]
Whoever calls the method will forget the check sooner or later. `return [];` is safe.
:::

## Practice {#practice}

::exercise{slug="cs-display-name"}

::exercise{slug="cs-predict-null"}

::exercise{slug="cs-fix-null-crash"}

::exercise{slug="cs-choose-null"}

::exercise{slug="cs-average-rating"}

## Check your knowledge {#check}

::knowledge-check
