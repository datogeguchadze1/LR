---
title: გამონაკლისები
summary: ფაილები იკარგება, შემავალი მონაცემები არასწორია, კავშირი წყდება. წაიკითხავ შეცდომის შეტყობინებებს, გამონაკლისებს try-თა და catch-ით უპასუხებ, თავადაც გამოიწვევ მათ და უზრუნველყოფ, რომ რესურსები ყოველთვის გათავისუფლდეს.
objectives:
  - გამონაკლისისა და მისი stack trace-ის წაკითხვა
  - მოსალოდნელი პრობლემების დამუშავება try-თა და catch-ით
  - გამონაკლისის გამოწვევა სასარგებლო შეტყობინებით
  - დალაგება finally-თა და using-ით
---

## რატომ სჭირდება პროგრამას გეგმა შეცდომებისთვის {#why}

ვიღაც 3-ის ნაცვლად "three"-ს წერს. ფაილი წაშლილია. სერვერი არ პასუხობს. ასეთი რამ ყველა პროგრამაში ხდება და კოდის ბრალი არ არის. მთავარია, რა მოხდება შემდეგ: პროგრამა გაითიშება, არასწორ შედეგს ვერავინ შეამჩნევს თუ გასაგები შეტყობინება გამოჩნდება.

:::beginner
როცა რაღაც არასწორად მიდის, C# **გამონაკლისს** იწვევს. თუ გეგმა არ გაქვს, პროგრამა იქვე მთავრდება:

```csharp title="crash.cs" runnable
Console.WriteLine("Start"); // Start
int number = int.Parse("three"); // error
Console.WriteLine("This line is never reached");
```

შეტყობინება ასახელებს გამონაკლისის სახეობას (`System.FormatException`), მიზეზსა და ხაზს.

`try` რაღაცას ცდის, `catch` კი აღწერს, რა მოხდეს, თუ არ გამოვა:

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

როცა გამონაკლისი ხდება, `try` ბლოკის დანარჩენი ნაწილი გამოიტოვება.
:::

:::deep

## გამონაკლისის გზა {#propagation}

თუ მეთოდი გამონაკლისს არ იჭერს, ის გამომძახებელთან მიდის, შემდეგ მის გამომძახებელთან და ასე შემდეგ. თუ არავინ დაიჭერს, პროგრამა მთავრდება. ამ გზას **stack trace** აჩვენებს. პირველი ხაზი ის ადგილია, სადაც ეს მოხდა:

```csharp runnable
Console.WriteLine(Average([]));

int Average(int[] numbers) => Divide(numbers.Sum(), numbers.Length);

int Divide(int a, int b) => a / b; // error
```

ამიტომ stack trace ზემოდან წაიკითხე, სანამ შენი კოდის ხაზს არ იპოვი.

## სწორად გადაცემა {#rethrow}

თუ გამონაკლისის მხოლოდ ჩაწერა და შემდეგ გადაცემა გინდა, დაწერე `throw;` სახელის გარეშე. `throw e;` stack trace-ს თავიდან დაიწყებდა და თავდაპირველი ადგილი დაიკარგებოდა. თუ მის ნაცვლად ახალ გამონაკლისს იწვევ, ძველი მეორე არგუმენტად გადაეცი. მაშინ ის `InnerException`-ის სახით იქნება ხელმისაწვდომი:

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

## ფასი {#cost}

`try` ბლოკი თითქმის არაფერი ღირს, გამონაკლისის გამოწვევა კი `if`-ზე ათასობით ჯერ ნელია. იმისთვის, რაც მუდმივად ხდება, მაგალითად არასწორი შეყვანა, `TryParse` სჯობს.
:::

## სხვადასხვა სახეობა {#kinds}

გამონაკლისის ყოველი სახეობა კლასია. რამდენიმე `catch` ბლოკი ზემოდან ქვემოთ მოწმდება, ამიტომ უფრო კონკრეტულები პირველია:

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

`e` გამონაკლისის ობიექტია, რომელსაც აქვს `e.Message` და `e.StackTrace`. `Exception` ყველაფერს შეესაბამება, ამიტომ ბოლოში დგას.

გამონაკლისები, რომლებსაც ხშირად შეხვდები:

| გამონაკლისი                   | მიზეზი                                      |
| ----------------------------- | ------------------------------------------- |
| `FormatException`             | ტექსტს მოსალოდნელი ფორმა არ აქვს            |
| `ArgumentException`           | არგუმენტს აზრი არ აქვს                      |
| `IndexOutOfRangeException`    | პოზიცია მასივის გარეთ                       |
| `KeyNotFoundException`        | ლექსიკონში გასაღები არ არის                 |
| `NullReferenceException`      | მიმართვა `null`-ის წევრზე                   |
| `InvalidOperationException`   | გამოძახება მიმდინარე მდგომარეობას არ ერგება |

`when`-ით `catch` ბლოკი დამატებით პირობას იღებს: `catch (HttpRequestException e) when (e.StatusCode == HttpStatusCode.NotFound)`.

## გამონაკლისის გამოწვევა {#throwing}

თუ მეთოდს თავისი საქმის შესრულება არ შეუძლია, ეს ცხადად უნდა თქვას და არასწორი მნიშვნელობა არ დააბრუნოს:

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

`nameof(percent)` სახელს ტექსტად იძლევა და პარამეტრის გადარქმევისას თავადაც იცვლება. ხშირი შემოწმებებისთვის მოკლე ფორმები არსებობს:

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

## საკუთარი გამონაკლისები {#custom}

შენი სფეროს პრობლემებისთვის საკუთარი კლასი ღირს. მაშინ გამომძახებელს ზუსტად ამ პრობლემის დაჭერა და დამატებითი დეტალების წაკითხვა შეუძლია:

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

`: Exception` ნიშნავს, რომ კლასი `Exception`-ის განსაკუთრებული სახეობაა. ამას მემკვიდრეობა ჰქვია და ცალკე გაკვეთილი აქვს.

## ყოველთვის დალაგება {#finally}

`finally` ბლოკი ყველა შემთხვევაში სრულდება, იყო გამონაკლისი თუ არა. ფაილებისა და კავშირებისთვის `using` უფრო მოკლეა: ის მათ ბლოკის ბოლოს ავტომატურად ხურავს.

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

გამონაკლისის მიუხედავად ფაილი დაიხურა და ხაზი შენახულია. `using` ყველა კლასთან მუშაობს, რომელსაც `Dispose` მეთოდი აქვს.

:::note[თუ JavaScript იცი]
- `catch` შეგიძლია გამონაკლისის ერთი სახეობით შემოფარგლო. დანარჩენი თავისით მიდის ზემოთ, ამიტომ `if (e instanceof ...)` საჭირო არ არის.
- `throw`-ს მხოლოდ `Exception` კლასის ობიექტები შეიძლება გადასცე და არა ტექსტი.
- პოზიცია მასივის გარეთ ან არარსებული გასაღები გამონაკლისს იწვევს. შეცდომები უფრო ადრე ჩანს, ვიდრე `undefined`-ის შემთხვევაში.
- `using` JavaScript-ში მხოლოდ ცოტა ხანია არსებობს. C#-ში მას ყველაფრისთვის იყენებენ, რაც უნდა დაიხუროს.
:::

## რეალურ პროგრამაში {#uses}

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

ერთი დაზიანებული ხაზი იმპორტს არ აჩერებს, შეტყობინებები კი ზუსტად ამბობს, სად უნდა ნახო.

## ხშირი შეცდომები {#mistakes}

:::mistake[ცარიელი catch]
`catch { }` ყველა პრობლემას მალავს, შენს საკუთარ შეცდომებსაც. შეტყობინება მაინც დაბეჭდე, ან საერთოდ ნუ დაიჭერ.
:::

:::mistake[ყველაფრის დაჭერა]
`catch (Exception)` დიდი ბლოკების ირგვლივ მოულოდნელ შეცდომებს მოსალოდნელს ამსგავსებს. დაიჭირე ის სახეობები, რომელთა დამუშავებაც მართლა შეგიძლია.
:::

:::mistake[გამონაკლისები if-ის ნაცვლად]
თუ არარსებული გასაღები ან არასწორი შეყვანა ჩვეულებრივი შემთხვევაა, გამოიყენე `TryGetValue` ან `TryParse`.
:::

:::mistake[შეტყობინება დეტალების გარეშე]
"Error" არავის ეხმარება. თქვი, რას ელოდებოდი და რა მოვიდა: `'abc' is not a price`.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-safe-quantity"}

::exercise{slug="cs-predict-finally"}

::exercise{slug="cs-fix-catch"}

::exercise{slug="cs-choose-exception"}

::exercise{slug="cs-retry"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
