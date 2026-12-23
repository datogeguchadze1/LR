---
title: დაჯგუფება და შეერთება LINQ-ით
summary: გრძელი სიიდან მიმოხილვამდე. ჯგუფებს შექმნი და თითოეულისთვის ერთ მნიშვნელობას გამოთვლი, ორ სიას საერთო გასაღებით დააკავშირებ და ჩადგმულ სიებს გაშლი.
objectives:
  - ჯგუფების შექმნა GroupBy-ით და მათი შეჯამება
  - გასაღების მიხედვით დათვლა და შეკრება CountBy-ითა და AggregateBy-ით
  - სიების დაკავშირება Join-ითა და LeftJoin-ით
  - ჩადგმული სიების გაშლა SelectMany-ით
---

## რატომ ჯგუფები {#why}

მაღაზიას ათი ათასი შეკვეთა აქვს. მათ სათითაოდ არავინ კითხულობს. საინტერესოა შემოსავალი თვეების მიხედვით, რაოდენობა ქალაქების მიხედვით, საუკეთესო მომხმარებელი. ყველა ამ კითხვისთვის ჯერ ჯგუფებს ქმნი, შემდეგ კი თითო ჯგუფზე **ერთ** მნიშვნელობას ითვლი.

:::beginner
`GroupBy` ელემენტებს ჯგუფებად ანაწილებს. ფუნქცია ამბობს, რის მიხედვით. ყოველ ჯგუფს აქვს `Key` და თავის ელემენტებს შეიცავს:

```csharp title="group.cs" runnable
string[] names = ["Ana", "Gio", "Aleko", "Nino", "Gela"];

foreach (var group in names.GroupBy(name => name[0]))
{
    Console.WriteLine($"{group.Key}: {string.Join(", ", group)}");
}
```

ეს სამ ხაზს ბეჭდავს, A-ს, G-სა და N-ისთვის. ჯგუფს შეგიძლია სიასავით მოეპყრო: `group.Count()`, `group.Max()` და სხვები მუშაობს.

თუ მხოლოდ დათვლა გინდა, `CountBy` საკმარისია:

```csharp title="count-by.cs" runnable
string[] votes = ["tea", "coffee", "tea", "tea"];

foreach ((string drink, int count) in votes.CountBy(vote => vote))
{
    Console.WriteLine($"{drink}: {count}");
}
```
:::

:::deep

## Aggregate: ზოგადი ფორმა {#aggregate}

`Sum`, `Max` და `Count` ერთი იდეის კერძო შემთხვევებია: ჩაუყევი ყველა ელემენტს და შედეგი თან ატარე. `Aggregate` ნაბიჯის თავად განსაზღვრის საშუალებას გაძლევს. ჯერ საწყისი მნიშვნელობა იწერება, შემდეგ ნაბიჯი:

```csharp runnable
int[] numbers = [2, 3, 4];

int product = numbers.Aggregate(1, (result, n) => result * n);
Console.WriteLine(product); // 24

string longest = new[] { "tea", "coffee", "cake" }
    .Aggregate("", (best, word) => word.Length > best.Length ? word : best);
Console.WriteLine(longest); // coffee
```

თუ ნაბიჯს ერთ ხაზზე მეტი სჭირდება, ჩვეულებრივი ციკლი უფრო იოლი წასაკითხია.

## GroupBy, ToLookup თუ ლექსიკონი {#lookup}

`GroupBy` გადავადებულია და ჯგუფებს ყოველ ჯერზე თავიდან ქმნის. `ToLookup` მათ ერთხელ ქმნის და გასაღებით მიმართვის საშუალებას იძლევა. არარსებულ გასაღებზე ის ცარიელ ჯგუფს იძლევა და არა გამონაკლისს:

```csharp runnable
string[] names = ["Ana", "Gio", "Aleko"];
ILookup<char, string> byLetter = names.ToLookup(name => name[0]);

Console.WriteLine(byLetter['A'].Count()); // 2
Console.WriteLine(byLetter['Z'].Count()); // 0
```

## ობიექტების სიმრავლეები {#set-operations}

`Union`, `Intersect` და `Except` მთლიან ელემენტებს ადარებს. ბოლოში `By`-ით ისინი გასაღებით ადარებს. ყველაზე ხშირად `DistinctBy` გამოიყენება:

```csharp runnable
var visits = new[] { (Name: "Nino", Day: 1), (Name: "Luka", Day: 1), (Name: "Nino", Day: 2) };
Console.WriteLine(visits.DistinctBy(visit => visit.Name).Count()); // 2
```
:::

## ერთი მნიშვნელობა თითო ჯგუფზე {#summaries}

ჩვეულებრივ `GroupBy`-ს მოსდევს `Select`, რომელიც რაღაცას ითვლის:

```csharp title="revenue.cs" runnable
List<Sale> sales =
[
    new("Tbilisi", "tea", 30m),
    new("Batumi", "coffee", 50m),
    new("Tbilisi", "cake", 45m),
    new("Batumi", "tea", 10m),
    new("Kutaisi", "tea", 20m),
];

var overview = sales
    .GroupBy(sale => sale.City)
    .Select(group => new
    {
        City = group.Key,
        Orders = group.Count(),
        Revenue = group.Sum(sale => sale.Amount),
    })
    .OrderByDescending(row => row.Revenue);

foreach (var row in overview)
{
    Console.WriteLine($"{row.City,-10}{row.Orders,3}{row.Revenue,8}");
}

record Sale(string City, string Product, decimal Amount);
```

თუ საქმე ცალკეულ ელემენტებს ეხება, დაჯგუფებამდე **გაფილტრე**, თუ მთელ ჯგუფებს, მაშინ დაჯგუფების **შემდეგ**:

```csharp title="filter-groups.cs" runnable
string[] words = ["tea", "cake", "milk", "bun", "coffee", "egg"];

var frequent = words
    .Where(word => word != "egg")
    .GroupBy(word => word.Length)
    .Where(group => group.Count() >= 2)
    .Select(group => $"{group.Key} letters: {string.Join(" ", group)}");

Console.WriteLine(string.Join(" | ", frequent)); // 3 letters: tea bun | 4 letters: cake milk
```

რამდენიმე მნიშვნელობით დაჯგუფებაც შეიძლება, თუ გასაღები tuple-ია: `GroupBy(s => (s.City, s.Product))`.

## შეკრება გასაღების მიხედვით {#aggregate-by}

`AggregateBy` თითო გასაღებზე ერთ მნიშვნელობას ითვლის ისე, რომ ჯგუფებს მეხსიერებაში არ აგროვებს. მას სჭირდება გასაღები, საწყისი მნიშვნელობა და ნაბიჯი:

```csharp title="aggregate-by.cs" runnable
(string Name, int Points)[] games = [("Nino", 3), ("Luka", 1), ("Nino", 3), ("Luka", 3)];

var totals = games.AggregateBy(game => game.Name, 0, (sum, game) => sum + game.Points);

foreach ((string name, int points) in totals)
{
    Console.WriteLine($"{name}: {points}");
}
```

## ორი სიის დაკავშირება {#join}

შეკვეთები მხოლოდ მომხმარებლის ნომერს შეიცავს, სახელები კი სხვა სიაშია. `Join` მათ იქ აკავშირებს, სადაც ორივე გასაღები ტოლია:

```csharp title="join.cs" runnable
List<Customer> customers = [new(1, "Nino"), new(2, "Luka"), new(3, "Ana")];
List<Order> orders = [new(1, 40m), new(2, 15m), new(1, 25m)];

var lines = customers.Join(
    orders,
    customer => customer.Id,
    order => order.CustomerId,
    (customer, order) => $"{customer.Name} {order.Amount}");

Console.WriteLine(string.Join(", ", lines)); // Nino 40, Nino 25, Luka 15

record Customer(int Id, string Name);

record Order(int CustomerId, decimal Amount);
```

ოთხი არგუმენტია: მეორე სია, პირველის გასაღები, მეორის გასაღები და ის, რაც ყოველი წყვილისგან მიიღება.

შედეგში Ana არ არის, რადგან შეკვეთა არ აქვს. თუ ის უნდა გამოჩნდეს, გამოიყენე `LeftJoin`. ის პირველი სიიდან ყველაფერს ინარჩუნებს, მეწყვილე კი შეიძლება `null` იყოს:

```csharp title="left-join.cs" runnable
List<Customer> customers = [new(1, "Nino"), new(3, "Ana")];
List<Order> orders = [new(1, 40m)];

var lines = customers.LeftJoin(
    orders,
    customer => customer.Id,
    order => order.CustomerId,
    (customer, order) => $"{customer.Name}: {order?.Amount.ToString() ?? "no order"}");

Console.WriteLine(string.Join(", ", lines)); // Nino: 40, Ana: no order

record Customer(int Id, string Name);

record Order(int CustomerId, decimal Amount);
```

თუ თითო მომხმარებელზე ერთი ხაზი გინდა **ყველა** მისი შეკვეთით, სწორი მეთოდია `GroupJoin` ან შეკვეთების `ToLookup`.

## სიები სიებში {#flatten}

თუ ყოველი ელემენტი თავად შეიცავს სიას, `SelectMany` მათგან ერთ ბრტყელ სიას ქმნის:

```csharp title="select-many.cs" runnable
List<Course> courses =
[
    new("C#", ["Nino", "Luka"]),
    new("SQL", ["Ana", "Nino"]),
];

var students = courses.SelectMany(course => course.Students).Distinct();
Console.WriteLine(string.Join(", ", students)); // Nino, Luka, Ana

var pairs = courses.SelectMany(course => course.Students, (course, student) => $"{student}/{course.Name}");
Console.WriteLine(string.Join(" ", pairs)); // Nino/C# Luka/C# Ana/SQL Nino/SQL

record Course(string Name, string[] Students);
```

`Zip` ორ სიას პოზიციით აკავშირებს, `Chunk` კი სიას ნაწილებად ყოფს:

```csharp title="zip-chunk.cs" runnable
string[] names = ["tea", "cake"];
decimal[] prices = [3.50m, 7.25m];

Console.WriteLine(string.Join(", ", names.Zip(prices, (n, p) => $"{n}={p}"))); // tea=3.50, cake=7.25

foreach (int[] part in new[] { 1, 2, 3, 4, 5 }.Chunk(2))
{
    Console.WriteLine(string.Join("+", part));
}
```

:::note[თუ JavaScript იცი]
- `GroupBy` შეესაბამება `Object.groupBy`-ს, ოღონდ ობიექტის ნაცვლად ჯგუფების მიმდევრობას იძლევა.
- `Aggregate` შეესაბამება `reduce`-ს, საწყისი მნიშვნელობა კი პირველია.
- `Join`-ის შესატყვისი JavaScript-ში არ არის. იქ ჯერ `Map`-ს ააწყობდი და `Join` შიგნით ზუსტად ამას აკეთებს.
- თუ SQL იცი: `GroupBy`, `Join`, `LeftJoin` და დაჯგუფების შემდეგ `Where` (`HAVING`) იმავეს ნიშნავს.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="report.cs" runnable
List<Product> products = [new(1, "tea", "drinks"), new(2, "cake", "food"), new(3, "juice", "drinks"), new(4, "bread", "food")];
List<Item> items = [new(1, 3, 3.50m), new(2, 1, 7.25m), new(3, 2, 2.80m), new(1, 1, 3.50m)];

var report = items
    .Join(products, item => item.ProductId, product => product.Id, (item, product) => (product, Total: item.Quantity * item.Price))
    .GroupBy(row => row.product.Category)
    .Select(group => new
    {
        Category = group.Key,
        Revenue = group.Sum(row => row.Total),
        Best = group.GroupBy(row => row.product.Name).MaxBy(g => g.Sum(row => row.Total))!.Key,
    })
    .OrderByDescending(row => row.Revenue)
    .ToList();

foreach (var row in report)
{
    Console.WriteLine($"{row.Category}: {row.Revenue:F2}, best: {row.Best}");
}

var sold = items.Select(item => item.ProductId).ToHashSet();
var neverSold = products.Where(product => !sold.Contains(product.Id)).Select(product => product.Name);
Console.WriteLine($"Never sold: {string.Join(", ", neverSold)}"); // Never sold: bread

record Product(int Id, string Name, string Category);

record Item(int ProductId, int Quantity, decimal Price);
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ძებნა ციკლის შიგნით]
`orders.Select(o => customers.First(c => c.Id == o.CustomerId))` ყოველი შეკვეთისთვის მთელ სიას ათვალიერებს. `Join`-ით ან ლექსიკონით ერთი ჩავლა საკმარისია.
:::

:::mistake[ჩანაწერების დაკარგვა Join-ით]
`Join` ყველაფერს აგდებს, რასაც მეწყვილე არ აქვს. თუ ანგარიშს უცებ სიაზე ნაკლები ხაზი აქვს, ალბათ `LeftJoin` გჭირდება.
:::

:::mistake[ჯგუფების თანმიმდევრობაზე დაყრდნობა]
მეხსიერებაში ჯგუფები იმ თანმიმდევრობით მოდის, რომლითაც მათი გასაღებები პირველად ჩნდება. მონაცემთა ბაზაში ეს გარანტირებული არ არის. ცხადად დაახარისხე.
:::

:::mistake[ჯაჭვები, რომლებიც არავის ესმის]
ხუთი-ექვსი ნაბიჯის შემდეგ შუალედური შედეგი კარგი სახელის ცვლადში შეინახე. ეს არაფერი ღირს, რადგან მოთხოვნები გადავადებულია.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-revenue-by-category"}

::exercise{slug="cs-predict-groups"}

::exercise{slug="cs-fix-lost-customers"}

::exercise{slug="cs-choose-linq-method"}

::exercise{slug="cs-top-students"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
