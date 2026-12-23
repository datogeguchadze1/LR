---
title: Querying Data with LINQ
summary: Say what you want instead of how to get it. You will filter, transform, sort and summarise lists with short chains of methods, and understand when a query is actually executed.
objectives:
  - Filter and transform with Where and Select
  - Sort, skip and take elements
  - Pick out or check single elements
  - Explain deferred execution and use ToList deliberately
---

## Why queries {#why}

"The names of the three cheapest products in stock." In a sentence, that is easy. With loops, it takes an empty list, an `if`, sorting, a counter, and ten lines in which a mistake can hide. **LINQ** (Language Integrated Query) lets you write the sentence almost word for word.

:::beginner
LINQ consists of methods that you append to a list or an array. The two most important are `Where` for selecting and `Select` for transforming:

```csharp title="where-select.cs" runnable
int[] numbers = [4, 9, 2, 7];

var large = numbers.Where(n => n > 3);
Console.WriteLine(string.Join(" ", large)); // 4 9 7

var doubled = numbers.Select(n => n * 2);
Console.WriteLine(string.Join(" ", doubled)); // 8 18 4 14
```

Read `n => n > 3` as "every `n` for which `n > 3` is true". The original list does not change.

The methods can be chained. Each one works with the result of the one before:

```csharp title="chain.cs" runnable
string[] names = ["Nino", "Gio", "Ana", "Luka"];

var result = names
    .Where(name => name.Length == 4)
    .Select(name => name.ToUpper())
    .Order();

Console.WriteLine(string.Join(", ", result)); // LUKA, NINO
```
:::

:::deep

## Deferred execution {#deferred}

A query is a description, not a result. It is executed only when somebody goes through it, with `foreach`, `string.Join`, `Count` or `ToList`. If the data changes in the meantime, the query sees the new state:

```csharp runnable
List<int> numbers = [1, 2, 3];
var large = numbers.Where(n => n > 1);

numbers.Add(10);
Console.WriteLine(large.Count()); // 3

List<int> stored = large.ToList();
numbers.Add(20);
Console.WriteLine(stored.Count); // 3
Console.WriteLine(large.Count()); // 4
```

Whoever goes through a query twice executes it twice. If the calculation is expensive or reads from a file, store the result with `ToList()`.

## Element by element {#streaming}

The elements run through the chain one at a time. Therefore `First` stops as soon as the first hit is found, and the rest is never looked at:

```csharp runnable
var first = Enumerable.Range(1, 1_000_000)
    .Where(n =>
    {
        Console.WriteLine($"checking {n}");
        return n * n > 5;
    })
    .First();

Console.WriteLine(first); // 3
```

Only three lines are printed, not a million. `Order` and `Reverse`, on the other hand, must read everything first.

## Writing your own: yield {#yield}

A method with `yield return` gives its elements one by one and pauses in between. It may even be endless:

```csharp runnable
Console.WriteLine(string.Join(" ", Fibonacci().TakeWhile(n => n < 30))); // 0 1 1 2 3 5 8 13 21

IEnumerable<int> Fibonacci()
{
    int a = 0;
    int b = 1;
    while (true)
    {
        yield return a;
        (a, b) = (b, a + b);
    }
}
```

## The other notation {#query-syntax}

LINQ can also be written like SQL. The compiler turns it into the same methods:

```csharp runnable
int[] numbers = [4, 9, 2, 7];

var query =
    from n in numbers
    where n > 3
    orderby n
    select n * 10;

Console.WriteLine(string.Join(" ", query)); // 40 70 90
```

In most projects, the methods are preferred.
:::

## Working with objects {#objects}

Usually the list contains objects. `Select` picks out a property or creates something new:

```csharp title="objects.cs" runnable
List<Product> products =
[
    new("tea", 3.50m, 20),
    new("coffee", 12m, 0),
    new("cake", 7.25m, 4),
    new("juice", 2.80m, 9),
];

var available = products
    .Where(p => p.Stock > 0)
    .OrderBy(p => p.Price)
    .Select(p => $"{p.Name} ({p.Price})");

Console.WriteLine(string.Join(", ", available)); // juice (2.80), tea (3.50), cake (7.25)

record Product(string Name, decimal Price, int Stock);
```

If only a few values are needed for a moment, an **anonymous type** is enough: `Select(p => new { p.Name, Value = p.Price * p.Stock })`. It has properties but no name.

## Sorting and limiting {#sorting}

```csharp title="sorting.cs" runnable
List<Player> players = [new("Nino", 14), new("Luka", 21), new("Ana", 14), new("Gio", 9)];

var ranking = players
    .OrderByDescending(p => p.Points)
    .ThenBy(p => p.Name)
    .Take(3)
    .Select(p => p.Name);

Console.WriteLine(string.Join(" ", ranking)); // Luka Ana Nino
Console.WriteLine(string.Join(" ", players.Skip(2).Select(p => p.Name))); // Ana Gio

record Player(string Name, int Points);
```

`ThenBy` decides if the first criterion is equal. Two `OrderBy` in a row would be wrong, because the second one sorts everything anew.

## A single element {#single}

| Method            | Gives                                                                  |
| ----------------- | ---------------------------------------------------------------------- |
| `First()`         | the first element, exception if there is none                          |
| `FirstOrDefault()`| the first element, or `default` (`null` for objects) if there is none  |
| `Single()`        | the only element, exception if there are none or several               |
| `MinBy`, `MaxBy`  | the element with the smallest or largest value                         |

```csharp title="single.cs" runnable
string[] words = ["water", "tea", "coffee"];

Console.WriteLine(words.First(w => w.Contains('f'))); // coffee
Console.WriteLine(words.FirstOrDefault(w => w.Length > 10) ?? "none"); // none
Console.WriteLine(words.MinBy(w => w.Length)); // tea
Console.WriteLine(words.Single(w => w.Length > 10)); // error
```

## Checking and counting {#checking}

```csharp title="checking.cs" runnable
int[] ratings = [5, 4, 2, 5];

Console.WriteLine(ratings.Any(r => r < 3)); // True
Console.WriteLine(ratings.All(r => r >= 1)); // True
Console.WriteLine(ratings.Count(r => r == 5)); // 2
Console.WriteLine(ratings.Average()); // 4
Console.WriteLine(ratings.Distinct().Sum()); // 11
```

`Any()` without a condition says whether there is anything at all.

## From the query to the result {#materialize}

`Where` and `Select` give no list, but an `IEnumerable<T>`: something you can go through. If you need a list, append `ToList()`, or `ToArray()` for an array. `ToDictionary` creates a dictionary:

```csharp title="results.cs" runnable
string[] names = ["Nino", "Gio", "Luka"];

List<string> list = names.Where(n => n.Length == 4).ToList();
Console.WriteLine(list.Count); // 2

Dictionary<string, int> lengths = names.ToDictionary(n => n, n => n.Length);
Console.WriteLine(lengths["Gio"]); // 3
```

:::note[Coming from JavaScript]
- `filter` is `Where`, `map` is `Select`, `find` is `FirstOrDefault`, `some` is `Any`, `every` is `All`, `reduce` is `Aggregate`, and `flatMap` is `SelectMany`.
- Array methods in JavaScript work immediately and create an array at each step. LINQ waits until the result is needed.
- `OrderBy` does not change the list, in contrast to `sort` in JavaScript, and numbers are sorted as numbers.
:::

## In a real program {#uses}

```csharp title="dashboard.cs" runnable
List<Order> orders =
[
    new(1, "Nino", 45m, true),
    new(2, "Luka", 120m, false),
    new(3, "Ana", 80m, true),
    new(4, "Nino", 15m, true),
];

decimal revenue = orders.Where(o => o.Paid).Sum(o => o.Amount);
Order? largest = orders.MaxBy(o => o.Amount);
var customers = orders.Select(o => o.Customer).Distinct().Order();
var reminders = orders.Where(o => !o.Paid).Select(o => $"{o.Customer} owes {o.Amount}").ToList();

Console.WriteLine($"Revenue: {revenue}"); // Revenue: 140
Console.WriteLine($"Largest: {largest?.Id}"); // Largest: 2
Console.WriteLine($"Customers: {string.Join(", ", customers)}"); // Customers: Ana, Luka, Nino
Console.WriteLine(reminders[0]); // Luka owes 120

record Order(int Id, string Customer, decimal Amount, bool Paid);
```

Four questions, four expressions. The same methods will later query a database.

## Common mistakes {#mistakes}

:::mistake[First without knowing]
`First()` raises an exception for an empty result. If "nothing found" is possible, use `FirstOrDefault()` and check for `null`.
:::

:::mistake[Count() > 0]
For a query, `Count()` goes through everything. `Any()` stops at the first element and says what you mean.
:::

:::mistake[Going through a query again and again]
Each `foreach` and each `Count()` executes the query again. Store the result with `ToList()` if you need it several times.
:::

:::mistake[Changing things in Select]
`Select` should calculate a value, nothing else. Because it is executed later or not at all, changes inside it cause surprises. Use `foreach`.
:::

## Practice {#practice}

::exercise{slug="cs-cheap-products"}

::exercise{slug="cs-predict-deferred"}

::exercise{slug="cs-refactor-linq"}

::exercise{slug="cs-fill-linq"}

::exercise{slug="cs-search-products"}

## Check your knowledge {#check}

::knowledge-check
