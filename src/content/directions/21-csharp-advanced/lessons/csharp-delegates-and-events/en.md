---
title: Lambdas, Delegates and Events
summary: Pass on code like a value. You will store functions in variables, hand them to other methods, understand what a lambda remembers, and let objects report that something has happened.
objectives:
  - Store and pass on functions with Func and Action
  - Write lambda expressions and method references
  - Explain which variables a lambda captures
  - Define an event, subscribe to it and unsubscribe
---

## Why pass on functions {#why}

Sorting by price, by name, by date: the procedure is always the same, and only the question "what do I compare?" changes. Instead of writing three sorting methods, you give one method a small function that answers this question. The whole of LINQ, which you will learn next, is built on this idea.

:::beginner
A **lambda expression** is a function without a name. On the left of `=>` stand the parameters, and on the right the result:

```csharp title="lambda.cs" runnable
Func<int, int> twice = x => x * 2;
Func<int, int, int> add = (a, b) => a + b;

Console.WriteLine(twice(5)); // 10
Console.WriteLine(add(2, 3)); // 5
```

`Func<int, int>` is the type of the variable: a function that receives an `int` and returns an `int`. The **last** type is always the result.

A function without a result is an `Action`:

```csharp title="action.cs" runnable
Action<string> greet = name => Console.WriteLine($"Hello, {name}!");

greet("Nino"); // Hello, Nino!
greet("Luka"); // Hello, Luka!
```

You have used lambdas before: `queue.RemoveAll(name => name.Length == 4)` hands over a function that answers for each element whether it should go.
:::

:::deep

## What a delegate is {#delegate-type}

`Func` and `Action` are **delegates**, types for references to methods. You can also define one yourself, if a name of its own makes the code clearer:

```csharp runnable
PriceRule half = price => price / 2;
Console.WriteLine(half(9m)); // 4.5

delegate decimal PriceRule(decimal price);
```

A delegate can contain several methods. `+=` adds one, and a call executes them all in turn. Events make use of this:

```csharp runnable
Action steps = () => Console.WriteLine("first");
steps += () => Console.WriteLine("second");
steps();
```

If a delegate with several methods has a result, you get only that of the last one.

## Closures {#closures}

A lambda may use variables from its surroundings. It captures the **variable**, not its value at that moment:

```csharp runnable
int factor = 2;
Func<int, int> multiply = x => x * factor;

factor = 10;
Console.WriteLine(multiply(3)); // 30
```

The compiler creates a hidden class for this, in which the variable lives on. So a counter can keep its state although the method that created it has long ended:

```csharp runnable
Func<int> CreateCounter()
{
    int count = 0;
    return () => ++count;
}

var a = CreateCounter();
var b = CreateCounter();
Console.WriteLine($"{a()} {a()} {b()}"); // 1 2 1
```

With `static` in front of the lambda, the compiler forbids capturing.

## The trap with loops {#loop-trap}

The variable of a `for` loop exists only once for all rounds, that of a `foreach` loop is new in each round:

```csharp runnable
var fromFor = new List<Func<int>>();
for (int i = 0; i < 3; i++)
{
    fromFor.Add(() => i);
}

var fromForeach = new List<Func<int>>();
foreach (int i in new[] { 0, 1, 2 })
{
    fromForeach.Add(() => i);
}

Console.WriteLine(string.Join(" ", fromFor.Select(f => f()))); // 3 3 3
Console.WriteLine(string.Join(" ", fromForeach.Select(f => f()))); // 0 1 2
```

In a `for` loop, copy the value into a variable of its own first: `int copy = i;`.
:::

## Handing over functions {#passing}

A method can receive a function as a parameter and call it when needed:

```csharp title="passing.cs" runnable
List<int> numbers = [1, 8, 3, 12];

Console.WriteLine(CountWhere(numbers, n => n > 5)); // 2
Console.WriteLine(CountWhere(numbers, n => n % 2 == 1)); // 2
Console.WriteLine(CountWhere(numbers, IsSmall)); // 2

int CountWhere(List<int> items, Func<int, bool> condition)
{
    int count = 0;
    foreach (int item in items)
    {
        if (condition(item))
        {
            count++;
        }
    }
    return count;
}

bool IsSmall(int number) => number < 5;
```

Instead of a lambda, you can hand over the name of a method, without parentheses. `IsSmall` means the method, and `IsSmall(3)` its result.

Many methods of .NET work in this way:

```csharp title="sort.cs" runnable
List<string> words = ["water", "tea", "coffee"];

words.Sort((a, b) => a.Length.CompareTo(b.Length));
Console.WriteLine(string.Join(" ", words)); // tea water coffee

words.ForEach(Console.WriteLine);
Console.WriteLine(words.Exists(w => w.StartsWith('c'))); // True
```

If a lambda needs several statements, it gets braces and `return`:

```csharp title="block.cs" runnable
Func<int, string> describe = n =>
{
    string size = n > 100 ? "large" : "small";
    return $"{n} is {size}";
};

Console.WriteLine(describe(250)); // 250 is large
```

## Returning functions {#returning}

A method can also create a function and return it:

```csharp title="returning.cs" runnable
Func<decimal, decimal> summer = Discount(20);
Func<decimal, decimal> member = Discount(5);

Console.WriteLine(summer(50m)); // 40
Console.WriteLine(member(summer(50m))); // 38

Func<decimal, decimal> Discount(int percent) => price => price * (100 - percent) / 100;
```

The returned function remembers its `percent`. This is called a **closure**.

## Events {#events}

Sometimes an object does not know who is interested in a change. It announces that something has happened, and whoever wants to can listen. This is what an **event** is for:

```csharp title="event.cs" runnable
var product = new Product("tea", 3.50m);

product.PriceChanged += (sender, e) => Console.WriteLine($"{e.Old} became {e.New}");
product.PriceChanged += OnPriceChanged;

product.Price = 4m; // both listeners are called
product.PriceChanged -= OnPriceChanged;
product.Price = 5m;

void OnPriceChanged(object? sender, PriceChangedEventArgs e)
{
    if (e.New > e.Old)
    {
        Console.WriteLine("More expensive!");
    }
}

class PriceChangedEventArgs(decimal old, decimal @new) : EventArgs
{
    public decimal Old { get; } = old;
    public decimal New { get; } = @new;
}

class Product(string name, decimal price)
{
    public event EventHandler<PriceChangedEventArgs>? PriceChanged;

    public string Name { get; } = name;

    public decimal Price
    {
        get;
        set
        {
            decimal old = field;
            field = value;
            if (old != value)
            {
                PriceChanged?.Invoke(this, new PriceChangedEventArgs(old, value));
            }
        }
    } = price;
}
```

- `event EventHandler<...>? PriceChanged` declares the event. As long as nobody listens, it is `null`, hence `?.Invoke`.
- `+=` subscribes, and `-=` unsubscribes.
- By convention, a listener receives the sender and an object with details.

`event` ensures that only the class itself can trigger the event. From outside, only `+=` and `-=` are possible.

:::note[Coming from JavaScript]
- Lambdas look like arrow functions: `x => x * 2`. The type of the variable (`Func<int, int>`) must be known, though.
- `+=` on an event corresponds to `addEventListener`, and `-=` to `removeEventListener`. Here too, a lambda can be removed only if you have kept it in a variable.
- Closures work in the same way. But beware: `for (int i ...)` behaves like `var` in JavaScript, not like `let`.
:::

## In a real program {#uses}

```csharp title="validation.cs" runnable
var rules = new List<(string Message, Func<string, bool> IsValid)>
{
    ("at least 8 characters", p => p.Length >= 8),
    ("at least one digit", p => p.Any(char.IsDigit)),
    ("at least one capital letter", p => p.Any(char.IsUpper)),
};

foreach (string password in new[] { "tea", "Mountain7" })
{
    var problems = rules.Where(rule => !rule.IsValid(password)).Select(rule => rule.Message).ToList();
    Console.WriteLine(problems.Count == 0 ? "ok" : string.Join(", ", problems));
}
```

The rules are data. A new one is an additional line in the list, and the loop below remains unchanged.

## Common mistakes {#mistakes}

:::mistake[Calling instead of handing over]
`CountWhere(numbers, IsSmall())` tries to call the method immediately. Without parentheses, you hand it over: `CountWhere(numbers, IsSmall)`.
:::

:::mistake[Never unsubscribing]
An object with an event keeps all its listeners in memory. If a short-lived object listens to a long-lived one, call `-=` when it is no longer needed.
:::

:::mistake[Triggering an event without ?.]
`PriceChanged(this, e)` raises a `NullReferenceException` if nobody is listening. Use `PriceChanged?.Invoke(this, e)`.
:::

:::mistake[Lambdas that are too long]
If a lambda has more than a few lines, give it a name: a normal method can be read and tested more easily.
:::

## Practice {#practice}

::exercise{slug="cs-filter-function"}

::exercise{slug="cs-predict-closure"}

::exercise{slug="cs-fix-loop-capture"}

::exercise{slug="cs-choose-delegate"}

::exercise{slug="cs-stock-event"}

## Check your knowledge {#check}

::knowledge-check
