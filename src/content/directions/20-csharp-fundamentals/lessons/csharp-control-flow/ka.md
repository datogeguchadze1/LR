---
title: პირობები და ციკლები
summary: პროგრამები წყვეტს და იმეორებს. დაწერ პირობებს if-ითა და switch-ით, გააერთიანებ მათ, გაიმეორებ ბრძანებებს for-ით, foreach-ითა და while-ით და ციკლიდან საჭირო მომენტში გამოხვალ.
objectives:
  - გადაწყვეტილების მიღება if-ით, else-ითა და პირობითი ოპერატორით
  - პირობების გაერთიანება &&-ით, ||-ითა და !-ით
  - ბევრ შემთხვევას შორის არჩევა switch გამოსახულებით
  - ბრძანებების გამეორება for-ით, foreach-ითა და while-ით
---

## რატომ სჭირდება პროგრამას გადაწყვეტილებები {#why}

მაღაზია ფასდაკლებას მხოლოდ გარკვეული თანხის ზემოთ იძლევა. შესვლა სამი ცდის შემდეგ იბლოკება. ანგარიშში თითო შეკვეთას თითო ხაზი აქვს, რამდენიც არ უნდა იყოს. პირობებისა და ციკლების გარეშე პროგრამა ყოველთვის ზუსტად ერთსა და იმავეს გააკეთებდა.

:::beginner
`if` ბლოკს მხოლოდ მაშინ ასრულებს, როცა ფრჩხილებში ჩაწერილი პირობა ჭეშმარიტია. `else` ყველა სხვა შემთხვევას ფარავს:

```csharp title="if.cs" runnable
int age = 15;

if (age >= 18)
{
    Console.WriteLine("Adult ticket");
}
else
{
    Console.WriteLine("Child ticket"); // Child ticket
}
```

ფიგურული ფრჩხილები აჩვენებს, რა ეკუთვნის ერთმანეთს. პირობები მნიშვნელობებს ადარებს: `==` (ტოლია), `!=` (არ არის ტოლი), `<`, `>`, `<=` და `>=`.

`for` ციკლი ბლოკს გარკვეული რაოდენობით იმეორებს:

```csharp title="for.cs" runnable
for (int i = 1; i <= 3; i++)
{
    Console.WriteLine($"Round {i}");
}
```

ფრჩხილებში სამი ნაწილია: დასაწყისი (`int i = 1`), შემდეგი წრის პირობა (`i <= 3`) და ნაბიჯი ყოველი წრის შემდეგ (`i++`).

`foreach` კოლექციის ყველა ელემენტს ჩაუყვება, მაგალითად ტექსტის სიმბოლოებს:

```csharp title="foreach.cs" runnable
foreach (char letter in "tea")
{
    Console.WriteLine(letter);
}
```
:::

:::deep

## შემოკლებული გამოთვლა {#short-circuit}

`&&` მარჯვენა მხარეს არ უყურებს, თუ მარცხენა უკვე მცდარია, `||` კი მაშინ, თუ მარცხენა ჭეშმარიტია. ამიტომ შემოწმებას შეუძლია დაიცვას ის, რაც შემდეგ მოდის:

```csharp runnable
string text = "";

if (text.Length > 0 && text[0] == '#')
{
    Console.WriteLine("Comment");
}
Console.WriteLine("No exception"); // No exception
```

`&`-ის შემთხვევაში ორივე მხარე ყოველთვის გამოითვლებოდა და `text[0]` გამონაკლისს გამოიწვევდა.

## Switch ბრძანება {#switch-statement}

Switch გამოსახულების გარდა არსებობს უფრო ძველი ბრძანებაც. ის მნიშვნელობის მოცემის ნაცვლად ბრძანებებს ასრულებს. ყოველი შემთხვევა `break`-ით, `return`-ით ან მსგავსით უნდა მთავრდებოდეს. შემდეგ შემთხვევაში ჩავარდნა, როგორც C-ში, დაუშვებელია:

```csharp runnable
string command = "stop";

switch (command)
{
    case "start":
    case "run":
        Console.WriteLine("Starting");
        break;
    case "stop":
        Console.WriteLine("Stopping"); // Stopping
        break;
    default:
        Console.WriteLine("Unknown");
        break;
}
```

## ციკლები და ცვლილებები {#modification}

სანამ `foreach` სიას ჩაუყვება, სიის შეცვლა არ შეიძლება. წინააღმდეგ შემთხვევაში `InvalidOperationException` მოხდება. ჯერ შეაგროვე, რისი მოშორებაც გინდა, ან ბოლოდან დაწყებული `for` ციკლი გამოიყენე.
:::

## რამდენიმე შემთხვევა {#else-if}

`else if` დამატებით პირობებს ამატებს. ისინი ზემოდან ქვემოთ მოწმდება და მხოლოდ **პირველი** ჭეშმარიტი ითვლება:

```csharp title="else-if.cs" runnable
int points = 85;
string grade;

if (points >= 90)
{
    grade = "excellent";
}
else if (points >= 70)
{
    grade = "good";
}
else
{
    grade = "practise more";
}

Console.WriteLine(grade); // good
```

ორ მნიშვნელობას შორის არჩევისთვის უფრო მოკლეა **პირობითი ოპერატორი**: `პირობა ? მნიშვნელობა თუ ჭეშმარიტია : მნიშვნელობა თუ მცდარია`.

```csharp title="conditional.cs" runnable
int items = 1;
string word = items == 1 ? "item" : "items";
Console.WriteLine($"{items} {word}"); // 1 item
```

## პირობების გაერთიანება {#logic}

`&&` ნიშნავს "და"-ს, `||` "ან"-ს, `!` კი პირობას აბრუნებს:

```csharp title="logic.cs" runnable
int hour = 14;
bool holiday = false;

bool open = hour >= 9 && hour < 18 && !holiday;
Console.WriteLine(open); // True

bool weekend = false;
Console.WriteLine(weekend || holiday); // False
```

შუალედს ორი შედარება სჭირდება. `9 <= hour < 18` არ კომპილირდება.

## ბევრი შემთხვევა: switch {#switch}

თუ ბევრ შემთხვევას შორის ერთი მნიშვნელობა წყვეტს, **switch გამოსახულება** უფრო ადვილი წასაკითხია. ის მნიშვნელობას იძლევა:

```csharp title="switch.cs" runnable
string day = "Sat";

string opening = day switch
{
    "Sat" => "10 to 16",
    "Sun" => "closed",
    _ => "9 to 18",
};
Console.WriteLine(opening); // 10 to 16

int points = 85;
string grade = points switch
{
    >= 90 => "excellent",
    >= 70 => "good",
    _ => "practise more",
};
Console.WriteLine(grade); // good
```

`_` ყველა დანარჩენს ნიშნავს. აქაც პირველი დამთხვევა ითვლება.

## გამეორება, სანამ პირობა ჭეშმარიტია {#while}

`while` იმეორებს, სანამ პირობა ჭეშმარიტია. მას მაშინ იყენებენ, როცა წრეების რაოდენობა წინასწარ უცნობია:

```csharp title="while.cs" runnable
decimal savings = 100m;
int years = 0;

while (savings < 120m)
{
    savings *= 1.05m;
    years++;
}
Console.WriteLine($"{years} years: {savings:F2}"); // 4 years: 121.55
```

ციკლის შიგნით რაღაცამ პირობა უნდა შეცვალოს. წინააღმდეგ შემთხვევაში ის არასდროს მთავრდება. ამ გვერდზე ასეთი პროგრამა რამდენიმე წამში ჩერდება.

`do { ... } while (condition);` ბოლოს ამოწმებს, ამიტომ ბლოკი ერთხელ მაინც სრულდება.

## გამოსვლა და გამოტოვება {#break}

`break` ციკლს მაშინვე ამთავრებს, `continue` კი შემდეგ წრეზე გადადის:

```csharp title="break.cs" runnable
for (int n = 1; n <= 10; n++)
{
    if (n % 2 == 1)
    {
        continue;
    }
    if (n > 6)
    {
        break;
    }
    Console.WriteLine(n);
}
```

ეს ბეჭდავს 2-ს, 4-სა და 6-ს: კენტი რიცხვები გამოტოვებულია, 8-ზე კი ციკლი მთავრდება.

:::note[თუ JavaScript იცი]
- პირობა `bool` უნდა იყოს. `if (name)` ან `if (count)` არ კომპილირდება. დაწერე `if (count > 0)`.
- `===` არ არსებობს. `==` ტიპებს არასდროს გარდაქმნის.
- `foreach (var x in items)` შეესაბამება `for (const x of items)`-ს.
- Switch გამოსახულების შესატყვისი JavaScript-ში არ არის. ის მნიშვნელობას იძლევა და `break` არ სჭირდება.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="login.cs" runnable
// input: tea
// input: 1234
// input: open sesame
const string Password = "open sesame";
const int MaxAttempts = 3;
bool success = false;

for (int attempt = 1; attempt <= MaxAttempts && !success; attempt++)
{
    string? entered = Console.ReadLine();
    success = entered == Password;
    if (!success)
    {
        Console.WriteLine($"Wrong, {MaxAttempts - attempt} attempts left");
    }
}

Console.WriteLine(success ? "Welcome!" : "Locked"); // Welcome!
```

ყოველი ხაზი `// input:` თითო ხაზს აწვდის `Console.ReadLine`-ს.

## ხშირი შეცდომები {#mistakes}

:::mistake[პირობები არასწორი თანმიმდევრობით]
თუ `points >= 70` `points >= 90`-ის წინ დგას, "excellent"-ს ვერავინ მიიღებს. ყველაზე მკაცრი პირობით დაიწყე.
:::

:::mistake[ერთი ზედმეტი წრე]
`for (int i = 0; i <= 5; i++)` ექვსჯერ სრულდება. პოზიციების ჩასავლელად გამოიყენე `i < text.Length`.
:::

:::mistake[წერტილმძიმე if-ის შემდეგ]
`if (x > 5);` ბრძანებას იქვე ამთავრებს და ქვემოთ მდგომი ბლოკი ყოველთვის სრულდება. კომპილატორი გაფრთხილებს: "Possible mistaken empty statement".
:::

:::mistake[ფიგურული ფრჩხილების გამოტოვება]
ფრჩხილების გარეშე `if`-ს მხოლოდ ერთი ბრძანება ეკუთვნის, თუნდაც შეწეული მეტი იყოს. ფრჩხილები ყოველთვის დაწერე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-ticket-price"}

::exercise{slug="cs-predict-loop"}

::exercise{slug="cs-fix-order"}

::exercise{slug="cs-choose-loop"}

::exercise{slug="cs-fizzbuzz"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
