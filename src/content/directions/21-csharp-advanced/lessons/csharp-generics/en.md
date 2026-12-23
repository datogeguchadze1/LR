---
title: Generics
summary: List of int, dictionary of string and decimal, you have used generic types from the start. Now you will write your own methods and classes that work with any type and are still checked by the compiler.
objectives:
  - Write generic methods and classes
  - Restrict type parameters with where
  - Explain why generics are safer than object
  - Recognise when a generic solution is worthwhile
---

## Why write once, use for all {#why}

A method that finds the last element of an array of numbers looks exactly like the one for an array of texts. Without generics, there would be two options: copy it for each type, or work with `object` and lose the checks of the compiler. **Generics** leave the type open until the method is used.

:::beginner
In angle brackets stands a placeholder for a type, usually `T`. The compiler fills it in when the method is called:

```csharp title="generic-method.cs" runnable
T Last<T>(T[] items) => items[^1];

int number = Last([3, 7, 9]);
string word = Last(["tea", "cake"]);

Console.WriteLine(number); // 9
Console.WriteLine(word); // cake
```

For the first call, `T` is `int`, and for the second, `string`. The compiler sees this from the arguments. You could also write it out: `Last<int>([3, 7, 9])`.

A class can have a placeholder too. This box remembers its last value:

```csharp title="generic-class.cs" runnable
var box = new Box<string>("tea");
box.Replace("coffee");
Console.WriteLine($"{box.Value}, before: {box.Previous}"); // coffee, before: tea

var counter = new Box<int>(1);
counter.Replace(2);
Console.WriteLine(counter.Value + counter.Previous); // 3

class Box<T>(T value)
{
    public T Value { get; private set; } = value;
    public T Previous { get; private set; } = value;

    public void Replace(T value)
    {
        Previous = Value;
        Value = value;
    }
}
```

In a `Box<string>`, only texts fit. `box.Replace(5)` would be a compiler error.
:::

:::deep

## What happens at run time {#runtime}

Generics are not merely a matter of the compiler. The runtime knows the actual type, so `typeof(T)` works. For value types such as `int`, it creates separate machine code, so a `List<int>` stores the numbers directly, without packing them into objects. For all reference types, one version is enough.

```csharp runnable
Console.WriteLine(new List<int>().GetType() == new List<string>().GetType()); // False
Console.WriteLine(NameOf<decimal>()); // Decimal

string NameOf<T>() => typeof(T).Name;
```

## Covariance and contravariance {#variance}

A `List<string>` is not a `List<object>`. Otherwise, somebody could add a number to it. An `IEnumerable<string>`, however, can only be read, so it may be used as an `IEnumerable<object>`. In the interface, this is marked with `out`:

```csharp runnable
List<string> words = ["tea", "cake"];
IEnumerable<object> things = words;
Console.WriteLine(things.Count()); // 2

IProducer<object> producer = new WordProducer();
Console.WriteLine(producer.Next()); // word

interface IProducer<out T>
{
    T Next();
}

class WordProducer : IProducer<string>
{
    public string Next() => "word";
}
```

`in` marks the opposite: a type parameter that is only received. An `IComparer<object>` can also compare texts.

## Calculating with any number type {#generic-math}

`INumber<T>` describes everything that can be calculated with:

```csharp runnable
using System.Numerics;

Console.WriteLine(Sum([1, 2, 3])); // 6
Console.WriteLine(Sum([1.5m, 2.25m])); // 3.75

T Sum<T>(IEnumerable<T> values) where T : INumber<T>
{
    T total = T.Zero;
    foreach (T value in values)
    {
        total += value;
    }
    return total;
}
```
:::

## Why not object {#object}

Every type fits into `object`. But what comes out must be converted back, and a mistake is only noticed when the program is running:

```csharp title="object.cs" runnable
var items = new List<object> { "tea", 5 };

foreach (object item in items)
{
    string text = (string)item; // error
    Console.WriteLine(text);
}
```

With a `List<string>`, the 5 would not even have got into the list. The mistake appears where it was made, not somewhere later.

## Restricting types: where {#constraints}

Inside a generic method, the compiler knows nothing about `T`. It therefore allows only what every type can do. If you need more, demand it with `where`:

```csharp title="constraint.cs" runnable
Console.WriteLine(Largest([3, 9, 4])); // 9
Console.WriteLine(Largest(["tea", "water", "cake"])); // water

T Largest<T>(T[] items) where T : IComparable<T>
{
    T largest = items[0];
    foreach (T item in items)
    {
        if (item.CompareTo(largest) > 0)
        {
            largest = item;
        }
    }
    return largest;
}
```

Without the constraint, `item.CompareTo` would not compile. And whoever calls `Largest` with a type that cannot be compared gets the error at the call.

| Constraint                | T must be                                    |
| ------------------------- | -------------------------------------------- |
| `where T : IShape`        | a type that implements the interface         |
| `where T : Employee`      | this class or one derived from it            |
| `where T : class`         | a reference type                             |
| `where T : struct`        | a value type                                 |
| `where T : new()`         | a type with a constructor without parameters |
| `where T : notnull`       | a type without `null`                        |

Several constraints are separated by commas: `where T : class, IShape, new()`.

## Several type parameters {#several}

If there are several placeholders, they get names that explain themselves:

```csharp title="several.cs" runnable
var cache = new Cache<string, int>(key =>
{
    Console.WriteLine($"calculating {key}");
    return key.Length;
});

Console.WriteLine(cache.Get("coffee"));
Console.WriteLine(cache.Get("coffee"));

class Cache<TKey, TValue>(Func<TKey, TValue> create) where TKey : notnull
{
    private readonly Dictionary<TKey, TValue> _values = [];

    public TValue Get(TKey key)
    {
        if (!_values.TryGetValue(key, out TValue? value))
        {
            value = create(key);
            _values[key] = value;
        }
        return value;
    }
}
```

`calculating coffee` is printed only once. The second call gets the stored value. This class works for prices, images or translations alike.

## default and the missing value {#default}

`default` is the empty value of a type: 0 for numbers, `false` for `bool`, and `null` for reference types. If a method may have no result, mark this with `T?`:

```csharp title="default.cs" runnable
Console.WriteLine(FirstOr([], 7)); // 7
Console.WriteLine(Find(["tea", "cake"], word => word.Length == 4)); // cake
Console.WriteLine(Find(["tea"], word => word.Length == 4) is null); // True

T FirstOr<T>(T[] items, T fallback) => items.Length > 0 ? items[0] : fallback;

T? Find<T>(IEnumerable<T> items, Func<T, bool> matches)
{
    foreach (T item in items)
    {
        if (matches(item))
        {
            return item;
        }
    }
    return default;
}
```

:::note[Coming from JavaScript]
- In JavaScript, every function accepts everything anyway. Generics give you this freedom back, but with checks.
- They look like generics in TypeScript. `where T : IShape` corresponds to `T extends Shape`.
- In contrast to TypeScript, the types still exist when the program is running. `typeof(T)` and `item is T` work.
:::

## In a real program {#uses}

```csharp title="repository.cs" runnable
var products = new Repository<Product>();
products.Add(new Product(1, "tea"));
products.Add(new Product(2, "cake"));

Result<Product> found = products.Get(2);
Result<Product> missing = products.Get(9);
Console.WriteLine(found.Success ? found.Value?.Name : found.Error); // cake
Console.WriteLine(missing.Success ? missing.Value?.Name : missing.Error); // Product 9 not found

interface IEntity
{
    int Id { get; }
}

record Product(int Id, string Name) : IEntity;

record Result<T>(bool Success, T? Value, string? Error);

class Repository<T> where T : class, IEntity
{
    private readonly Dictionary<int, T> _items = [];

    public void Add(T item) => _items[item.Id] = item;

    public Result<T> Get(int id) =>
        _items.TryGetValue(id, out T? item)
            ? new Result<T>(true, item, null)
            : new Result<T>(false, null, $"{typeof(T).Name} {id} not found");
}
```

The same `Repository` works for customers and orders, as long as they have an `Id`.

## Common mistakes {#mistakes}

:::mistake[Generic too early]
Write the method for one type first. If you need it for a second one, make it generic. A placeholder that is always `int` only makes reading harder.
:::

:::mistake[Asking for the type of T]
`if (typeof(T) == typeof(int))` inside a generic method shows that it does not treat all types the same. Then two normal methods are better.
:::

:::mistake[Missing constraint]
"Operator '>' cannot be applied to operands of type 'T'" means that the compiler knows too little about `T`. Add `where T : IComparable<T>` and use `CompareTo`.
:::

:::mistake[Expecting List of Cat to be a List of Animal]
A `List<Cat>` cannot be passed as a `List<Animal>`. If the method only reads, let it receive `IEnumerable<Animal>`.
:::

## Practice {#practice}

::exercise{slug="cs-generic-stack"}

::exercise{slug="cs-predict-generic"}

::exercise{slug="cs-refactor-generic"}

::exercise{slug="cs-choose-constraint"}

::exercise{slug="cs-pagination"}

## Check your knowledge {#check}

::knowledge-check
