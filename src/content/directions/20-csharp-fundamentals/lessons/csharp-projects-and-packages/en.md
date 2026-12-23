---
title: Projects, Namespaces and Packages
summary: From a single file to a real project. You will create and run a project on your computer, distribute code among files and namespaces, and use ready-made packages from NuGet.
objectives:
  - Create, run and publish a project with the dotnet command
  - Distribute classes among files and namespaces
  - Decide between public, internal and private
  - Add packages from NuGet and keep them up to date
---

## Why more than one file {#why}

A program of fifty lines fits into one file. With five thousand lines, nobody finds anything any more, and two people cannot work on it at the same time without getting in each other's way. A **project** divides the code into files, gives it an order, and records which other libraries it needs.

:::beginner
On your computer, you need the **.NET SDK** from [dotnet.microsoft.com](https://dotnet.microsoft.com). Then you create a project in the terminal:

```bash
dotnet new console -n Shop
cd Shop
dotnet run
```

`dotnet new console` creates a folder with two files: `Program.cs` with your code, and `Shop.csproj`, which describes the project. `dotnet run` compiles and starts it.

Each class gets its own file with the same name. On this page, a line `// file:` marks where a new file begins:

```csharp title="two-files.cs" runnable
// file: Program.cs
var product = new Product("tea", 3.50m);
Console.WriteLine(product.Label()); // tea: 3.50 GEL

// file: Product.cs
class Product(string name, decimal price)
{
    public string Label() => $"{name}: {price} GEL";
}
```

You do not have to connect the files. All `.cs` files in the folder of a project belong together automatically. Only one of them, usually `Program.cs`, may contain statements outside of classes.
:::

:::deep

## What build produces {#build-output}

`dotnet build` puts the result into `bin/Debug/net10.0/`. `Shop.dll` contains your program as IL code, and next to it are all packages. The folder `obj` contains intermediate results. Neither folder belongs into Git. `dotnet new gitignore` creates a suitable `.gitignore`.

For passing a program on, use `dotnet publish -c Release`. With `--self-contained`, the .NET runtime is included, so the computer of the user does not need to have .NET installed.

## Several projects: solutions {#solutions}

Larger programs consist of several projects, for example one for the logic, one for the web server, and one for the tests. A **solution** keeps them together:

```bash
dotnet new sln -n Shop
dotnet new classlib -n Shop.Core
dotnet new console -n Shop.App
dotnet sln add Shop.Core Shop.App
dotnet add Shop.App reference Shop.Core
```

Now `Shop.App` may use the public classes of `Shop.Core`, but not the other way round. That keeps the logic independent of the surface.

## One file without a project {#file-based}

For small scripts, one file is enough since .NET 10. Packages are named in the file itself:

```csharp title="hello.cs"
#:package Humanizer@2.14.1

using Humanizer;

Console.WriteLine(TimeSpan.FromMinutes(95).Humanize(precision: 2));
```

`dotnet run hello.cs` starts it. When the script grows, `dotnet project convert hello.cs` makes a project out of it.
:::

## The project file {#csproj}

```xml title="Shop.csproj"
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net10.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

</Project>
```

- `OutputType` says that a program that can be started is to be created, not a library.
- `TargetFramework` is the version of .NET.
- `ImplicitUsings` makes frequently used namespaces such as `System.Linq` available without `using`.
- `Nullable` switches on the null checks from the previous lesson.

A line worth adding is `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`. Then no warning remains unnoticed.

## Namespaces {#namespaces}

A **namespace** is a surname for classes. Two libraries may both have a class `Order`, as long as they are in different namespaces. The declaration stands at the top of the file, and `using` makes the classes of another namespace available:

```csharp title="namespaces.cs" runnable
// file: Program.cs
using Shop.Orders;

var order = new Order(3);
Console.WriteLine(order.Describe()); // Order with 3 items
Console.WriteLine(order.GetType()); // Shop.Orders.Order

// file: Orders/Order.cs
namespace Shop.Orders;

public class Order(int items)
{
    public string Describe() => $"Order with {items} items";
}
```

By convention, the namespace follows the folder: `Orders/Order.cs` in the project `Shop` belongs to `Shop.Orders`.

If the `using` is missing, the class is not found:

```csharp title="missing-using.cs" runnable
// file: Program.cs
var order = new Order(3); // error
Console.WriteLine(order);

// file: Orders/Order.cs
namespace Shop.Orders;

public class Order(int items)
{
    public int Items { get; } = items;
}
```

`The type or namespace name 'Order' could not be found (are you missing a using directive or an assembly reference?)` You will meet this message often. The editor offers the right `using` when you click on the light bulb.

## Who may see what {#access}

| Keyword    | Visible                          |
| ---------- | -------------------------------- |
| `public`   | everywhere, in other projects as well |
| `internal` | only within the same project     |
| `private`  | only within the same class       |

A class without a keyword is `internal`, and a member without a keyword is `private`. What is `public` in a library is a promise to others, so keep it small.

## Packages from NuGet {#nuget}

Nobody writes everything themselves. **NuGet** is the collection of ready-made packages for .NET, and you can search it at [nuget.org](https://www.nuget.org). A command adds a package to the project:

```bash
dotnet add package CsvHelper
```

In the project file, there is now an additional line:

```xml title="Shop.csproj"
<ItemGroup>
  <PackageReference Include="CsvHelper" Version="33.0.1" />
</ItemGroup>
```

Anyone who gets your project does not need to install anything by hand: `dotnet run` downloads what is listed there.

A foreign package runs with all the rights of your program. Look at the number of downloads, the date of the last version and the source code before you add one. These commands show what is out of date and where security problems are known:

```bash
dotnet list package --outdated
dotnet list package --vulnerable
```

For this page, packages are not available. But the libraries that belong to .NET itself, such as JSON, files and dates, work here as well.

## The most important commands {#commands}

| Command                      | What it does                             |
| ---------------------------- | ---------------------------------------- |
| `dotnet new list`            | show all templates                       |
| `dotnet run`                 | compile and start                        |
| `dotnet watch`               | start again after each change            |
| `dotnet build`               | only compile                             |
| `dotnet test`                | run the tests                            |
| `dotnet format`              | format the code uniformly                |
| `dotnet publish -c Release`  | prepare the program for passing on       |

:::note[Coming from JavaScript]
- `.csproj` corresponds to `package.json`, NuGet to npm, and `dotnet add package` to `npm install`.
- There is no folder `node_modules` in the project. Packages are stored once for all projects.
- `using` does not import single things from a file, but makes a whole namespace visible. `export` corresponds to `public`.
- Files do not know each other by path. What counts is the namespace.
:::

## In a real program {#uses}

```csharp title="shop.cs" runnable
// file: Program.cs
using Shop.Orders;
using Shop.Pricing;

var order = new Order();
order.Add("tea", 3.50m);
order.Add("cake", 7.25m);

decimal total = Discounts.Apply(order.Total);
Console.WriteLine($"{order.Count} items, {total:F2} GEL"); // 2 items, 9.68 GEL

// file: Orders/Order.cs
namespace Shop.Orders;

public class Order
{
    private readonly List<(string Name, decimal Price)> _items = [];

    public int Count => _items.Count;
    public decimal Total => _items.Sum(item => item.Price);

    public void Add(string name, decimal price) => _items.Add((name, price));
}

// file: Pricing/Discounts.cs
namespace Shop.Pricing;

public static class Discounts
{
    private const decimal Rate = 0.10m;
    private const decimal Minimum = 10m;

    public static decimal Apply(decimal total) => total >= Minimum ? total * (1 - Rate) : total;
}
```

`Program.cs` only connects the parts. If the rules for discounts change, you know at once which file to open.

## Common mistakes {#mistakes}

:::mistake[Statements in two files]
Only one file may contain top-level statements. The error is CS8802. Put the code of the second file into a class.
:::

:::mistake[Committing bin and obj]
These folders are created anew with each build. Create a `.gitignore` before the first commit.
:::

:::mistake[Running in the wrong folder]
`Couldn't find a project to run` means that there is no `.csproj` in the current folder. Change the folder or use `dotnet run --project Shop`.
:::

:::mistake[Passing on a debug version]
`dotnet build` creates an unoptimised version by default. For users, `dotnet publish -c Release` is right.
:::

## Practice {#practice}

::exercise{slug="cs-namespace-prices"}

::exercise{slug="cs-predict-namespaces"}

::exercise{slug="cs-fix-access"}

::exercise{slug="cs-fill-dotnet"}

::exercise{slug="cs-split-files"}

## Check your knowledge {#check}

::knowledge-check
