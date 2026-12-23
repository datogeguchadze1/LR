---
title: პროექტები, namespace-ები და პაკეტები
summary: ერთი ფაილიდან ნამდვილ პროექტამდე. შექმნი და გაუშვებ პროექტს შენს კომპიუტერზე, კოდს ფაილებსა და namespace-ებში გაანაწილებ და NuGet-იდან მზა პაკეტებს გამოიყენებ.
objectives:
  - პროექტის შექმნა, გაშვება და გამოქვეყნება dotnet ბრძანებით
  - კლასების განაწილება ფაილებსა და namespace-ებში
  - public-ს, internal-სა და private-ს შორის არჩევანი
  - NuGet-იდან პაკეტების დამატება და განახლება
---

## რატომ ერთზე მეტი ფაილი {#why}

ორმოცდაათხაზიანი პროგრამა ერთ ფაილში ეტევა. ხუთი ათას ხაზში ვეღარავინ ვერაფერს იპოვის, ორი ადამიანი კი მასზე ერთდროულად ისე ვერ იმუშავებს, რომ ერთმანეთს ხელი არ შეუშალოს. **პროექტი** კოდს ფაილებად ყოფს, წესრიგს ანიჭებს და იწერს, რომელი სხვა ბიბლიოთეკები სჭირდება.

:::beginner
შენს კომპიუტერზე **.NET SDK** გჭირდება საიტიდან [dotnet.microsoft.com](https://dotnet.microsoft.com). შემდეგ პროექტს ტერმინალში ქმნი:

```bash
dotnet new console -n Shop
cd Shop
dotnet run
```

`dotnet new console` საქაღალდეს ორი ფაილით ქმნის: `Program.cs` შენი კოდით და `Shop.csproj`, რომელიც პროექტს აღწერს. `dotnet run` აკომპილირებს და უშვებს.

ყოველ კლასს თავისი, მისივე სახელის ფაილი აქვს. ამ გვერდზე ხაზი `// file:` აჩვენებს, სად იწყება ახალი ფაილი:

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

ფაილების დაკავშირება არ გჭირდება. პროექტის საქაღალდეში ყველა `.cs` ფაილი ავტომატურად ერთიანდება. მხოლოდ ერთ მათგანს, ჩვეულებრივ `Program.cs`-ს, შეიძლება ჰქონდეს ბრძანებები კლასების გარეთ.
:::

:::deep

## რას ქმნის build {#build-output}

`dotnet build` შედეგს `bin/Debug/net10.0/`-ში დებს. `Shop.dll` შენს პროგრამას IL კოდის სახით შეიცავს, გვერდით კი ყველა პაკეტია. საქაღალდე `obj` შუალედურ შედეგებს ინახავს. Git-ში არცერთი არ უნდა მოხვდეს. `dotnet new gitignore` შესაფერის `.gitignore`-ს ქმნის.

პროგრამის სხვებისთვის გადასაცემად გამოიყენე `dotnet publish -c Release`. `--self-contained`-ით .NET runtime-იც მოჰყვება, ამიტომ მომხმარებლის კომპიუტერზე .NET-ის დაყენება საჭირო არ არის.

## რამდენიმე პროექტი: solution {#solutions}

დიდი პროგრამები რამდენიმე პროექტისგან შედგება, მაგალითად ერთი ლოგიკისთვის, ერთი ვებსერვერისთვის და ერთი ტესტებისთვის. **Solution** მათ აერთიანებს:

```bash
dotnet new sln -n Shop
dotnet new classlib -n Shop.Core
dotnet new console -n Shop.App
dotnet sln add Shop.Core Shop.App
dotnet add Shop.App reference Shop.Core
```

ახლა `Shop.App`-ს `Shop.Core`-ის საჯარო კლასების გამოყენება შეუძლია, პირიქით კი არა. ასე ლოგიკა გარეგნული ნაწილისგან დამოუკიდებელი რჩება.

## ერთი ფაილი პროექტის გარეშე {#file-based}

პატარა სკრიპტებისთვის .NET 10-დან ერთი ფაილიც საკმარისია. პაკეტები თავად ფაილში იწერება:

```csharp title="hello.cs"
#:package Humanizer@2.14.1

using Humanizer;

Console.WriteLine(TimeSpan.FromMinutes(95).Humanize(precision: 2));
```

მას `dotnet run hello.cs` უშვებს. როცა სკრიპტი გაიზრდება, `dotnet project convert hello.cs` მისგან პროექტს შექმნის.
:::

## პროექტის ფაილი {#csproj}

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

- `OutputType` ამბობს, რომ უნდა შეიქმნას გასაშვები პროგრამა და არა ბიბლიოთეკა.
- `TargetFramework` .NET-ის ვერსიაა.
- `ImplicitUsings` ხშირად გამოყენებულ namespace-ებს, მაგალითად `System.Linq`-ს, `using`-ის გარეშე ხელმისაწვდომს ხდის.
- `Nullable` წინა გაკვეთილის null შემოწმებებს რთავს.

კარგი დამატებაა ხაზი `<TreatWarningsAsErrors>true</TreatWarningsAsErrors>`. მაშინ არცერთი გაფრთხილება არ დარჩება შეუმჩნეველი.

## Namespace-ები {#namespaces}

**Namespace** კლასების გვარია. ორ ბიბლიოთეკას შეიძლება ჰქონდეს კლასი `Order`, თუ ისინი სხვადასხვა namespace-შია. ის ფაილის თავში ცხადდება, `using` კი სხვა namespace-ის კლასებს ხელმისაწვდომს ხდის:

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

შეთანხმების მიხედვით, namespace საქაღალდეს მიჰყვება: პროექტ `Shop`-ში `Orders/Order.cs` `Shop.Orders`-ს ეკუთვნის.

თუ `using` აკლია, კლასი ვერ მოიძებნება:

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

`The type or namespace name 'Order' could not be found (are you missing a using directive or an assembly reference?)` ამ შეტყობინებას ხშირად შეხვდები. რედაქტორი სწორ `using`-ს გთავაზობს, როცა ნათურის ნიშანს დააჭერ.

## ვინ რას ხედავს {#access}

| სიტყვა     | სად ჩანს                         |
| ---------- | -------------------------------- |
| `public`   | ყველგან, სხვა პროექტებშიც        |
| `internal` | მხოლოდ იმავე პროექტში            |
| `private`  | მხოლოდ იმავე კლასში              |

კლასი საკვანძო სიტყვის გარეშე `internal`-ია, წევრი კი `private`. რაც ბიბლიოთეკაში `public`-ია, სხვებისთვის მიცემული პირობაა, ამიტომ ცოტა იყოს.

## პაკეტები NuGet-იდან {#nuget}

ყველაფერს თავად არავინ წერს. **NuGet** .NET-ის მზა პაკეტების კოლექციაა, რომელშიც ძებნა [nuget.org](https://www.nuget.org)-ზე შეგიძლია. პროექტს პაკეტს ბრძანება უმატებს:

```bash
dotnet add package CsvHelper
```

პროექტის ფაილში ახლა დამატებითი ხაზია:

```xml title="Shop.csproj"
<ItemGroup>
  <PackageReference Include="CsvHelper" Version="33.0.1" />
</ItemGroup>
```

ვინც შენს პროექტს მიიღებს, ხელით არაფრის დაყენება დასჭირდება: `dotnet run` ყველაფერს ჩამოტვირთავს, რაც იქ წერია.

სხვისი პაკეტი შენი პროგრამის ყველა უფლებით მუშაობს. დამატებამდე შეხედე ჩამოტვირთვების რაოდენობას, ბოლო ვერსიის თარიღსა და საწყის კოდს. ეს ბრძანებები აჩვენებს, რა არის მოძველებული და სად არის ცნობილი უსაფრთხოების პრობლემები:

```bash
dotnet list package --outdated
dotnet list package --vulnerable
```

ამ გვერდზე პაკეტები ხელმისაწვდომი არ არის. ბიბლიოთეკები კი, რომლებიც თავად .NET-ს ეკუთვნის, მაგალითად JSON, ფაილები და თარიღები, აქაც მუშაობს.

## უმთავრესი ბრძანებები {#commands}

| ბრძანება                     | რას აკეთებს                              |
| ---------------------------- | ---------------------------------------- |
| `dotnet new list`            | ყველა შაბლონს აჩვენებს                   |
| `dotnet run`                 | აკომპილირებს და უშვებს                   |
| `dotnet watch`               | ყოველი ცვლილების შემდეგ თავიდან უშვებს   |
| `dotnet build`               | მხოლოდ აკომპილირებს                      |
| `dotnet test`                | ტესტებს უშვებს                           |
| `dotnet format`              | კოდს ერთნაირად აფორმატებს                |
| `dotnet publish -c Release`  | პროგრამას გადასაცემად ამზადებს           |

:::note[თუ JavaScript იცი]
- `.csproj` შეესაბამება `package.json`-ს, NuGet npm-ს, `dotnet add package` კი `npm install`-ს.
- პროექტში `node_modules` საქაღალდე არ არის. პაკეტები ყველა პროექტისთვის ერთხელ ინახება.
- `using` ფაილიდან ცალკეულ რამეებს არ შემოიტანს, არამედ მთელ namespace-ს ხილულს ხდის. `export`-ს შეესაბამება `public`.
- ფაილები ერთმანეთს მისამართით არ იცნობს. მთავარია namespace.
:::

## რეალურ პროგრამაში {#uses}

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

`Program.cs` ნაწილებს მხოლოდ აკავშირებს. თუ ფასდაკლების წესები შეიცვლება, მაშინვე იცი, რომელი ფაილი უნდა გახსნა.

## ხშირი შეცდომები {#mistakes}

:::mistake[ბრძანებები ორ ფაილში]
Top-level ბრძანებები მხოლოდ ერთ ფაილს შეიძლება ჰქონდეს. შეცდომაა CS8802. მეორე ფაილის კოდი კლასში მოათავსე.
:::

:::mistake[bin-ისა და obj-ის დაკომიტება]
ეს საქაღალდეები ყოველი აწყობისას თავიდან იქმნება. პირველ კომიტამდე შექმენი `.gitignore`.
:::

:::mistake[გაშვება არასწორ საქაღალდეში]
`Couldn't find a project to run` ნიშნავს, რომ მიმდინარე საქაღალდეში `.csproj` არ არის. შეცვალე საქაღალდე ან გამოიყენე `dotnet run --project Shop`.
:::

:::mistake[debug ვერსიის გადაცემა]
`dotnet build` ნაგულისხმევად არაოპტიმიზებულ ვერსიას ქმნის. მომხმარებლებისთვის სწორია `dotnet publish -c Release`.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-namespace-prices"}

::exercise{slug="cs-predict-namespaces"}

::exercise{slug="cs-fix-access"}

::exercise{slug="cs-fill-dotnet"}

::exercise{slug="cs-split-files"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
