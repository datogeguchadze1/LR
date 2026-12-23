---
title: "Project: An Expense Tracker"
summary: Everything together in one program. You will plan an expense tracker for the command line, build it in small steps from model, storage, logic and commands, test it, and turn it into a program you can pass on.
objectives:
  - Divide a program into parts with clear tasks
  - Build it step by step, with something that runs after each step
  - Test the logic without files and without a console
  - Publish a finished program
---

## Why a project {#why}

You know the parts: records, LINQ, files, patterns, tests. The real skill is putting them together so that the program is still understandable after half a year. This lesson builds one from beginning to end, and explains the decisions along the way.

:::beginner
First comes the question of what the program should be able to do. Write it down as a conversation with the user, before the first line of code:

```text
> add food 12.50
Added #1: food 12.50
> add travel 30
Added #2: travel 30.00
> report
travel     30.00
food       12.50
total      42.50
> quit
```

From this, you can read off the parts:

| Part          | Task                                  | Knows about                |
| ------------- | ------------------------------------- | -------------------------- |
| `Expense`     | one expense                           | nothing                    |
| `ExpenseBook` | add, remove, report, check rules      | `Expense`, the storage     |
| `JsonStore`   | read and write the file               | the file and JSON          |
| `Commands`    | understand text and formulate answers | `ExpenseBook`              |
| `Program`     | connect the parts, read and print     | all of them                |

Each part has one task. If the format of the file changes, only `JsonStore` is affected. If there is to be a web page later, it replaces `Commands`, and everything else remains.

The smallest version that runs has only one of these parts:

```csharp title="start.cs" runnable
var expense = new Expense(1, new DateOnly(2026, 5, 1), "food", 12.50m);
Console.WriteLine($"Added #{expense.Id}: {expense.Category} {expense.Amount:F2}"); // Added #1: food 12.50

record Expense(int Id, DateOnly Date, string Category, decimal Amount);
```

Start with something like this, run it, and then extend it in small steps. If something breaks, you know that it was the last step.
:::

:::deep

## Where do rules belong? {#rules}

"The amount must be positive" is a rule of the subject, not of the console. If it were in `Commands`, a web page built later could store negative amounts. So the rule belongs in `ExpenseBook`, where nobody can get past it. `Commands` only checks whether the text is a number at all, because that is a question of input.

A good test for the division: could you describe the class in one sentence without "and"?

## From a file to a database {#swap}

Because `ExpenseBook` knows only the interface `IExpenseStore`, another storage can be put in its place without changing the logic:

```csharp
class SqliteStore(ExpenseContext db) : IExpenseStore
{
    public List<Expense> Load() => [.. db.Expenses.AsNoTracking()];

    public void Save(IReadOnlyList<Expense> expenses) { ... }
}
```

However, do not build ten such interfaces in advance. Here it is worthwhile, since the tests need a storage in memory from the very beginning.

## Arguments instead of a conversation {#args}

Many command-line programs are called with arguments: `expenses add food 12.50`. They are in the variable `args` in `Program.cs`. Because `Commands` receives only text, both ways are possible:

```csharp
if (args.Length > 0)
{
    Console.WriteLine(commands.Run(string.Join(' ', args)));
    return;
}
```

For larger programs, the package `System.CommandLine` provides help texts, options and completion.
:::

## Step 1: storage {#store}

The storage can do two things: load everything and save everything. There are two versions of it, one for the file and one for tests:

```csharp title="store.cs" runnable
using System.Text.Json;

IExpenseStore store = new JsonStore("expenses.json");
Console.WriteLine(store.Load().Count); // 0

store.Save([new Expense(1, new DateOnly(2026, 5, 1), "food", 12.50m)]);
Console.WriteLine(store.Load()[0].Category); // food

record Expense(int Id, DateOnly Date, string Category, decimal Amount);

interface IExpenseStore
{
    List<Expense> Load();
    void Save(IReadOnlyList<Expense> expenses);
}

class JsonStore(string path) : IExpenseStore
{
    public List<Expense> Load() => File.Exists(path)
        ? JsonSerializer.Deserialize<List<Expense>>(File.ReadAllText(path), JsonSerializerOptions.Web) ?? []
        : [];

    public void Save(IReadOnlyList<Expense> expenses)
    {
        File.WriteAllText(path + ".tmp", JsonSerializer.Serialize(expenses, JsonSerializerOptions.Web));
        File.Move(path + ".tmp", path, overwrite: true);
    }
}

class MemoryStore : IExpenseStore
{
    private List<Expense> _expenses = [];

    public List<Expense> Load() => [.. _expenses];

    public void Save(IReadOnlyList<Expense> expenses) => _expenses = [.. expenses];
}
```

`Save` writes to a second file first. If the computer crashes in the middle, the old state is still there.

## Step 2: the logic {#logic}

`ExpenseBook` receives the storage and a function for today's date. It checks the rules and calculates the report:

```csharp title="book.cs" runnable
var book = new ExpenseBook(new MemoryStore(), () => new DateOnly(2026, 5, 1));
book.Add("food", 12.50m);
book.Add("travel", 30m);
book.Add("food", 7.50m);

foreach ((string category, decimal total) in book.Report())
{
    Console.WriteLine($"{category}: {total}");
}

Console.WriteLine(book.Remove(2)); // True
Console.WriteLine(book.Add("fun", 5m).Id); // 4

record Expense(int Id, DateOnly Date, string Category, decimal Amount);

interface IExpenseStore
{
    List<Expense> Load();
    void Save(IReadOnlyList<Expense> expenses);
}

class MemoryStore : IExpenseStore
{
    private List<Expense> _expenses = [];

    public List<Expense> Load() => [.. _expenses];

    public void Save(IReadOnlyList<Expense> expenses) => _expenses = [.. expenses];
}

class ExpenseBook(IExpenseStore store, Func<DateOnly> today)
{
    private readonly List<Expense> _expenses = store.Load();

    public Expense Add(string category, decimal amount)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(category);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);

        int id = _expenses.Count == 0 ? 1 : _expenses.Max(e => e.Id) + 1;
        var expense = new Expense(id, today(), category.ToLowerInvariant(), amount);
        _expenses.Add(expense);
        store.Save(_expenses);
        return expense;
    }

    public bool Remove(int id)
    {
        bool removed = _expenses.RemoveAll(e => e.Id == id) > 0;
        if (removed)
        {
            store.Save(_expenses);
        }
        return removed;
    }

    public List<(string Category, decimal Total)> Report() =>
        [.. _expenses
            .GroupBy(e => e.Category)
            .Select(group => (Category: group.Key, Total: group.Sum(e => e.Amount)))
            .OrderByDescending(row => row.Total)];
}
```

There is no `Console` in this class. That is why it can be tested, and used later in a web application.

## Step 3: tests {#tests}

The logic is tested with the storage in memory and a fixed date. In a project with xUnit, it looks like this:

```csharp
public class ExpenseBookTests
{
    private readonly MemoryStore _store = new();

    private ExpenseBook CreateBook() => new(_store, () => new DateOnly(2026, 5, 1));

    [Fact]
    public void Report_adds_up_per_category()
    {
        ExpenseBook book = CreateBook();
        book.Add("food", 10m);
        book.Add("Food", 5m);

        Assert.Equal([("food", 15m)], book.Report());
    }

    [Fact]
    public void Expenses_survive_a_restart()
    {
        CreateBook().Add("food", 10m);

        Assert.Single(CreateBook().Report());
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public void Rejects_amounts_that_are_not_positive(int amount)
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => CreateBook().Add("food", amount));
    }
}
```

:::note[Coming from JavaScript]
- The division is the same as in a good TypeScript project: pure logic in the middle, files and console at the edge.
- `dotnet new sln` creates a **solution** that holds several projects together, similar to workspaces in npm.
- `dotnet publish` corresponds to a build with a bundler, but can produce a single executable file that needs no installed .NET.
:::

## In a real program {#uses}

Here is the finished program with all its parts. The lines with `// input:` are what the user types:

```csharp title="expenses.cs" runnable
// file: Program.cs
// input: add food 12.50
// input: add travel 30
// input: add food 7.50
// input: add food lots
// input: remove 2
// input: report
// input: quit
var book = new ExpenseBook(new JsonStore("expenses.json"), () => DateOnly.FromDateTime(DateTime.Now));
var commands = new Commands(book);

while (Console.ReadLine() is { } line && line != "quit")
{
    Console.WriteLine($"> {line}");
    Console.WriteLine(commands.Run(line));
}

// file: Commands.cs
using System.Globalization;

class Commands(ExpenseBook book)
{
    public string Run(string line)
    {
        try
        {
            return line.Split(' ', StringSplitOptions.RemoveEmptyEntries) switch
            {
                ["add", var category, var text] when TryAmount(text, out decimal amount) => Added(book.Add(category, amount)),
                ["add", ..] => "Usage: add food 12.50",
                ["remove", var text] when int.TryParse(text, out int id) => book.Remove(id) ? "Removed" : $"There is no #{id}",
                ["report"] => Report(),
                _ => "Commands: add, remove, report, quit",
            };
        }
        catch (ArgumentException)
        {
            return "The amount must be positive";
        }
    }

    private static bool TryAmount(string text, out decimal amount) =>
        decimal.TryParse(text, CultureInfo.InvariantCulture, out amount);

    private static string Added(Expense expense) => $"Added #{expense.Id}: {expense.Category} {expense.Amount:F2}";

    private string Report()
    {
        var rows = book.Report();
        var lines = rows.Append(("total", rows.Sum(row => row.Total)));
        return string.Join("\n", lines.Select(row => $"{row.Item1,-10}{row.Item2,8:F2}"));
    }
}

// file: ExpenseBook.cs
record Expense(int Id, DateOnly Date, string Category, decimal Amount);

class ExpenseBook(IExpenseStore store, Func<DateOnly> today)
{
    private readonly List<Expense> _expenses = store.Load();

    public Expense Add(string category, decimal amount)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);
        int id = _expenses.Count == 0 ? 1 : _expenses.Max(e => e.Id) + 1;
        var expense = new Expense(id, today(), category.ToLowerInvariant(), amount);
        _expenses.Add(expense);
        store.Save(_expenses);
        return expense;
    }

    public bool Remove(int id)
    {
        bool removed = _expenses.RemoveAll(e => e.Id == id) > 0;
        if (removed)
        {
            store.Save(_expenses);
        }
        return removed;
    }

    public List<(string Category, decimal Total)> Report() =>
        [.. _expenses
            .GroupBy(e => e.Category)
            .Select(group => (Category: group.Key, Total: group.Sum(e => e.Amount)))
            .OrderByDescending(row => row.Total)];
}

// file: JsonStore.cs
using System.Text.Json;

interface IExpenseStore
{
    List<Expense> Load();
    void Save(IReadOnlyList<Expense> expenses);
}

class JsonStore(string path) : IExpenseStore
{
    public List<Expense> Load() => File.Exists(path)
        ? JsonSerializer.Deserialize<List<Expense>>(File.ReadAllText(path), JsonSerializerOptions.Web) ?? []
        : [];

    public void Save(IReadOnlyList<Expense> expenses) =>
        File.WriteAllText(path, JsonSerializer.Serialize(expenses, JsonSerializerOptions.Web));
}
```

On your own computer, you create the projects, run the tests and build a program to pass on:

```bash
dotnet new sln -n Expenses
dotnet new console -n Expenses.App
dotnet new xunit -n Expenses.Tests
dotnet sln add Expenses.App Expenses.Tests
dotnet add Expenses.Tests reference Expenses.App
dotnet test
dotnet publish Expenses.App -c Release -r win-x64 --self-contained -p:PublishSingleFile=true
```

The last command produces a single `.exe` file that runs without an installed .NET. For other systems, there are `linux-x64` and `osx-arm64`.

**Ideas for continuing:** a monthly budget with a warning, an export as CSV, a `list` command with a filter, or a web API on top of the same `ExpenseBook`.

## Common mistakes {#mistakes}

:::mistake[Planning everything first]
Whoever designs twenty classes before the first line runs usually designs the wrong ones. Build the smallest version that does something useful, and let it grow.
:::

:::mistake[Console.WriteLine in the logic]
As soon as a calculation prints something itself, it can no longer be tested or reused. Return the result, and let the outermost layer print it.
:::

:::mistake[Testing by hand only]
Trying out everything by hand after each change is soon too much trouble, and then nobody does it. Five tests for the logic take ten minutes and last for ever.
:::

:::mistake[Never finishing]
A small finished program teaches more than a large unfinished one. Decide beforehand what version 1 can do, and write all other ideas on a list.
:::

## Practice {#practice}

::exercise{slug="cs-monthly-report"}

::exercise{slug="cs-predict-restart"}

::exercise{slug="cs-fix-expense-ids"}

::exercise{slug="cs-choose-layer"}

::exercise{slug="cs-expense-tracker"}

## Check your knowledge {#check}

::knowledge-check
