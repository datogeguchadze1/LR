---
title: ლექსიკონები და სიმრავლეები
summary: იპოვე მნიშვნელობა სახელით და არა პოზიციით. ლექსიკონებით მოძებნი, დათვლი და დააჯგუფებ, სიმრავლეებით კი დუბლიკატებს მოაშორებ და ჯგუფებს შეადარებ.
objectives:
  - გასაღებისა და მნიშვნელობის წყვილების შენახვა ლექსიკონში
  - გასაღებების უსაფრთხო ძებნა TryGetValue-ით
  - დათვლა და დაჯგუფება ლექსიკონით
  - დუბლიკატების მოშორება და ჯგუფების შედარება HashSet-ით
---

## რატომ არა ყოველთვის სია {#why}

ორ სიაში პროდუქტის ფასის საპოვნელად პროგრამამ სახელები უნდა გადაათვალიეროს, სანამ სწორს არ იპოვის. ასი ათასი პროდუქტის შემთხვევაში ამას დრო სჭირდება და კოდიც ზედმეტად გრძელია. **ლექსიკონი** პირდაპირ ჩანაწერთან მიდის, ისევე როგორც სიტყვას ეძებ ნამდვილ ლექსიკონში.

:::beginner
ლექსიკონი წყვილებს ინახავს: **გასაღებს** და მის შესაბამის **მნიშვნელობას**. კუთხოვან ფრჩხილებში ორივე ტიპი წერია:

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

კვადრატულ ფრჩხილებში გასაღები წერია და არა პოზიცია. თუ გასაღები ჯერ არ არსებობს, მინიჭება მას ქმნის. თუ არსებობს, მნიშვნელობას ცვლის. ყოველი გასაღები მხოლოდ ერთხელ გვხვდება.

**სიმრავლე** მხოლოდ მნიშვნელობებს ინახავს, თითოს ერთხელ:

```csharp title="set.cs" runnable
HashSet<string> visitors = ["Nino", "Luka"];

visitors.Add("Nino");
visitors.Add("Ana");

Console.WriteLine(visitors.Count); // 3
Console.WriteLine(visitors.Contains("Luka")); // True
```

`Nino` უკვე იქ იყო, ამიტომ მეორე `Add` არაფერს ცვლის.
:::

:::deep

## რატომ არის ძებნა ასეთი სწრაფი {#hashing}

ლექსიკონი გასაღებიდან რიცხვს ითვლის, **ჰეშ-კოდს**, და მისგან ადგენს, სად არის ჩანაწერი შენახული. მნიშვნელობა არ აქვს, ათი ჩანაწერია თუ მილიონი. ორი გასაღები ერთნაირია, თუ ამას `Equals` ამბობს, და ტოლ გასაღებებს ერთნაირი ჰეშ-კოდი უნდა ჰქონდეს. ტექსტი, რიცხვები და record-ები ამას თავისით ასრულებს. საკუთარი კლასებისთვის `Equals`-ისა და `GetHashCode`-ის დაწერა მოგიწევდა.

სანამ გასაღები ლექსიკონშია, ის არ უნდა შეიცვალოს, რადგან მისი ჰეშ-კოდი შენახვის ადგილს აღარ შეესაბამებოდა.

## გასაღებების სხვანაირი შედარება {#comparer}

ლექსიკონს შეგიძლია უთხრა, როგორ შეადაროს გასაღებები, მაგალითად ისე, რომ დიდი და პატარა ასოები არ განასხვაოს:

```csharp runnable
var codes = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
{
    ["Spring"] = 10,
};

Console.WriteLine(codes["SPRING"]); // 10
```

## მონათესავე კოლექციები {#others}

`SortedDictionary` გასაღებებს დალაგებულს ინახავს. `Queue<T>` იმას გასცემს, რაც პირველი დაემატა, `Stack<T>` კი იმას, რაც ბოლო დაემატა:

```csharp runnable
var queue = new Queue<string>(["first", "second"]);
var stack = new Stack<string>(["first", "second"]);

Console.WriteLine(queue.Dequeue()); // first
Console.WriteLine(stack.Pop()); // second
```
:::

## უსაფრთხო ძებნა {#lookup}

გასაღების წაკითხვა, რომელიც არ არსებობს, პროგრამას აჩერებს:

```csharp title="missing-key.cs" runnable
var stock = new Dictionary<string, int> { ["tea"] = 5 };
Console.WriteLine(stock["coffee"]); // error
```

`TryGetValue` ეძებს და თან გეუბნება, იყო თუ არა გასაღები. `GetValueOrDefault` სათადარიგო მნიშვნელობას იძლევა:

```csharp title="try-get.cs" runnable
var stock = new Dictionary<string, int> { ["tea"] = 5 };

if (stock.TryGetValue("tea", out int amount))
{
    Console.WriteLine($"{amount} in stock"); // 5 in stock
}

Console.WriteLine(stock.ContainsKey("coffee")); // False
Console.WriteLine(stock.GetValueOrDefault("coffee", 0)); // 0
```

## ჩავლა და მოშორება {#loops}

`foreach` წყვილებს იძლევა, რომლებიც მაშინვე შეგიძლია გასაღებად და მნიშვნელობად დაშალო:

```csharp title="loop.cs" runnable
var points = new Dictionary<string, int> { ["Nino"] = 14, ["Luka"] = 9, ["Ana"] = 21 };

points.Remove("Luka");

foreach ((string name, int score) in points.OrderBy(pair => pair.Key))
{
    Console.WriteLine($"{name}: {score}");
}
Console.WriteLine(points.Values.Sum()); // 35
```

`OrderBy` იმის მიხედვით ახარისხებს, რაც ისრის შემდეგ წერია, აქ გასაღების მიხედვით. `points.Keys` ყველა გასაღებს იძლევა, `points.Values` კი ყველა მნიშვნელობას.

## დათვლა და დაჯგუფება {#counting}

რამდენჯერ გვხვდება თითოეული მნიშვნელობა? აქ მნიშვნელობა მთვლელია, რომელიც 0-დან იწყება:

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

ჯგუფებისთვის მნიშვნელობა სიაა. ის მაშინ უნდა შეიქმნას, როცა გასაღები პირველად ჩნდება:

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

კითხვის ნიშანი `List<string>?`-ში ამბობს, რომ `group` თავიდან შეიძლება ცარიელი იყოს. ამაზე მეტს null-ისგან დაცვის გაკვეთილში გაიგებ.

## სიმრავლეების შედარება {#sets}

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

`Intersect` იძლევა იმას, რაც ორივეშია, `Except` იმას, რაც მხოლოდ პირველშია, `Union` კი ყველაფერს ერთად. ორიგინალები უცვლელი რჩება.

სიმრავლის `Add` `false`-ს აბრუნებს, თუ მნიშვნელობა უკვე იქ იყო. ასე დუბლიკატების პოვნა ადვილია.

:::note[თუ JavaScript იცი]
- `Dictionary` შეესაბამება `Map`-ს, `HashSet` კი `Set`-ს. ობიექტები ლექსიკონის როლში C#-ში არ არსებობს.
- `map.get(key)` არარსებულ გასაღებზე `undefined`-ს იძლევა. `dictionary[key]` `KeyNotFoundException`-ს იწვევს.
- `Add(key, value)` გამონაკლისს იწვევს, თუ გასაღები არსებობს. `dictionary[key] = value` მას ცვლის.
- `size`-ის ნაცვლად `Count`.
:::

## რეალურ პროგრამაში {#uses}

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

## ხშირი შეცდომები {#mistakes}

:::mistake[წაკითხვა შემოწმების გარეშე]
`prices[item]` `KeyNotFoundException`-ს იწვევს, თუ გასაღები არ არის. გარედან მოსული გასაღებებისთვის გამოიყენე `TryGetValue`.
:::

:::mistake[ორჯერ ძებნა]
`if (d.ContainsKey(k)) x = d[k];` ორჯერ ეძებს. `TryGetValue` ორივეს ერთ ნაბიჯში აკეთებს.
:::

:::mistake[თანმიმდევრობაზე დაყრდნობა]
ჩანაწერები ხშირად დამატების თანმიმდევრობით მოდის, მაგრამ ამას არავინ გპირდება. დაახარისხე `OrderBy`-ით.
:::

:::mistake[სიმრავლისთვის პოზიციის მოთხოვნა]
`set[0]` არ არსებობს, რადგან სიმრავლეს პოზიციები არ აქვს. თუ ისინი გჭირდება, მაშინ სია გინდა.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-word-count"}

::exercise{slug="cs-predict-dictionary"}

::exercise{slug="cs-fix-lookup"}

::exercise{slug="cs-choose-collection"}

::exercise{slug="cs-first-duplicate"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
