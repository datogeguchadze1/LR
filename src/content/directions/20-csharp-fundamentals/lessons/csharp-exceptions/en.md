---
title: Exceptions
summary: Files are missing, input is wrong, connections break. You will read error messages, react to exceptions with try and catch, raise your own, and make sure that resources are always released.
objectives:
  - Read an exception and its stack trace
  - Handle expected problems with try and catch
  - Raise exceptions with a helpful message
  - Clean up with finally and using
---

## Why programs need a plan for errors {#why}

Somebody types "three" instead of 3. A file has been deleted. A server does not answer. Such things happen in every program, and they are not the fault of the code. What matters is what happens next: a crash, a wrong result that nobody notices, or a clear message.

:::beginner
If something goes wrong, C# raises an **exception**. Without a plan for it, the program ends right there:

```csharp title="crash.cs" runnable
Console.WriteLine("Start"); // Start
int number = int.Parse("three"); // error
Console.WriteLine("This line is never reached");
```

The message names the kind of exception (`System.FormatException`), the reason, and the line.

`try` attempts something, and `catch` describes what happens if it fails:

```csharp title="try-catch.cs" runnable
try
{
    int number = int.Parse("three");
    Console.WriteLine(number * 2);
}
catch (FormatException)
{
    Console.WriteLine("Please enter a number."); // Please enter a number.
}

Console.WriteLine("The program goes on."); // The program goes on.
```

When the exception occurs, the rest of the `try` block is skipped.
:::

:::deep

## The way of an exception {#propagation}

If a method does not catch an exception, it goes on to the caller, then to the caller's caller, and so on. If nobody catches it, the program ends. The **stack trace** shows this way. The first line is the place where it happened:

```csharp runnable
Console.WriteLine(Average([]));

int Average(int[] numbers) => Divide(numbers.Sum(), numbers.Length);

int Divide(int a, int b) => a / b; // error
```

Therefore read a stack trace from the top until you find a line of your own code.

## Passing on correctly {#rethrow}

If you only want to log an exception and then pass it on, write `throw;` without a name. `throw e;` would start the stack trace anew, and the original place would be lost. If you raise a new exception instead, pass the old one along as the second argument. It is then available as `InnerException`:

```csharp runnable
try
{
    LoadSettings();
}
catch (InvalidOperationException e)
{
    Console.WriteLine(e.Message); // The settings are damaged
    Console.WriteLine(e.InnerException?.GetType().Name); // FormatException
}

void LoadSettings()
{
    try
    {
        int.Parse("abc");
    }
    catch (FormatException e)
    {
        throw new InvalidOperationException("The settings are damaged", e);
    }
}
```

## The cost {#cost}

A `try` block costs almost nothing, but raising an exception is thousands of times slower than an `if`. For things that happen all the time, such as wrong input, `TryParse` is better.
:::

## Different kinds {#kinds}

Every kind of exception is a class. Several `catch` blocks are checked from top to bottom, so the more specific ones stand first:

```csharp title="kinds.cs" runnable
foreach (string input in new[] { "8", "0", "abc", "99999999999" })
{
    try
    {
        Console.WriteLine(24 / int.Parse(input));
    }
    catch (DivideByZeroException)
    {
        Console.WriteLine("Division by zero");
    }
    catch (FormatException)
    {
        Console.WriteLine($"Not a number: {input}");
    }
    catch (Exception e)
    {
        Console.WriteLine($"Unexpected: {e.GetType().Name}");
    }
}
```

`e` is the exception object, with `e.Message` and `e.StackTrace`. `Exception` fits everything and therefore stands at the end.

Exceptions you meet often:

| Exception                     | Reason                                      |
| ----------------------------- | ------------------------------------------- |
| `FormatException`             | a text does not have the expected form      |
| `ArgumentException`           | an argument makes no sense                  |
| `IndexOutOfRangeException`    | a position outside of an array              |
| `KeyNotFoundException`        | a key is missing in a dictionary            |
| `NullReferenceException`      | access to a member of `null`                |
| `InvalidOperationException`   | the call does not fit the current state     |

With `when`, a `catch` block gets an additional condition: `catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.NotFound)`.

## Raising exceptions yourself {#throwing}

If a method cannot do its job, it should say so clearly instead of returning a wrong value:

```csharp title="throw.cs" runnable
Console.WriteLine(Discounted(80m, 25)); // 60
Console.WriteLine(Discounted(80m, 250));

decimal Discounted(decimal price, int percent)
{
    if (percent is < 0 or > 100)
    {
        throw new ArgumentOutOfRangeException(nameof(percent), "Must be between 0 and 100"); // error
    }
    return price * (100 - percent) / 100;
}
```

`nameof(percent)` gives the name as text and is adapted when the parameter is renamed. For frequent checks there are short forms:

```csharp title="guards.cs" runnable
void Register(string name, int age)
{
    ArgumentException.ThrowIfNullOrWhiteSpace(name); // error
    ArgumentOutOfRangeException.ThrowIfNegative(age);
    Console.WriteLine($"{name} is registered");
}

Register("Nino", 27); // Nino is registered
Register("  ", 27);
```

## Your own exceptions {#custom}

For problems of your own domain, a class of your own is worthwhile. Callers can then catch exactly this problem and read further details:

```csharp title="custom.cs" runnable
try
{
    Pay(balance: 20m, price: 50m);
}
catch (NotEnoughMoneyException e)
{
    Console.WriteLine($"{e.Message}, {e.Missing} GEL are missing"); // Payment refused, 30 GEL are missing
}

void Pay(decimal balance, decimal price)
{
    if (price > balance)
    {
        throw new NotEnoughMoneyException(price - balance);
    }
}

class NotEnoughMoneyException(decimal missing) : Exception("Payment refused")
{
    public decimal Missing { get; } = missing;
}
```

`: Exception` means that the class is a special kind of `Exception`. This is called inheritance and has its own lesson.

## Always cleaning up {#finally}

A `finally` block is executed in every case, whether or not there was an exception. For files and connections, `using` is shorter: it closes them automatically at the end of the block.

```csharp title="using.cs" runnable
try
{
    using var file = new StreamWriter("notes.txt");
    file.WriteLine("first line");
    throw new InvalidOperationException("Something went wrong");
}
catch (InvalidOperationException e)
{
    Console.WriteLine(e.Message); // Something went wrong
}
finally
{
    Console.WriteLine("Done"); // Done
}

Console.WriteLine(File.ReadAllText("notes.txt").Trim()); // first line
```

In spite of the exception, the file was closed and the line is stored. `using` works with every class that has a method `Dispose`.

:::note[Coming from JavaScript]
- `catch` can be limited to one kind of exception. Everything else goes on by itself, so `if (e instanceof ...)` is not needed.
- You can only throw objects of the class `Exception`, not text.
- A position outside of an array or a missing key raises an exception. Errors show up earlier than with `undefined`.
- `using` has existed in JavaScript only for a short time. In C# it is used for everything that has to be closed.
:::

## In a real program {#uses}

```csharp title="import.cs" runnable
string[] lines = ["tea;3.50", "cake", "juice;abc", "coffee;12"];
var prices = new Dictionary<string, decimal>();
var problems = new List<string>();

for (int i = 0; i < lines.Length; i++)
{
    try
    {
        (string name, decimal price) = ParseLine(lines[i]);
        prices[name] = price;
    }
    catch (FormatException e)
    {
        problems.Add($"Line {i + 1}: {e.Message}");
    }
}

Console.WriteLine($"{prices.Count} imported, {problems.Count} refused"); // 2 imported, 2 refused
Console.WriteLine(problems[0]); // Line 2: Two fields expected
Console.WriteLine(problems[1]); // Line 3: 'abc' is not a price

(string, decimal) ParseLine(string line)
{
    string[] fields = line.Split(';');
    if (fields.Length != 2)
    {
        throw new FormatException("Two fields expected");
    }
    if (!decimal.TryParse(fields[1], out decimal price))
    {
        throw new FormatException($"'{fields[1]}' is not a price");
    }
    return (fields[0], price);
}
```

One damaged line does not stop the import, and the messages tell people exactly where to look.

## Common mistakes {#mistakes}

:::mistake[An empty catch]
`catch { }` hides every problem, including your own typing errors. Print a message at least, or do not catch at all.
:::

:::mistake[Catching everything]
`catch (Exception)` around large blocks makes unexpected errors look like expected ones. Catch the kinds that you can really handle.
:::

:::mistake[Exceptions as a replacement for if]
If a missing key or wrong input is a normal case, use `TryGetValue` or `TryParse`.
:::

:::mistake[A message without details]
"Error" helps nobody. Say what was expected and what came: `'abc' is not a price`.
:::

## Practice {#practice}

::exercise{slug="cs-safe-quantity"}

::exercise{slug="cs-predict-finally"}

::exercise{slug="cs-fix-catch"}

::exercise{slug="cs-choose-exception"}

::exercise{slug="cs-retry"}

## Check your knowledge {#check}

::knowledge-check
