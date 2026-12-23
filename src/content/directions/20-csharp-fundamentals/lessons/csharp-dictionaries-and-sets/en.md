---
title: Dictionaries and Sets
summary: Find a value by its name instead of its position. You will look up, count and group with dictionaries, and use sets to remove duplicates and compare groups.
objectives:
  - Store pairs of key and value in a dictionary
  - Look up keys safely with TryGetValue
  - Count and group with a dictionary
  - Remove duplicates and compare groups with a HashSet
---

## Why not always a list {#why}

To find the price of a product in two lists, a program has to search through the names until it finds the right one. With a hundred thousand products, that takes time, and the code is longer than necessary. A **dictionary** goes straight to the entry, just as you look up a word in a real dictionary.

:::beginner
A dictionary stores pairs: a **key** and the **value** that belongs to it. In angle brackets stand both types:

```csharp title="prices.cs" runnable
var prices = new Dictionary<string, decimal>
{
    ["tea"] = 3.50m,
    ["coffee"] = 12m,
};

Console.WriteLine(prices["tea"]); // 3.50

prices["cake"] = 7.25m;
prices["tea"] = 4m;
Console.WriteLine(prices.Count); // 3
Console.WriteLine(prices["tea"]); // 4
```

In the brackets stands the key, not a position. If the key does not exist yet, the assignment creates it. Otherwise it replaces the value. Every key occurs only once.

A **set** stores only values, each one once:

```csharp title="set.cs" runnable
HashSet<string> visitors = ["Nino", "Luka"];

visitors.Add("Nino");
visitors.Add("Ana");

Console.WriteLine(visitors.Count); // 3
Console.WriteLine(visitors.Contains("Luka")); // True
```

`Nino` was there already, so the second `Add` changes nothing.
:::

:::deep

## Why looking up is so fast {#hashing}

A dictionary calculates a number from the key, the **hash code**, and derives from it where the entry is stored. It does not matter whether there are ten or a million entries. Two keys are the same if `Equals` says so, and equal keys must have the same hash code. Text, numbers and records fulfil this by themselves. For your own classes, you would have to write `Equals` and `GetHashCode`.

A key must not change while it is in the dictionary, because then its hash code would no longer fit the storage place.

## Comparing keys in another way {#comparer}

A dictionary can be told how to compare keys, for example without distinguishing large and small letters:

```csharp runnable
var codes = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
{
    ["Spring"] = 10,
};

Console.WriteLine(codes["SPRING"]); // 10
```

## Related collections {#others}

`SortedDictionary` keeps its keys in order. `Queue<T>` gives out what was added first, and `Stack<T>` what was added last:

```csharp runnable
var queue = new Queue<string>(["first", "second"]);
var stack = new Stack<string>(["first", "second"]);

Console.WriteLine(queue.Dequeue()); // first
Console.WriteLine(stack.Pop()); // second
```
:::

## Looking up safely {#lookup}

Reading a key that does not exist stops the program:

```csharp title="missing-key.cs" runnable
var stock = new Dictionary<string, int> { ["tea"] = 5 };
Console.WriteLine(stock["coffee"]); // error
```

`TryGetValue` looks up and tells you at the same time whether the key was there. `GetValueOrDefault` gives a replacement:

```csharp title="try-get.cs" runnable
var stock = new Dictionary<string, int> { ["tea"] = 5 };

if (stock.TryGetValue("tea", out int amount))
{
    Console.WriteLine($"{amount} in stock"); // 5 in stock
}

Console.WriteLine(stock.ContainsKey("coffee")); // False
Console.WriteLine(stock.GetValueOrDefault("coffee", 0)); // 0
```

## Going through and removing {#loops}

A `foreach` gives pairs, which you can take apart into key and value right away:

```csharp title="loop.cs" runnable
var points = new Dictionary<string, int> { ["Nino"] = 14, ["Luka"] = 9, ["Ana"] = 21 };

points.Remove("Luka");

foreach ((string name, int score) in points.OrderBy(pair => pair.Key))
{
    Console.WriteLine($"{name}: {score}");
}
Console.WriteLine(points.Values.Sum()); // 35
```

`OrderBy` sorts by what stands after the arrow, here by the key. `points.Keys` gives all keys, and `points.Values` all values.

## Counting and grouping {#counting}

How often does each value occur? The value is a counter that starts at 0:

```csharp title="counting.cs" runnable
string[] votes = ["tea", "coffee", "tea", "tea"];
var counts = new Dictionary<string, int>();

foreach (string vote in votes)
{
    counts[vote] = counts.GetValueOrDefault(vote) + 1;
}

Console.WriteLine(counts["tea"]); // 3
Console.WriteLine(counts["coffee"]); // 1
```

For groups, the value is a list. It has to be created the first time a key appears:

```csharp title="grouping.cs" runnable
string[] names = ["Ana", "Gio", "Aleko", "Gela"];
var byLetter = new Dictionary<char, List<string>>();

foreach (string name in names)
{
    if (!byLetter.TryGetValue(name[0], out List<string>? group))
    {
        group = [];
        byLetter[name[0]] = group;
    }
    group.Add(name);
}

Console.WriteLine(string.Join(", ", byLetter['A'])); // Ana, Aleko
Console.WriteLine(string.Join(", ", byLetter['G'])); // Gio, Gela
```

The question mark in `List<string>?` says that `group` may be empty at first. More on this in the lesson on null safety.

## Comparing sets {#sets}

```csharp title="compare.cs" runnable
int[] numbers = [3, 1, 3, 2, 1];
var unique = new HashSet<int>(numbers);
Console.WriteLine(unique.Count); // 3

HashSet<string> monday = ["Nino", "Luka", "Ana"];
HashSet<string> friday = ["Ana", "Gio", "Nino"];

Console.WriteLine(string.Join(" ", monday.Intersect(friday).Order())); // Ana Nino
Console.WriteLine(string.Join(" ", monday.Except(friday))); // Luka
Console.WriteLine(monday.Union(friday).Count()); // 4
```

`Intersect` gives what is in both, `Except` what is only in the first, and `Union` everything together. The originals stay as they are.

`Add` of a set returns `false` if the value was already there. This makes it easy to find duplicates.

:::note[Coming from JavaScript]
- `Dictionary` corresponds to `Map`, `HashSet` to `Set`. Objects as dictionaries do not exist in C#.
- `map.get(key)` gives `undefined` for a missing key. `dictionary[key]` raises a `KeyNotFoundException`.
- `Add(key, value)` raises an exception if the key exists. `dictionary[key] = value` replaces.
- `Count` instead of `size`.
:::

## In a real program {#uses}

```csharp title="order.cs" runnable
var prices = new Dictionary<string, decimal> { ["tea"] = 3.50m, ["cake"] = 7.25m };
string[] order = ["tea", "cake", "tea", "juice"];

decimal total = 0;
var unknown = new HashSet<string>();
foreach (string item in order)
{
    if (prices.TryGetValue(item, out decimal price))
    {
        total += price;
    }
    else
    {
        unknown.Add(item);
    }
}

Console.WriteLine($"Total: {total}"); // Total: 14.25
Console.WriteLine($"Unknown: {string.Join(", ", unknown)}"); // Unknown: juice
```

## Common mistakes {#mistakes}

:::mistake[Reading without checking]
`prices[item]` raises a `KeyNotFoundException` if the key is missing. For keys that come from outside, use `TryGetValue`.
:::

:::mistake[Looking up twice]
`if (d.ContainsKey(k)) x = d[k];` searches two times. `TryGetValue` does both in one step.
:::

:::mistake[Relying on the order]
The entries often come in the order in which you added them, but nobody promises that. Sort with `OrderBy`.
:::

:::mistake[Asking a set for a position]
`set[0]` does not exist, because a set has no positions. If you need them, you want a list.
:::

## Practice {#practice}

::exercise{slug="cs-word-count"}

::exercise{slug="cs-predict-dictionary"}

::exercise{slug="cs-fix-lookup"}

::exercise{slug="cs-choose-collection"}

::exercise{slug="cs-first-duplicate"}

## Check your knowledge {#check}

::knowledge-check
