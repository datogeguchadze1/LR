---
title: "პროექტი: ხარჯების აღრიცხვა"
summary: ყველაფერი ერთ პროგრამაში. ბრძანებების ხაზისთვის ხარჯების აღმრიცხველს დაგეგმავ, პატარა ნაბიჯებით ააწყობ მოდელისგან, საცავისგან, ლოგიკისა და ბრძანებებისგან, შეამოწმებ და გადასაცემ პროგრამად აქცევ.
objectives:
  - პროგრამის დაყოფა მკაფიო ამოცანების მქონე ნაწილებად
  - ნაბიჯ-ნაბიჯ აწყობა ისე, რომ ყოველი ნაბიჯის შემდეგ რაღაც მუშაობდეს
  - ლოგიკის ტესტირება ფაილებისა და კონსოლის გარეშე
  - მზა პროგრამის გამოქვეყნება
---

## რატომ პროექტი {#why}

ნაწილები უკვე იცი: record-ები, LINQ, ფაილები, შაბლონები, ტესტები. ნამდვილი ოსტატობა მათი ისე შეერთებაა, რომ პროგრამა ნახევარი წლის შემდეგაც გასაგები იყოს. ეს გაკვეთილი ერთ პროგრამას თავიდან ბოლომდე აწყობს და გზადაგზა გადაწყვეტილებებს ხსნის.

:::beginner
ჯერ კითხვა ჩნდება, რა უნდა შეეძლოს პროგრამას. დაწერე ეს მომხმარებელთან საუბრის სახით, კოდის პირველ ხაზამდე:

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

აქედან ნაწილები უკვე ჩანს:

| ნაწილი        | ამოცანა                               | რა იცის                    |
| ------------- | ------------------------------------- | -------------------------- |
| `Expense`     | ერთი ხარჯი                            | არაფერი                    |
| `ExpenseBook` | დამატება, წაშლა, ანგარიში, წესები     | `Expense`, საცავი          |
| `JsonStore`   | ფაილის წაკითხვა და ჩაწერა             | ფაილი და JSON              |
| `Commands`    | ტექსტის გაგება და პასუხის ფორმულირება | `ExpenseBook`              |
| `Program`     | ნაწილების შეერთება, წაკითხვა, ბეჭდვა  | ყველა                      |

ყოველ ნაწილს ერთი ამოცანა აქვს. თუ ფაილის ფორმატი შეიცვალა, ეს მხოლოდ `JsonStore`-ს ეხება. თუ მოგვიანებით ვებგვერდი დაგჭირდა, ის `Commands`-ს ჩაანაცვლებს, ყველაფერი დანარჩენი კი რჩება.

ყველაზე პატარა მომუშავე ვერსიას ამ ნაწილებიდან მხოლოდ ერთი აქვს:

```csharp title="start.cs" runnable
var expense = new Expense(1, new DateOnly(2026, 5, 1), "food", 12.50m);
Console.WriteLine($"Added #{expense.Id}: {expense.Category} {expense.Amount:F2}"); // Added #1: food 12.50

record Expense(int Id, DateOnly Date, string Category, decimal Amount);
```

დაიწყე ასეთი რამით, გაუშვი და შემდეგ პატარა ნაბიჯებით გააფართოვე. თუ რაღაც გაფუჭდა, გეცოდინება, რომ ბოლო ნაბიჯის ბრალია.
:::

:::deep

## სად არის წესების ადგილი? {#rules}

"თანხა დადებითი უნდა იყოს" საგნის წესია და არა კონსოლის. ის რომ `Commands`-ში იყოს, მოგვიანებით აწყობილი ვებგვერდი უარყოფით თანხებს შეინახავდა. ამიტომ წესის ადგილი `ExpenseBook`-შია, სადაც მას ვერავინ აუვლის გვერდს. `Commands` მხოლოდ იმას ამოწმებს, საერთოდ რიცხვია თუ არა ტექსტი, რადგან ეს შეყვანის საკითხია.

დაყოფის კარგი შემოწმება: შეგიძლია კლასის ერთი წინადადებით აღწერა "და"-ს გარეშე?

## ფაილიდან მონაცემთა ბაზამდე {#swap}

რადგან `ExpenseBook` მხოლოდ ინტერფეისს `IExpenseStore` იცნობს, მის ადგილას სხვა საცავის ჩასმა ლოგიკის შეცვლის გარეშე შეიძლება:

```csharp
class SqliteStore(ExpenseContext db) : IExpenseStore
{
    public List<Expense> Load() => [.. db.Expenses.AsNoTracking()];

    public void Save(IReadOnlyList<Expense> expenses) { ... }
}
```

თუმცა წინასწარ ათ ასეთ ინტერფეისს ნუ ააწყობ. აქ ის ღირს, რადგან ტესტებს თავიდანვე მეხსიერებაში არსებული საცავი სჭირდება.

## არგუმენტები საუბრის ნაცვლად {#args}

ბრძანებების ხაზის ბევრ პროგრამას არგუმენტებით იძახებენ: `expenses add food 12.50`. ისინი `Program.cs`-ში ცვლადში `args` არის. რადგან `Commands` მხოლოდ ტექსტს იღებს, ორივე გზა შესაძლებელია:

```csharp
if (args.Length > 0)
{
    Console.WriteLine(commands.Run(string.Join(' ', args)));
    return;
}
```

უფრო დიდი პროგრამებისთვის პაკეტი `System.CommandLine` დახმარების ტექსტებს, პარამეტრებსა და ავტოშევსებას გვთავაზობს.
:::

## ნაბიჯი 1: საცავი {#store}

საცავს ორი რამ შეუძლია: ყველაფრის ჩატვირთვა და ყველაფრის შენახვა. მისი ორი ვერსია არსებობს, ერთი ფაილისთვის და ერთი ტესტებისთვის:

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

`Save` ჯერ მეორე ფაილში წერს. თუ კომპიუტერი შუაში გაითიშა, ძველი მდგომარეობა კვლავ ადგილზეა.

## ნაბიჯი 2: ლოგიკა {#logic}

`ExpenseBook` იღებს საცავსა და დღევანდელი თარიღის ფუნქციას. ის წესებს ამოწმებს და ანგარიშს ითვლის:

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

ამ კლასში `Console` არ არის. ამიტომ მისი ტესტირება და მოგვიანებით ვებ აპლიკაციაში გამოყენება შეიძლება.

## ნაბიჯი 3: ტესტები {#tests}

ლოგიკა მეხსიერებაში არსებული საცავითა და ფიქსირებული თარიღით მოწმდება. xUnit-იან პროექტში ეს ასე გამოიყურება:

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

:::note[თუ JavaScript იცი]
- დაყოფა ისეთივეა, როგორც კარგ TypeScript პროექტში: სუფთა ლოგიკა შუაში, ფაილები და კონსოლი კიდეზე.
- `dotnet new sln` ქმნის **solution**-ს, რომელიც რამდენიმე პროექტს აერთიანებს, npm-ის workspaces-ის მსგავსად.
- `dotnet publish` შეესაბამება bundler-ით აწყობას, ოღონდ შეუძლია ერთი შესრულებადი ფაილის შექმნა, რომელსაც დაყენებული .NET არ სჭირდება.
:::

## რეალურ პროგრამაში {#uses}

აი მზა პროგრამა ყველა ნაწილით. ხაზები `// input:`-ით ის არის, რასაც მომხმარებელი კრეფს:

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

საკუთარ კომპიუტერზე ქმნი პროექტებს, უშვებ ტესტებს და აწყობ გადასაცემ პროგრამას:

```bash
dotnet new sln -n Expenses
dotnet new console -n Expenses.App
dotnet new xunit -n Expenses.Tests
dotnet sln add Expenses.App Expenses.Tests
dotnet add Expenses.Tests reference Expenses.App
dotnet test
dotnet publish Expenses.App -c Release -r win-x64 --self-contained -p:PublishSingleFile=true
```

ბოლო ბრძანება ერთ `.exe` ფაილს ქმნის, რომელიც დაყენებული .NET-ის გარეშე მუშაობს. სხვა სისტემებისთვის არსებობს `linux-x64` და `osx-arm64`.

**იდეები გასაგრძელებლად:** ყოველთვიური ბიუჯეტი გაფრთხილებით, ექსპორტი CSV-ში, ბრძანება `list` ფილტრით, ან ვებ API იმავე `ExpenseBook`-ის თავზე.

## ხშირი შეცდომები {#mistakes}

:::mistake[ყველაფრის წინასწარ დაგეგმვა]
ვინც პირველი ხაზის გაშვებამდე ოც კლასს აპროექტებს, ჩვეულებრივ არასწორებს აპროექტებს. ააწყვე უმცირესი ვერსია, რომელიც რაღაც სასარგებლოს აკეთებს, და გაზრდა აცადე.
:::

:::mistake[Console.WriteLine ლოგიკაში]
როგორც კი გამოთვლა რამეს თავად ბეჭდავს, მისი ტესტირება და ხელახლა გამოყენება აღარ შეიძლება. შედეგი დააბრუნე, ბეჭდვა კი ყველაზე გარე ფენას მიანდე.
:::

:::mistake[მხოლოდ ხელით ტესტირება]
ყოველი ცვლილების შემდეგ ყველაფრის ხელით გამოცდა მალე დამღლელი ხდება და აღარავინ აკეთებს. ლოგიკის ხუთ ტესტს ათი წუთი სჭირდება და სამუდამოდ რჩება.
:::

:::mistake[დაუსრულებლობა]
პატარა დასრულებული პროგრამა მეტს გასწავლის, ვიდრე დიდი დაუსრულებელი. წინასწარ გადაწყვიტე, რა შეუძლია პირველ ვერსიას, და ყველა სხვა იდეა სიაში ჩაწერე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-monthly-report"}

::exercise{slug="cs-predict-restart"}

::exercise{slug="cs-fix-expense-ids"}

::exercise{slug="cs-choose-layer"}

::exercise{slug="cs-expense-tracker"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
