---
title: მასივები და სიები
summary: ერთი ცვლადი ბევრი მნიშვნელობისთვის. შეინახავ მნიშვნელობებს მასივებსა და სიებში, დაამატებ, მოაშორებ, მოძებნი და დაახარისხებ მათ და ნახავ, რატომ შეიძლება ორი ცვლადი ერთსა და იმავე სიას ნიშნავდეს.
objectives:
  - მასივებისა და სიების შექმნა და მათი ელემენტების წაკითხვა
  - სიაში ელემენტების დამატება, ჩასმა და მოშორება
  - ჯამის გამოთვლა, ძებნა და დახარისხება
  - ამოცნობა, როდის იზიარებს ორი ცვლადი ერთ სიას
---

## რატომ კოლექციები {#why}

საყიდლების კალათა, ერთი კვირის ტემპერატურები, გუნდის მოთამაშეები: პროგრამები უმეტესად ბევრ მსგავს რამესთან მუშაობს. არავინ ქმნის ცვლადებს `price1`, `price2` და `price3`, რადგან მეოთხე პროდუქტზე პროგრამა აღარ იმუშავებდა. კოლექცია ერთი სახელით იმდენ მნიშვნელობას ინახავს, რამდენიც გჭირდება.

:::beginner
**მასივი** ერთი ტიპის მნიშვნელობების მწკრივია. მისი სიგრძე შექმნისას ფიქსირდება:

```csharp title="array.cs" runnable
int[] temperatures = [14, 17, 21];

Console.WriteLine(temperatures[0]); // 14
Console.WriteLine(temperatures.Length); // 3

temperatures[1] = 18;
Console.WriteLine(string.Join(", ", temperatures)); // 14, 18, 21
```

როგორც სტრიქონებში, თვლა 0-დან იწყება. `string.Join` ყველა ელემენტის დასაბეჭდად მოსახერხებელია.

**სიას** გაზრდა და შემცირება შეუძლია. მისი ელემენტების ტიპი კუთხოვან ფრჩხილებში იწერება:

```csharp title="list.cs" runnable
List<string> basket = ["tea", "cake"];

basket.Add("coffee");
basket.Remove("cake");

Console.WriteLine(basket.Count); // 2
foreach (string item in basket)
{
    Console.WriteLine($"- {item}");
}
```

მასივს აქვს `Length`, სიას კი `Count`. თუ არ იცი, რომელი აირჩიო, სია აიღე.
:::

:::deep

## რას აკეთებს სია შიგნით {#inside}

სია ელემენტებს მასივში ინახავს, რომელშიც ცოტა თავისუფალი ადგილია. როცა ადგილი იწურება, ის ორჯერ დიდ მასივს ქმნის და ყველაფერს აკოპირებს. ამიტომ `Add` საშუალოდ სწრაფია. `Insert(0, x)` და `RemoveAt(0)` ყველა სხვა ელემენტს ძრავს, რაც გრძელ სიებში ნელია. თუ რაოდენობა წინასწარ იცი, `new List<int>(1000)` კოპირებას გაგარიდებს.

`Contains` და `IndexOf` ელემენტებს სათითაოდ ჩაუყვება. ხშირი ძებნისთვის `HashSet` ან `Dictionary` სჯობს.

## გადაცემა კოპირების გარეშე: Span {#span}

მასივზე `numbers[1..3]` ახალ მასივს ქმნის. `numbers.AsSpan(1, 2)` იმავე მეხსიერების ხედს იძლევა კოპირების გარეშე, რაც ძალიან სწრაფი კოდისთვის არის მნიშვნელოვანი:

```csharp runnable
int[] numbers = [1, 2, 3, 4];

int[] copy = numbers[1..3];
Span<int> view = numbers.AsSpan(1, 2);
view[0] = 99;

Console.WriteLine(string.Join(" ", numbers)); // 1 99 3 4
Console.WriteLine(string.Join(" ", copy)); // 2 3
```

## კოლექციები, რომლებსაც ვერავინ შეცვლის {#readonly}

თუ კლასი თავის სიას გასცემს, მისი შეცვლა ყველას შეუძლია. ტიპი `IReadOnlyList<T>` მხოლოდ წაკითხვის საშუალებას იძლევა. `ImmutableList<T>` მართლა არასდროს იცვლება და ყოველი "ცვლილება" ახალ სიას იძლევა.
:::

## ელემენტების წაკითხვა {#reading}

```csharp title="reading.cs" runnable
List<int> numbers = [10, 20, 30, 40, 50];

Console.WriteLine(numbers[^1]); // 50
Console.WriteLine(string.Join(" ", numbers[1..3])); // 20 30
Console.WriteLine(numbers.Contains(30)); // True
Console.WriteLine(numbers.IndexOf(30)); // 2
```

`[^1]` და შუალედები ისე მუშაობს, როგორც სტრიქონებში. პოზიცია, რომელიც არ არსებობს, გამონაკლისს იწვევს:

```csharp title="wrong-index.cs" runnable
List<int> numbers = [10, 20, 30];
Console.WriteLine(numbers[3]); // error
```

## სიის შეცვლა {#changing}

```csharp title="changing.cs" runnable
List<string> queue = ["Nino", "Luka"];

queue.Add("Ana");
queue.Insert(0, "Gio");
queue.AddRange(["Eka", "Dato"]);
Console.WriteLine(string.Join(" ", queue)); // Gio Nino Luka Ana Eka Dato

queue.RemoveAt(0);
bool found = queue.Remove("Eka");
Console.WriteLine($"{found}: {string.Join(" ", queue)}"); // True: Nino Luka Ana Dato

queue.RemoveAll(name => name.Length == 4);
Console.WriteLine(string.Join(" ", queue)); // Ana
```

`Remove` მნიშვნელობას ეძებს, `RemoveAt` კი პოზიციას იღებს. `RemoveAll` ყველაფერს აშორებს, რაც პირობას აკმაყოფილებს. მოკლე ჩანაწერი `name => ...` უსახელო ფუნქციაა, რომელსაც ხშირად შეხვდები.

## პოზიციიანი ჩავლა {#loops}

`foreach` ყველა ელემენტის ჩასავლელად უმარტივესი გზაა. თუ პოზიციაც გჭირდება, გამოიყენე `for`:

```csharp title="positions.cs" runnable
string[] runners = ["Ana", "Gio", "Eka"];

for (int i = 0; i < runners.Length; i++)
{
    Console.WriteLine($"{i + 1}. {runners[i]}");
}
```

ტიპური ხერხი შედეგს ცვლადში აგროვებს:

```csharp title="total.cs" runnable
decimal[] prices = [3.50m, 12m, 7.25m];

decimal total = 0;
decimal highest = prices[0];
foreach (decimal price in prices)
{
    total += price;
    if (price > highest)
    {
        highest = price;
    }
}
Console.WriteLine($"{total} {highest}"); // 22.75 12
```

ასეთი ხშირი ამოცანებისთვის მზა მეთოდები არსებობს: `prices.Sum()`, `prices.Max()`, `prices.Min()` და `prices.Average()`.

## დახარისხება {#sorting}

`Sort` თავად სიას ცვლის. `Order` და `OrderDescending` მას ხელს არ ახლებს და ელემენტებს ახალი თანმიმდევრობით იძლევა:

```csharp title="sorting.cs" runnable
List<int> points = [14, 21, 9];

Console.WriteLine(string.Join(" ", points.OrderDescending())); // 21 14 9
Console.WriteLine(string.Join(" ", points)); // 14 21 9

points.Sort();
Console.WriteLine(string.Join(" ", points)); // 9 14 21
```

## ორი სახელი, ერთი სია {#references}

მინიჭება სიას არ აკოპირებს. ამის შემდეგ ორივე ცვლადი **ერთსა და იმავე** სიას ნიშნავს:

```csharp title="references.cs" runnable
List<string> original = ["tea"];
List<string> same = original;
List<string> copy = [.. original];

original.Add("cake");

Console.WriteLine(same.Count); // 2
Console.WriteLine(copy.Count); // 1
```

`[.. original]` იმავე ელემენტებით ახალ სიას ქმნის. ორი წერტილი ელემენტებს შლის და ასე სიების გაერთიანებაც შეგიძლია: `[.. first, .. second]`.

## ცხრილები {#grids}

`int[,]` ცხრილია სტრიქონებითა და სვეტებით:

```csharp title="grid.cs" runnable
int[,] seats = { { 1, 0, 1 }, { 0, 0, 1 } };

Console.WriteLine(seats[1, 2]); // 1
Console.WriteLine($"{seats.GetLength(0)} rows, {seats.GetLength(1)} columns"); // 2 rows, 3 columns
```

:::note[თუ JavaScript იცი]
- მასივს ფიქსირებული სიგრძე აქვს. იმას, რასაც JavaScript მასივს უწოდებს, აქ `List<T>` შეესაბამება.
- `push`-ის ნაცვლად `Add`, `length`-ის ნაცვლად `Count`, `includes`-ის ნაცვლად `Contains`.
- ყველა ელემენტს ერთი ტიპი აქვს. `["tea", 3]` არ მუშაობს.
- ბოლოს იქით წაკითხვა გამონაკლისს იწვევს და `undefined`-ს არ იძლევა.
- `[.. list]` შეესაბამება `[...list]`-ს.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="basket.cs" runnable
List<string> names = ["tea", "coffee", "cake"];
List<decimal> prices = [3.50m, 12m, 7.25m];

int cheapest = prices.IndexOf(prices.Min());
Console.WriteLine($"Cheapest: {names[cheapest]}"); // Cheapest: tea

decimal total = prices.Sum();
if (total > 20)
{
    names.Add("free sample");
    prices.Add(0);
}

for (int i = 0; i < names.Count; i++)
{
    Console.WriteLine($"{names[i],-12}{prices[i],8:F2}");
}
Console.WriteLine($"{"Total",-12}{total,8:F2}");
```

გვერდიგვერდ მდგომი ორი სია ადვილად აირევა. კლასების გაკვეთილში სახელსა და ფასს ერთ ობიექტში გააერთიანებ.

## ხშირი შეცდომები {#mistakes}

:::mistake[i <= list.Count]
ბოლო პოზიცია `Count - 1`-ია. პირობა უნდა იყოს `i < list.Count`.
:::

:::mistake[სიის შეცვლა foreach-ის დროს]
იმავე სიაზე გაშვებულ `foreach`-ში დამატება ან მოშორება `InvalidOperationException`-ს იწვევს. გამოიყენე `RemoveAll` ან ასლს ჩაუყევი.
:::

:::mistake[სიის პირდაპირ დაბეჭდვა]
`Console.WriteLine(list)` მხოლოდ ტიპის სახელს ბეჭდავს. გამოიყენე `string.Join(", ", list)`.
:::

:::mistake[ცარიელი სიის მაქსიმუმი]
`Max()` და `Average()` გამონაკლისს იწვევს, თუ ელემენტები არ არის. ჯერ `Count` შეამოწმე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-above-average"}

::exercise{slug="cs-predict-references"}

::exercise{slug="cs-fix-removal"}

::exercise{slug="cs-array-or-list"}

::exercise{slug="cs-podium"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
