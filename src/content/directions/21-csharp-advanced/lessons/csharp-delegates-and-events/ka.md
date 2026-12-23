---
title: ლამბდები, დელეგატები და მოვლენები
summary: გადაეცი კოდი მნიშვნელობასავით. ფუნქციებს ცვლადებში შეინახავ, სხვა მეთოდებს გადასცემ, გაიგებ, რას იმახსოვრებს ლამბდა, და ობიექტებს ათქმევინებ, რომ რაღაც მოხდა.
objectives:
  - ფუნქციების შენახვა და გადაცემა Func-ითა და Action-ით
  - ლამბდა გამოსახულებებისა და მეთოდზე მითითებების დაწერა
  - ახსნა, რომელ ცვლადებს იჭერს ლამბდა
  - მოვლენის აღწერა, გამოწერა და გამოწერის გაუქმება
---

## რატომ გადავცეთ ფუნქციები {#why}

დახარისხება ფასით, სახელით, თარიღით: პროცედურა ყოველთვის ერთი და იგივეა, იცვლება მხოლოდ კითხვა "რას ვადარებ?" სამი დახარისხების მეთოდის დაწერის ნაცვლად ერთ მეთოდს პატარა ფუნქციას აძლევ, რომელიც ამ კითხვას პასუხობს. მთელი LINQ, რომელსაც შემდეგ ისწავლი, ამ იდეაზეა აგებული.

:::beginner
**ლამბდა გამოსახულება** უსახელო ფუნქციაა. `=>`-ის მარცხნივ პარამეტრები დგას, მარჯვნივ კი შედეგი:

```csharp title="lambda.cs" runnable
Func<int, int> twice = x => x * 2;
Func<int, int, int> add = (a, b) => a + b;

Console.WriteLine(twice(5)); // 10
Console.WriteLine(add(2, 3)); // 5
```

`Func<int, int>` ცვლადის ტიპია: ფუნქცია, რომელიც `int`-ს იღებს და `int`-ს აბრუნებს. **ბოლო** ტიპი ყოველთვის შედეგია.

ფუნქცია შედეგის გარეშე `Action`-ია:

```csharp title="action.cs" runnable
Action<string> greet = name => Console.WriteLine($"Hello, {name}!");

greet("Nino"); // Hello, Nino!
greet("Luka"); // Hello, Luka!
```

ლამბდები უკვე გამოგიყენებია: `queue.RemoveAll(name => name.Length == 4)` გადასცემს ფუნქციას, რომელიც ყოველ ელემენტზე პასუხობს, უნდა წაიშალოს თუ არა.
:::

:::deep

## რა არის დელეგატი {#delegate-type}

`Func` და `Action` **დელეგატებია**, მეთოდებზე მითითებების ტიპები. საკუთარი დელეგატის აღწერაც შეგიძლია, თუ სახელი კოდს უფრო გასაგებს ხდის:

```csharp runnable
PriceRule half = price => price / 2;
Console.WriteLine(half(9m)); // 4.5

delegate decimal PriceRule(decimal price);
```

დელეგატი რამდენიმე მეთოდს შეიძლება შეიცავდეს. `+=` ერთს ამატებს, გამოძახება კი ყველას რიგრიგობით ასრულებს. მოვლენები სწორედ ამას იყენებს:

```csharp runnable
Action steps = () => Console.WriteLine("first");
steps += () => Console.WriteLine("second");
steps();
```

თუ რამდენიმემეთოდიან დელეგატს შედეგი აქვს, მხოლოდ ბოლო მეთოდის შედეგს მიიღებ.

## Closure-ები {#closures}

ლამბდას გარემოს ცვლადების გამოყენება შეუძლია. ის იჭერს თავად **ცვლადს** და არა მის იმ მომენტის მნიშვნელობას:

```csharp runnable
int factor = 2;
Func<int, int> multiply = x => x * factor;

factor = 10;
Console.WriteLine(multiply(3)); // 30
```

კომპილატორი ამისთვის დამალულ კლასს ქმნის, რომელშიც ცვლადი ცოცხლობს. ასე მთვლელს შეუძლია მდგომარეობა შეინარჩუნოს, თუმცა მისი შემქმნელი მეთოდი დიდი ხნის დამთავრებულია:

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

თუ ლამბდის წინ `static` წერია, კომპილატორი დაჭერას კრძალავს.

## ციკლების ხაფანგი {#loop-trap}

`for` ციკლის ცვლადი ყველა წრისთვის ერთადერთია, `foreach`-ისა კი ყოველ წრეში ახალია:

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

`for` ციკლში მნიშვნელობა ჯერ ცალკე ცვლადში დააკოპირე: `int copy = i;`.
:::

## ფუნქციების გადაცემა {#passing}

მეთოდს შეუძლია ფუნქცია პარამეტრად მიიღოს და საჭიროებისას გამოიძახოს:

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

ლამბდის ნაცვლად მეთოდის სახელის გადაცემაც შეგიძლია, ფრჩხილების გარეშე. `IsSmall` თავად მეთოდს ნიშნავს, `IsSmall(3)` კი მის შედეგს.

.NET-ის ბევრი მეთოდი ასე მუშაობს:

```csharp title="sort.cs" runnable
List<string> words = ["water", "tea", "coffee"];

words.Sort((a, b) => a.Length.CompareTo(b.Length));
Console.WriteLine(string.Join(" ", words)); // tea water coffee

words.ForEach(Console.WriteLine);
Console.WriteLine(words.Exists(w => w.StartsWith('c'))); // True
```

თუ ლამბდას რამდენიმე ბრძანება სჭირდება, ფიგურულ ფრჩხილებსა და `return`-ს იღებს:

```csharp title="block.cs" runnable
Func<int, string> describe = n =>
{
    string size = n > 100 ? "large" : "small";
    return $"{n} is {size}";
};

Console.WriteLine(describe(250)); // 250 is large
```

## ფუნქციების დაბრუნება {#returning}

მეთოდს ფუნქციის შექმნა და დაბრუნებაც შეუძლია:

```csharp title="returning.cs" runnable
Func<decimal, decimal> summer = Discount(20);
Func<decimal, decimal> member = Discount(5);

Console.WriteLine(summer(50m)); // 40
Console.WriteLine(member(summer(50m))); // 38

Func<decimal, decimal> Discount(int percent) => price => price * (100 - percent) / 100;
```

დაბრუნებული ფუნქცია თავის `percent`-ს იმახსოვრებს. ამას **closure** ჰქვია.

## მოვლენები {#events}

ზოგჯერ ობიექტმა არ იცის, ვის აინტერესებს ცვლილება. ის აცხადებს, რომ რაღაც მოხდა, და ვისაც უნდა, უსმენს. ამისთვის არსებობს **მოვლენა** (event):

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

- `event EventHandler<...>? PriceChanged` მოვლენას აცხადებს. სანამ არავინ უსმენს, ის `null`-ია, ამიტომ იწერება `?.Invoke`.
- `+=` გამოიწერს, `-=` კი გამოწერას აუქმებს.
- შეთანხმების მიხედვით, მსმენელი გამგზავნსა და დეტალების ობიექტს იღებს.

`event` უზრუნველყოფს, რომ მოვლენა მხოლოდ თავად კლასმა გამოიწვიოს. გარედან მხოლოდ `+=` და `-=` შეიძლება.

:::note[თუ JavaScript იცი]
- ლამბდები arrow ფუნქციებს ჰგავს: `x => x * 2`. თუმცა ცვლადის ტიპი (`Func<int, int>`) ცნობილი უნდა იყოს.
- მოვლენაზე `+=` შეესაბამება `addEventListener`-ს, `-=` კი `removeEventListener`-ს. აქაც ლამბდის მოშორება მხოლოდ მაშინ შეიძლება, თუ ის ცვლადში შეინახე.
- Closure-ები იმავენაირად მუშაობს. მაგრამ ფრთხილად: `for (int i ...)` JavaScript-ის `var`-ივით იქცევა და არა `let`-ივით.
:::

## რეალურ პროგრამაში {#uses}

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

წესები მონაცემებია. ახალი წესი სიაში ერთი დამატებითი ხაზია, ქვემოთ მდგომი ციკლი კი უცვლელი რჩება.

## ხშირი შეცდომები {#mistakes}

:::mistake[გამოძახება გადაცემის ნაცვლად]
`CountWhere(numbers, IsSmall())` მეთოდის მაშინვე გამოძახებას ცდილობს. ფრჩხილების გარეშე გადასცემ: `CountWhere(numbers, IsSmall)`.
:::

:::mistake[გამოწერის გაუქმების დავიწყება]
მოვლენის მქონე ობიექტი ყველა თავის მსმენელს მეხსიერებაში ინარჩუნებს. თუ ხანმოკლე ობიექტი ხანგრძლივს უსმენს, როცა საჭირო აღარ არის, `-=` გამოიყენე.
:::

:::mistake[მოვლენის გამოწვევა ?.-ის გარეშე]
`PriceChanged(this, e)` `NullReferenceException`-ს იწვევს, თუ არავინ უსმენს. გამოიყენე `PriceChanged?.Invoke(this, e)`.
:::

:::mistake[ძალიან გრძელი ლამბდები]
თუ ლამბდა რამდენიმე ხაზზე გრძელია, სახელი დაარქვი: ჩვეულებრივი მეთოდის წაკითხვა და შემოწმება უფრო ადვილია.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-filter-function"}

::exercise{slug="cs-predict-closure"}

::exercise{slug="cs-fix-loop-capture"}

::exercise{slug="cs-choose-delegate"}

::exercise{slug="cs-stock-event"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
