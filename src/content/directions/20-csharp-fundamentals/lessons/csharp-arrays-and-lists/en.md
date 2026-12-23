---
title: Arrays and Lists
summary: One variable for many values. You will store values in arrays and lists, add, remove, search and sort them, and see why two variables can mean the same list.
objectives:
  - Create arrays and lists and read their elements
  - Add, insert and remove elements in a list
  - Calculate sums, search and sort
  - Recognise when two variables share one list
---

## Why collections {#why}

A shopping basket, the temperatures of a week, the players of a team: programs mostly deal with many similar things. Nobody creates the variables `price1`, `price2` and `price3`, because the program would no longer work with the fourth product. A collection holds as many values as you need under one name.

:::beginner
An **array** is a row of values of the same type. Its length is fixed when it is created:

```csharp title="array.cs" runnable
int[] temperatures = [14, 17, 21];

Console.WriteLine(temperatures[0]); // 14
Console.WriteLine(temperatures.Length); // 3

temperatures[1] = 18;
Console.WriteLine(string.Join(", ", temperatures)); // 14, 18, 21
```

As with strings, counting starts at 0. `string.Join` is a handy way of printing all elements.

A **list** can grow and shrink. The type of its elements stands in angle brackets:

```csharp title="list.cs" runnable
List<string> basket = ["tea", "cake"];

basket.Add("coffee");
basket.Remove("cake");

Console.WriteLine(basket.Count); // 2
foreach (string item in basket)
{
    Console.WriteLine($"- {item}");
}
```

An array has `Length`, a list has `Count`. If you are not sure which one to use, take the list.
:::

:::deep

## What a list does inside {#inside}

A list keeps its elements in an array with some spare room. If the room is used up, it creates an array of double the size and copies everything. `Add` is therefore fast on average. `Insert(0, x)` and `RemoveAt(0)` must move all other elements, which is slow in long lists. If you know the number in advance, `new List<int>(1000)` avoids copying.

`Contains` and `IndexOf` go through the elements one after another. For frequent searches, a `HashSet` or `Dictionary` is better.

## Passing on without copying: Span {#span}

`numbers[1..3]` on an array creates a new array. `numbers.AsSpan(1, 2)` gives a view of the same memory without a copy, which matters in code that has to be very fast:

```csharp runnable
int[] numbers = [1, 2, 3, 4];

int[] copy = numbers[1..3];
Span<int> view = numbers.AsSpan(1, 2);
view[0] = 99;

Console.WriteLine(string.Join(" ", numbers)); // 1 99 3 4
Console.WriteLine(string.Join(" ", copy)); // 2 3
```

## Collections that nobody may change {#readonly}

If a class gives away its list, everybody can change it. The type `IReadOnlyList<T>` only allows reading. `ImmutableList<T>` can really never change, and each "change" gives a new list.
:::

## Reading elements {#reading}

```csharp title="reading.cs" runnable
List<int> numbers = [10, 20, 30, 40, 50];

Console.WriteLine(numbers[^1]); // 50
Console.WriteLine(string.Join(" ", numbers[1..3])); // 20 30
Console.WriteLine(numbers.Contains(30)); // True
Console.WriteLine(numbers.IndexOf(30)); // 2
```

`[^1]` and ranges work as with strings. A position that does not exist raises an exception:

```csharp title="wrong-index.cs" runnable
List<int> numbers = [10, 20, 30];
Console.WriteLine(numbers[3]); // error
```

## Changing a list {#changing}

```csharp title="changing.cs" runnable
List<string> queue = ["Nino", "Luka"];

queue.Add("Ana");
queue.Insert(0, "Gio");
queue.AddRange(["Eka", "Dato"]);
Console.WriteLine(string.Join(" ", queue)); // Gio Nino Luka Ana Eka Dato

queue.RemoveAt(0);
bool found = queue.Remove("Eka");
Console.WriteLine($"{found}: {string.Join(" ", queue)}"); // True: Nino Luka Ana Dato

queue.RemoveAll(name => name.Length == 4);
Console.WriteLine(string.Join(" ", queue)); // Ana
```

`Remove` looks for a value, and `RemoveAt` takes a position. `RemoveAll` removes everything that meets a condition. The short notation `name => ...` is a function without a name, which you will meet often.

## Going through with a position {#loops}

`foreach` is the simplest way to visit all elements. If you need the position as well, use `for`:

```csharp title="positions.cs" runnable
string[] runners = ["Ana", "Gio", "Eka"];

for (int i = 0; i < runners.Length; i++)
{
    Console.WriteLine($"{i + 1}. {runners[i]}");
}
```

A typical pattern collects a result in a variable:

```csharp title="total.cs" runnable
decimal[] prices = [3.50m, 12m, 7.25m];

decimal total = 0;
decimal highest = prices[0];
foreach (decimal price in prices)
{
    total += price;
    if (price > highest)
    {
        highest = price;
    }
}
Console.WriteLine($"{total} {highest}"); // 22.75 12
```

For such frequent tasks there are ready-made methods: `prices.Sum()`, `prices.Max()`, `prices.Min()` and `prices.Average()`.

## Sorting {#sorting}

`Sort` changes the list itself. `Order` and `OrderDescending` leave it alone and give the elements in a new order:

```csharp title="sorting.cs" runnable
List<int> points = [14, 21, 9];

Console.WriteLine(string.Join(" ", points.OrderDescending())); // 21 14 9
Console.WriteLine(string.Join(" ", points)); // 14 21 9

points.Sort();
Console.WriteLine(string.Join(" ", points)); // 9 14 21
```

## Two names, one list {#references}

An assignment does not copy a list. Afterwards both variables mean the **same** list:

```csharp title="references.cs" runnable
List<string> original = ["tea"];
List<string> same = original;
List<string> copy = [.. original];

original.Add("cake");

Console.WriteLine(same.Count); // 2
Console.WriteLine(copy.Count); // 1
```

`[.. original]` creates a new list with the same elements. The two dots spread out the elements, and you can combine lists in this way: `[.. first, .. second]`.

## Tables {#grids}

`int[,]` is a table with rows and columns:

```csharp title="grid.cs" runnable
int[,] seats = { { 1, 0, 1 }, { 0, 0, 1 } };

Console.WriteLine(seats[1, 2]); // 1
Console.WriteLine($"{seats.GetLength(0)} rows, {seats.GetLength(1)} columns"); // 2 rows, 3 columns
```

:::note[Coming from JavaScript]
- An array has a fixed length. What JavaScript calls an array is a `List<T>` here.
- `Add` instead of `push`, `Count` instead of `length`, `Contains` instead of `includes`.
- All elements have the same type. `["tea", 3]` does not work.
- Reading beyond the end raises an exception and does not give `undefined`.
- `[.. list]` corresponds to `[...list]`.
:::

## In a real program {#uses}

```csharp title="basket.cs" runnable
List<string> names = ["tea", "coffee", "cake"];
List<decimal> prices = [3.50m, 12m, 7.25m];

int cheapest = prices.IndexOf(prices.Min());
Console.WriteLine($"Cheapest: {names[cheapest]}"); // Cheapest: tea

decimal total = prices.Sum();
if (total > 20)
{
    names.Add("free sample");
    prices.Add(0);
}

for (int i = 0; i < names.Count; i++)
{
    Console.WriteLine($"{names[i],-12}{prices[i],8:F2}");
}
Console.WriteLine($"{"Total",-12}{total,8:F2}");
```

Two lists side by side are easily confused. In the lesson on classes, you will combine name and price into one object.

## Common mistakes {#mistakes}

:::mistake[i <= list.Count]
The last position is `Count - 1`. The condition must be `i < list.Count`.
:::

:::mistake[Changing the list during foreach]
Adding or removing inside a `foreach` over the same list raises an `InvalidOperationException`. Use `RemoveAll`, or go through a copy.
:::

:::mistake[Printing a list directly]
`Console.WriteLine(list)` prints only the name of the type. Use `string.Join(", ", list)`.
:::

:::mistake[Asking an empty list for its maximum]
`Max()` and `Average()` raise an exception if there are no elements. Check `Count` first.
:::

## Practice {#practice}

::exercise{slug="cs-above-average"}

::exercise{slug="cs-predict-references"}

::exercise{slug="cs-fix-removal"}

::exercise{slug="cs-array-or-list"}

::exercise{slug="cs-podium"}

## Check your knowledge {#check}

::knowledge-check
