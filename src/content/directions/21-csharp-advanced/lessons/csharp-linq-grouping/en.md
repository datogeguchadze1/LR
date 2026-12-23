---
title: Grouping and Joining with LINQ
summary: From a long list to an overview. You will form groups and calculate a value for each one, connect two lists by a common key, and flatten nested lists.
objectives:
  - Form groups with GroupBy and summarise them
  - Count and add up per key with CountBy and AggregateBy
  - Connect lists with Join and LeftJoin
  - Flatten nested lists with SelectMany
---

## Why groups {#why}

A shop has ten thousand orders. Nobody reads them one by one. What is interesting is the revenue per month, the number per city, the best customer. For all these questions, you first form groups and then calculate **one** value per group.

:::beginner
`GroupBy` sorts elements into groups. The function says by what. Each group has a `Key` and contains its elements:

```csharp title="group.cs" runnable
string[] names = ["Ana", "Gio", "Aleko", "Nino", "Gela"];

foreach (var group in names.GroupBy(name => name[0]))
{
    Console.WriteLine($"{group.Key}: {string.Join(", ", group)}");
}
```

This prints three lines, for A, G and N. You can treat a group like a list: `group.Count()`, `group.Max()` and so on all work.

If you only want to count, `CountBy` is enough:

```csharp title="count-by.cs" runnable
string[] votes = ["tea", "coffee", "tea", "tea"];

foreach ((string drink, int count) in votes.CountBy(vote => vote))
{
    Console.WriteLine($"{drink}: {count}");
}
```
:::

:::deep

## Aggregate: the general form {#aggregate}

`Sum`, `Max` and `Count` are special cases of one idea: go through all elements and carry a result along. `Aggregate` lets you determine the step yourself. First comes the starting value, then the step:

```csharp runnable
int[] numbers = [2, 3, 4];

int product = numbers.Aggregate(1, (result, n) => result * n);
Console.WriteLine(product); // 24

string longest = new[] { "tea", "coffee", "cake" }
    .Aggregate("", (best, word) => word.Length > best.Length ? word : best);
Console.WriteLine(longest); // coffee
```

If the step takes more than one line, a normal loop is easier to read.

## GroupBy, ToLookup or a dictionary {#lookup}

`GroupBy` is deferred and forms the groups anew each time. `ToLookup` forms them once and allows access by key. For a key that does not exist, it gives an empty group, not an exception:

```csharp runnable
string[] names = ["Ana", "Gio", "Aleko"];
ILookup<char, string> byLetter = names.ToLookup(name => name[0]);

Console.WriteLine(byLetter['A'].Count()); // 2
Console.WriteLine(byLetter['Z'].Count()); // 0
```

## Sets of objects {#set-operations}

`Union`, `Intersect` and `Except` compare whole elements. With `By` at the end, they compare by a key. `DistinctBy` is used most often:

```csharp runnable
var visits = new[] { (Name: "Nino", Day: 1), (Name: "Luka", Day: 1), (Name: "Nino", Day: 2) };
Console.WriteLine(visits.DistinctBy(visit => visit.Name).Count()); // 2
```
:::

## One value per group {#summaries}

Usually, a `Select` that calculates something follows after `GroupBy`:

```csharp title="revenue.cs" runnable
List<Sale> sales =
[
    new("Tbilisi", "tea", 30m),
    new("Batumi", "coffee", 50m),
    new("Tbilisi", "cake", 45m),
    new("Batumi", "tea", 10m),
    new("Kutaisi", "tea", 20m),
];

var overview = sales
    .GroupBy(sale => sale.City)
    .Select(group => new
    {
        City = group.Key,
        Orders = group.Count(),
        Revenue = group.Sum(sale => sale.Amount),
    })
    .OrderByDescending(row => row.Revenue);

foreach (var row in overview)
{
    Console.WriteLine($"{row.City,-10}{row.Orders,3}{row.Revenue,8}");
}

record Sale(string City, string Product, decimal Amount);
```

Filter **before** grouping if single elements are concerned, and **after** it if whole groups are concerned:

```csharp title="filter-groups.cs" runnable
string[] words = ["tea", "cake", "milk", "bun", "coffee", "egg"];

var frequent = words
    .Where(word => word != "egg")
    .GroupBy(word => word.Length)
    .Where(group => group.Count() >= 2)
    .Select(group => $"{group.Key} letters: {string.Join(" ", group)}");

Console.WriteLine(string.Join(" | ", frequent)); // 3 letters: tea bun | 4 letters: cake milk
```

You can also group by several values, with a tuple as the key: `GroupBy(s => (s.City, s.Product))`.

## Adding up per key {#aggregate-by}

`AggregateBy` calculates one value per key without collecting the groups in memory. It needs the key, the starting value and the step:

```csharp title="aggregate-by.cs" runnable
(string Name, int Points)[] games = [("Nino", 3), ("Luka", 1), ("Nino", 3), ("Luka", 3)];

var totals = games.AggregateBy(game => game.Name, 0, (sum, game) => sum + game.Points);

foreach ((string name, int points) in totals)
{
    Console.WriteLine($"{name}: {points}");
}
```

## Connecting two lists {#join}

The orders contain only the number of the customer, and the names are in another list. `Join` connects them where both keys are equal:

```csharp title="join.cs" runnable
List<Customer> customers = [new(1, "Nino"), new(2, "Luka"), new(3, "Ana")];
List<Order> orders = [new(1, 40m), new(2, 15m), new(1, 25m)];

var lines = customers.Join(
    orders,
    customer => customer.Id,
    order => order.CustomerId,
    (customer, order) => $"{customer.Name} {order.Amount}");

Console.WriteLine(string.Join(", ", lines)); // Nino 40, Nino 25, Luka 15

record Customer(int Id, string Name);

record Order(int CustomerId, decimal Amount);
```

The four arguments are: the second list, the key of the first, the key of the second, and what is made of each pair.

Ana is missing from the result, because she has no order. If she is to appear, use `LeftJoin`. It keeps everything from the first list, and the partner may be `null`:

```csharp title="left-join.cs" runnable
List<Customer> customers = [new(1, "Nino"), new(3, "Ana")];
List<Order> orders = [new(1, 40m)];

var lines = customers.LeftJoin(
    orders,
    customer => customer.Id,
    order => order.CustomerId,
    (customer, order) => $"{customer.Name}: {order?.Amount.ToString() ?? "no order"}");

Console.WriteLine(string.Join(", ", lines)); // Nino: 40, Ana: no order

record Customer(int Id, string Name);

record Order(int CustomerId, decimal Amount);
```

If you want one line per customer **with all** of their orders, `GroupJoin` is the right method, or a `ToLookup` of the orders.

## Lists in lists {#flatten}

If each element contains a list itself, `SelectMany` makes a single flat list out of them:

```csharp title="select-many.cs" runnable
List<Course> courses =
[
    new("C#", ["Nino", "Luka"]),
    new("SQL", ["Ana", "Nino"]),
];

var students = courses.SelectMany(course => course.Students).Distinct();
Console.WriteLine(string.Join(", ", students)); // Nino, Luka, Ana

var pairs = courses.SelectMany(course => course.Students, (course, student) => $"{student}/{course.Name}");
Console.WriteLine(string.Join(" ", pairs)); // Nino/C# Luka/C# Ana/SQL Nino/SQL

record Course(string Name, string[] Students);
```

`Zip` connects two lists by position, and `Chunk` divides a list into portions:

```csharp title="zip-chunk.cs" runnable
string[] names = ["tea", "cake"];
decimal[] prices = [3.50m, 7.25m];

Console.WriteLine(string.Join(", ", names.Zip(prices, (n, p) => $"{n}={p}"))); // tea=3.50, cake=7.25

foreach (int[] part in new[] { 1, 2, 3, 4, 5 }.Chunk(2))
{
    Console.WriteLine(string.Join("+", part));
}
```

:::note[Coming from JavaScript]
- `GroupBy` corresponds to `Object.groupBy`, but gives a sequence of groups instead of an object.
- `Aggregate` corresponds to `reduce`, with the starting value first.
- There is no counterpart to `Join` in JavaScript. There, you would first build a `Map`, and that is exactly what `Join` does internally.
- If you know SQL: `GroupBy`, `Join`, `LeftJoin` and a `Where` after grouping (`HAVING`) mean the same thing.
:::

## In a real program {#uses}

```csharp title="report.cs" runnable
List<Product> products = [new(1, "tea", "drinks"), new(2, "cake", "food"), new(3, "juice", "drinks"), new(4, "bread", "food")];
List<Item> items = [new(1, 3, 3.50m), new(2, 1, 7.25m), new(3, 2, 2.80m), new(1, 1, 3.50m)];

var report = items
    .Join(products, item => item.ProductId, product => product.Id, (item, product) => (product, Total: item.Quantity * item.Price))
    .GroupBy(row => row.product.Category)
    .Select(group => new
    {
        Category = group.Key,
        Revenue = group.Sum(row => row.Total),
        Best = group.GroupBy(row => row.product.Name).MaxBy(g => g.Sum(row => row.Total))!.Key,
    })
    .OrderByDescending(row => row.Revenue)
    .ToList();

foreach (var row in report)
{
    Console.WriteLine($"{row.Category}: {row.Revenue:F2}, best: {row.Best}");
}

var sold = items.Select(item => item.ProductId).ToHashSet();
var neverSold = products.Where(product => !sold.Contains(product.Id)).Select(product => product.Name);
Console.WriteLine($"Never sold: {string.Join(", ", neverSold)}"); // Never sold: bread

record Product(int Id, string Name, string Category);

record Item(int ProductId, int Quantity, decimal Price);
```

## Common mistakes {#mistakes}

:::mistake[Searching inside a loop]
`orders.Select(o => customers.First(c => c.Id == o.CustomerId))` searches the whole list for each order. With `Join` or a dictionary, one pass is enough.
:::

:::mistake[Losing entries with Join]
`Join` drops everything without a partner. If a report suddenly has fewer lines than the list, you probably need `LeftJoin`.
:::

:::mistake[Relying on the order of groups]
In memory, the groups come in the order in which their keys first appear. In a database, this is not guaranteed. Sort explicitly.
:::

:::mistake[Chains that nobody understands]
After five or six steps, store an intermediate result in a variable with a good name. It costs nothing, because queries are deferred.
:::

## Practice {#practice}

::exercise{slug="cs-revenue-by-category"}

::exercise{slug="cs-predict-groups"}

::exercise{slug="cs-fix-lost-customers"}

::exercise{slug="cs-choose-linq-method"}

::exercise{slug="cs-top-students"}

## Check your knowledge {#check}

::knowledge-check
