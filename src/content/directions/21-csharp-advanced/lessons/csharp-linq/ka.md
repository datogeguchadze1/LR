---
title: მონაცემების მოთხოვნა LINQ-ით
summary: თქვი, რა გინდა, და არა ის, როგორ მიიღო. სიებს მეთოდების მოკლე ჯაჭვებით გაფილტრავ, გარდაქმნი, დაახარისხებ და შეაჯამებ და გაიგებ, როდის სრულდება მოთხოვნა სინამდვილეში.
objectives:
  - გაფილტვრა და გარდაქმნა Where-ითა და Select-ით
  - ელემენტების დახარისხება, გამოტოვება და აღება
  - ცალკეული ელემენტების ამორჩევა ან შემოწმება
  - გადავადებული შესრულების ახსნა და ToList-ის შეგნებული გამოყენება
---

## რატომ მოთხოვნები {#why}

"მარაგში არსებული სამი ყველაზე იაფი პროდუქტის სახელი." წინადადებით ეს ადვილია. ციკლებით ამას ცარიელი სია, `if`, დახარისხება, მთვლელი და ათი ხაზი სჭირდება, სადაც შეცდომა შეიძლება დაიმალოს. **LINQ** (Language Integrated Query) წინადადების თითქმის სიტყვასიტყვით დაწერის საშუალებას გაძლევს.

:::beginner
LINQ შედგება მეთოდებისგან, რომლებსაც სიას ან მასივს მიაწერ. ორი უმთავრესია `Where` ასარჩევად და `Select` გარდასაქმნელად:

```csharp title="where-select.cs" runnable
int[] numbers = [4, 9, 2, 7];

var large = numbers.Where(n => n > 3);
Console.WriteLine(string.Join(" ", large)); // 4 9 7

var doubled = numbers.Select(n => n * 2);
Console.WriteLine(string.Join(" ", doubled)); // 8 18 4 14
```

`n => n > 3` ასე წაიკითხე: "ყოველი `n`, რომლისთვისაც `n > 3` ჭეშმარიტია". საწყისი სია არ იცვლება.

მეთოდების გადაბმა შეიძლება. თითოეული წინა მეთოდის შედეგთან მუშაობს:

```csharp title="chain.cs" runnable
string[] names = ["Nino", "Gio", "Ana", "Luka"];

var result = names
    .Where(name => name.Length == 4)
    .Select(name => name.ToUpper())
    .Order();

Console.WriteLine(string.Join(", ", result)); // LUKA, NINO
```
:::

:::deep

## გადავადებული შესრულება {#deferred}

მოთხოვნა აღწერაა და არა შედეგი. ის მხოლოდ მაშინ სრულდება, როცა მას ვიღაც ჩაუყვება: `foreach`-ით, `string.Join`-ით, `Count`-ით ან `ToList`-ით. თუ მონაცემები მანამდე შეიცვალა, მოთხოვნა ახალ მდგომარეობას ხედავს:

```csharp runnable
List<int> numbers = [1, 2, 3];
var large = numbers.Where(n => n > 1);

numbers.Add(10);
Console.WriteLine(large.Count()); // 3

List<int> stored = large.ToList();
numbers.Add(20);
Console.WriteLine(stored.Count); // 3
Console.WriteLine(large.Count()); // 4
```

ვინც მოთხოვნას ორჯერ ჩაუყვება, ორჯერ ასრულებს. თუ გამოთვლა ძვირია ან ფაილიდან კითხულობს, შედეგი `ToList()`-ით შეინახე.

## ელემენტი ელემენტის მიყოლებით {#streaming}

ელემენტები ჯაჭვს თითო-თითოდ გადის. ამიტომ `First` პირველივე დამთხვევაზე ჩერდება და დანარჩენს აღარ უყურებს:

```csharp runnable
var first = Enumerable.Range(1, 1_000_000)
    .Where(n =>
    {
        Console.WriteLine($"checking {n}");
        return n * n > 5;
    })
    .First();

Console.WriteLine(first); // 3
```

მხოლოდ სამი ხაზი იბეჭდება და არა მილიონი. `Order`-სა და `Reverse`-ს კი ჯერ ყველაფრის წაკითხვა სჭირდება.

## საკუთარის დაწერა: yield {#yield}

მეთოდი `yield return`-ით თავის ელემენტებს სათითაოდ იძლევა და შუალედებში ჩერდება. ის უსასრულოც კი შეიძლება იყოს:

```csharp runnable
Console.WriteLine(string.Join(" ", Fibonacci().TakeWhile(n => n < 30))); // 0 1 1 2 3 5 8 13 21

IEnumerable<int> Fibonacci()
{
    int a = 0;
    int b = 1;
    while (true)
    {
        yield return a;
        (a, b) = (b, a + b);
    }
}
```

## მეორე ჩანაწერი {#query-syntax}

LINQ-ის დაწერა SQL-ის მსგავსადაც შეიძლება. კომპილატორი მას იმავე მეთოდებად აქცევს:

```csharp runnable
int[] numbers = [4, 9, 2, 7];

var query =
    from n in numbers
    where n > 3
    orderby n
    select n * 10;

Console.WriteLine(string.Join(" ", query)); // 40 70 90
```

პროექტების უმეტესობაში მეთოდებს ანიჭებენ უპირატესობას.
:::

## ობიექტებთან მუშაობა {#objects}

ჩვეულებრივ სია ობიექტებს შეიცავს. `Select` თვისებას ირჩევს ან რაღაც ახალს ქმნის:

```csharp title="objects.cs" runnable
List<Product> products =
[
    new("tea", 3.50m, 20),
    new("coffee", 12m, 0),
    new("cake", 7.25m, 4),
    new("juice", 2.80m, 9),
];

var available = products
    .Where(p => p.Stock > 0)
    .OrderBy(p => p.Price)
    .Select(p => $"{p.Name} ({p.Price})");

Console.WriteLine(string.Join(", ", available)); // juice (2.80), tea (3.50), cake (7.25)

record Product(string Name, decimal Price, int Stock);
```

თუ დროებით მხოლოდ რამდენიმე მნიშვნელობა გჭირდება, **ანონიმური ტიპი** საკმარისია: `Select(p => new { p.Name, Value = p.Price * p.Stock })`. მას თვისებები აქვს, სახელი კი არა.

## დახარისხება და შეზღუდვა {#sorting}

```csharp title="sorting.cs" runnable
List<Player> players = [new("Nino", 14), new("Luka", 21), new("Ana", 14), new("Gio", 9)];

var ranking = players
    .OrderByDescending(p => p.Points)
    .ThenBy(p => p.Name)
    .Take(3)
    .Select(p => p.Name);

Console.WriteLine(string.Join(" ", ranking)); // Luka Ana Nino
Console.WriteLine(string.Join(" ", players.Skip(2).Select(p => p.Name))); // Ana Gio

record Player(string Name, int Points);
```

`ThenBy` წყვეტს, თუ პირველი კრიტერიუმი ტოლია. ზედიზედ ორი `OrderBy` არასწორი იქნებოდა, რადგან მეორე ყველაფერს თავიდან ახარისხებს.

## ერთი ელემენტი {#single}

| მეთოდი            | რას იძლევა                                                             |
| ----------------- | ---------------------------------------------------------------------- |
| `First()`         | პირველ ელემენტს, გამონაკლისს, თუ არცერთი არ არის                       |
| `FirstOrDefault()`| პირველ ელემენტს, ან `default`-ს (ობიექტებისთვის `null`), თუ არ არის    |
| `Single()`        | ერთადერთ ელემენტს, გამონაკლისს, თუ არცერთია ან რამდენიმე               |
| `MinBy`, `MaxBy`  | ელემენტს უმცირესი ან უდიდესი მნიშვნელობით                              |

```csharp title="single.cs" runnable
string[] words = ["water", "tea", "coffee"];

Console.WriteLine(words.First(w => w.Contains('f'))); // coffee
Console.WriteLine(words.FirstOrDefault(w => w.Length > 10) ?? "none"); // none
Console.WriteLine(words.MinBy(w => w.Length)); // tea
Console.WriteLine(words.Single(w => w.Length > 10)); // error
```

## შემოწმება და დათვლა {#checking}

```csharp title="checking.cs" runnable
int[] ratings = [5, 4, 2, 5];

Console.WriteLine(ratings.Any(r => r < 3)); // True
Console.WriteLine(ratings.All(r => r >= 1)); // True
Console.WriteLine(ratings.Count(r => r == 5)); // 2
Console.WriteLine(ratings.Average()); // 4
Console.WriteLine(ratings.Distinct().Sum()); // 11
```

`Any()` პირობის გარეშე ამბობს, არის თუ არა საერთოდ რამე.

## მოთხოვნიდან შედეგამდე {#materialize}

`Where` და `Select` სიას კი არა, `IEnumerable<T>`-ს იძლევა: რაღაცას, რასაც შეგიძლია ჩაუყვე. თუ სია გჭირდება, მიაწერე `ToList()`, მასივისთვის კი `ToArray()`. `ToDictionary` ლექსიკონს ქმნის:

```csharp title="results.cs" runnable
string[] names = ["Nino", "Gio", "Luka"];

List<string> list = names.Where(n => n.Length == 4).ToList();
Console.WriteLine(list.Count); // 2

Dictionary<string, int> lengths = names.ToDictionary(n => n, n => n.Length);
Console.WriteLine(lengths["Gio"]); // 3
```

:::note[თუ JavaScript იცი]
- `filter` არის `Where`, `map` არის `Select`, `find` არის `FirstOrDefault`, `some` არის `Any`, `every` არის `All`, `reduce` არის `Aggregate`, `flatMap` კი `SelectMany`.
- JavaScript-ის მასივის მეთოდები მაშინვე მუშაობს და ყოველ ნაბიჯზე მასივს ქმნის. LINQ იცდის, სანამ შედეგი დასჭირდება.
- `OrderBy` სიას არ ცვლის, JavaScript-ის `sort`-ისგან განსხვავებით, რიცხვები კი რიცხვებად ხარისხდება.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="dashboard.cs" runnable
List<Order> orders =
[
    new(1, "Nino", 45m, true),
    new(2, "Luka", 120m, false),
    new(3, "Ana", 80m, true),
    new(4, "Nino", 15m, true),
];

decimal revenue = orders.Where(o => o.Paid).Sum(o => o.Amount);
Order? largest = orders.MaxBy(o => o.Amount);
var customers = orders.Select(o => o.Customer).Distinct().Order();
var reminders = orders.Where(o => !o.Paid).Select(o => $"{o.Customer} owes {o.Amount}").ToList();

Console.WriteLine($"Revenue: {revenue}"); // Revenue: 140
Console.WriteLine($"Largest: {largest?.Id}"); // Largest: 2
Console.WriteLine($"Customers: {string.Join(", ", customers)}"); // Customers: Ana, Luka, Nino
Console.WriteLine(reminders[0]); // Luka owes 120

record Order(int Id, string Customer, decimal Amount, bool Paid);
```

ოთხი კითხვა, ოთხი გამოსახულება. იგივე მეთოდები მოგვიანებით მონაცემთა ბაზას გამოჰკითხავს.

## ხშირი შეცდომები {#mistakes}

:::mistake[First დარწმუნების გარეშე]
`First()` ცარიელ შედეგზე გამონაკლისს იწვევს. თუ შესაძლებელია, რომ ვერაფერი მოიძებნოს, გამოიყენე `FirstOrDefault()` და `null` შეამოწმე.
:::

:::mistake[Count() > 0]
მოთხოვნის შემთხვევაში `Count()` ყველაფერს ჩაუყვება. `Any()` პირველივე ელემენტზე ჩერდება და ზუსტად იმას ამბობს, რასაც გულისხმობ.
:::

:::mistake[მოთხოვნის მრავალჯერ ჩავლა]
ყოველი `foreach` და ყოველი `Count()` მოთხოვნას თავიდან ასრულებს. თუ შედეგი რამდენჯერმე გჭირდება, `ToList()`-ით შეინახე.
:::

:::mistake[ცვლილებები Select-ში]
`Select`-მა მხოლოდ მნიშვნელობა უნდა გამოთვალოს. რადგან ის მოგვიანებით სრულდება ან საერთოდ არ სრულდება, მასში შეტანილი ცვლილებები სიურპრიზებს იწვევს. გამოიყენე `foreach`.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-cheap-products"}

::exercise{slug="cs-predict-deferred"}

::exercise{slug="cs-refactor-linq"}

::exercise{slug="cs-fill-linq"}

::exercise{slug="cs-search-products"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
