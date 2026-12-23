---
title: null-ისგან დაცვა
summary: ზოგჯერ მნიშვნელობა არ არსებობს, მაგალითად ტელეფონის ნომერი არ არის ან ძებნამ ვერაფერი იპოვა. ასეთ ადგილებს კითხვის ნიშნით მონიშნავ, კომპილატორს გაფრთხილებას მიანდობ და არარსებულ მნიშვნელობას რამდენიმე მოკლე ოპერატორით დაამუშავებ.
objectives:
  - კითხვის ნიშნით თქმა, რომ მნიშვნელობა შეიძლება არ იყოს
  - კომპილატორის null გაფრთხილებების გაგება და მოგვარება
  - ოპერატორების ?., ?? და ??= გამოყენება
  - გადაწყვეტა, როდის არის null სწორი პასუხი
---

## რატომ არის null პრობლემა {#why}

`null` ნიშნავს "აქ არაფერია". ეს სასარგებლოა მომხმარებლისთვის, რომელსაც ტელეფონის ნომერი არ აქვს. საშიში მაშინ ხდება, როცა პროგრამა მას არ ელოდება: ვინც არაფერს სიგრძეს ჰკითხავს, `NullReferenceException`-ს მიიღებს, რაც ერთ-ერთი ყველაზე ხშირი ავარიაა. C#-ს ასეთი ადგილების უმეტესობის პოვნა პროგრამის გაშვებამდე შეუძლია, თუ ეტყვი, სად შეიძლება მნიშვნელობა არ იყოს.

:::beginner
ტიპის შემდეგ კითხვის ნიშანი ამბობს: აქ შეიძლება იყოს მნიშვნელობა ან `null`.

```csharp title="nullable.cs" runnable
string name = "Nino";
string? phone = null;

if (phone is null)
{
    Console.WriteLine($"{name} has no phone number"); // Nino has no phone number
}
```

`string` კითხვის ნიშნის გარეშე გვპირდება, რომ ტექსტი ყოველთვის არის. ამ დაპირებას კომპილატორი ამოწმებს.

რიცხვებთანაც ასეა. ჩვეულებრივი `int` ვერასდროს იქნება `null`, `int?` კი შეიძლება იყოს:

```csharp title="nullable-int.cs" runnable
int? rating = null;
Console.WriteLine(rating is null); // True

rating = 5;
Console.WriteLine(rating); // 5
```

`null` და 0 სხვადასხვა რამეა: 0 ვარსკვლავი ძალიან ცუდი შეფასებაა, `null` კი საერთოდ არ არის შეფასება.
:::

:::deep

## რა არის სინამდვილეში კითხვის ნიშანი {#under-the-hood}

`int?` ცალკე ტიპია, `Nullable<int>`, თვისებებით `HasValue` და `Value`. `string?` კი პროგრამის მუშაობისას იგივე ტიპია, რაც `string`. კითხვის ნიშანი მხოლოდ კომპილატორისთვის განკუთვნილი ინფორმაციაა. ამიტომ, ყველა შემოწმების მიუხედავად, პროგრამამ შეიძლება მაინც მიიღოს `null`, მაგალითად ძველი ბიბლიოთეკებიდან, JSON-იდან ან ახლად შექმნილი მასივებიდან:

```csharp runnable
string[] names = new string[2];
names[0] = "Nino";

Console.WriteLine(names[0].Length); // 4
Console.WriteLine(names[1].Length); // error
```

აქ კომპილატორი არ გვაფრთხილებს, თუმცა `names[1]` არასდროს შევსებულა.

## ანგარიში null-ით {#arithmetic}

თუ ერთი მხარე `null`-ია, შედეგიც `null`-ია, `<`-ითა და `>`-ით შედარება კი `false`-ს იძლევა:

```csharp runnable
int? stock = null;
int? more = stock + 5;

Console.WriteLine(more is null); // True
Console.WriteLine(stock > 0); // False
Console.WriteLine(stock <= 0); // False
```

ორივე შედარება `false`-ია, ამიტომ ერთ-ერთიდან საპირისპიროს ნუ დაასკვნი.

## უთხარი კომპილატორს, რაც იცი {#attributes}

თუ შენი მეთოდი `true`-ს მხოლოდ მაშინ აბრუნებს, როცა მნიშვნელობა არსებობს, ეს ატრიბუტით შეგიძლია თქვა. ასე იქცევა `TryGetValue`:

```csharp runnable
using System.Diagnostics.CodeAnalysis;

if (TryFind("tea", out string? shelf))
{
    Console.WriteLine(shelf.ToUpper()); // A3
}

bool TryFind(string product, [NotNullWhen(true)] out string? shelf)
{
    shelf = product == "tea" ? "a3" : null;
    return shelf is not null;
}
```
:::

## კომპილატორი გაფრთხილებს {#warnings}

თუ მნიშვნელობას, რომელიც შეიძლება `null` იყოს, შემოწმების გარეშე იყენებ, გაფრთხილებას იღებ. პროგრამა მაინც ეშვება, მაგრამ ადგილი მონიშნულია:

```csharp title="warning.cs" runnable
string? nickname = FindNickname("Nino");
Console.WriteLine(nickname.Length); // warning: may be null

string? FindNickname(string name) => name == "Nino" ? "Nini" : null;
```

`CS8602: Dereference of a possibly null reference` ნიშნავს: Nino-სთვის მუშაობს, სხვებისთვის კი ავარია იქნებოდა. შემოწმების შემდეგ კომპილატორმა იცის, რომ მნიშვნელობა არსებობს, და გაფრთხილება ქრება:

```csharp title="checked.cs" runnable
string? nickname = FindNickname("Luka");

if (nickname is not null)
{
    Console.WriteLine(nickname.Length);
}
else
{
    Console.WriteLine("No nickname"); // No nickname
}

string? FindNickname(string name) => name == "Nino" ? "Nini" : null;
```

ეს გაფრთხილებები შეცდომებივით სერიოზულად აღიქვი. ბევრ პროექტში ისინი აწყობას აჩერებს.

## null-ის მოკლედ დამუშავება {#operators}

| ოპერატორი | მნიშვნელობა                                               |
| --------- | --------------------------------------------------------- |
| `a?.B`    | `a`-ს `B`, ან `null`, თუ `a` `null`-ია                    |
| `a ?? b`  | `a`, ან `b`, თუ `a` `null`-ია                             |
| `a ??= b` | `a`-ს `b`-ს ანიჭებს, მაგრამ მხოლოდ თუ `a` `null`-ია       |

```csharp title="operators.cs" runnable
string? city = null;

Console.WriteLine(city?.Length is null); // True
Console.WriteLine(city ?? "unknown"); // unknown
Console.WriteLine(city?.ToUpper() ?? "NO CITY"); // NO CITY

city ??= "Tbilisi";
city ??= "Batumi";
Console.WriteLine(city); // Tbilisi
```

`?.`-ის გადაბმა შეიძლება: `order?.Customer?.Address?.City`-ში პირველივე `null` მთელ გამოსახულებას ამთავრებს.

## null თუ გამონაკლისი? {#or-throw}

თუ მნიშვნელობა აუცილებლად უნდა იყოს, ადრევე დაამთავრე გასაგები შეტყობინებით. `??`-ის შემდეგ `throw`-იც შეიძლება იდგეს:

```csharp title="throw.cs" runnable
var settings = new Dictionary<string, string> { ["language"] = "ka" };

string language = Read("language");
Console.WriteLine(language); // ka
Read("currency");

string Read(string key) =>
    settings.GetValueOrDefault(key) ?? throw new InvalidOperationException($"{key} is missing"); // error
```

პრაქტიკული წესი: თუ ჩვეულებრივია, რომ ვერაფერი მოიძებნა, დააბრუნე `null` და `?`-ით მონიშნე. თუ ეს ხარვეზია, გამოიწვიე გამონაკლისი. კოლექციების შემთხვევაში `null`-ის ნაცვლად **ცარიელი სია** დააბრუნე. მაშინ `foreach` შემოწმების გარეშე მუშაობს.

## ძახილის ნიშანი {#forgiving}

ზოგჯერ კომპილატორზე მეტი იცი. გამოსახულების შემდეგ დაწერილი `!` გაფრთხილებას აჩუმებს. აქამდე ასე იყენებდი `Console.ReadLine()!`-ს:

```csharp title="forgiving.cs" runnable
// input: Nino
string name = Console.ReadLine()!;
Console.WriteLine($"Hello, {name}!"); // Hello, Nino!
```

`!` არაფერს ამოწმებს. თუ მაინც `null` მოვიდა, პროგრამა შემდეგ გამოყენებაზე ავარიულად გაჩერდება. რეალურ პროგრამებში უკეთესი არჩევანია `Console.ReadLine() ?? ""`.

:::note[თუ JavaScript იცი]
- არსებობს მხოლოდ `null`, `undefined` არ არის.
- `?.`, `??` და `??=` ისე მუშაობს, როგორც JavaScript-ში. სიებისთვის `list?.[0]`-ის ნაცვლად იწერება `list?[0]`.
- `||` `null`-თან არ გამოგადგება, რადგან მხოლოდ `bool`-თან მუშაობს. გამოიყენე `??`.
- თუ TypeScript იცი `strictNullChecks`-ით: `string?` შეესაბამება `string | null`-ს, `!` კი იმავეს ნიშნავს.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="profile.cs" runnable
List<Customer> customers =
[
    new() { Name = "Nino", Address = new Address { City = "Tbilisi", Street = "Rustaveli 5" } },
    new() { Name = "Luka", Address = new Address { City = "Batumi" } },
    new() { Name = "Ana" },
];

foreach (Customer customer in customers)
{
    string city = customer.Address?.City ?? "no address";
    string street = customer.Address?.Street ?? "-";
    Console.WriteLine($"{customer.Name,-6}{city,-12}{street}");
}

Customer? found = customers.FirstOrDefault(c => c.Name == "Gio");
Console.WriteLine(found?.Name ?? "Gio was not found"); // Gio was not found

class Customer
{
    public required string Name { get; init; }
    public Address? Address { get; init; }
}

class Address
{
    public required string City { get; init; }
    public string? Street { get; init; }
}
```

თავად კლასები აჩვენებს, რა არის სავალდებულო და რა შეიძლება არ იყოს. `FirstOrDefault` `null`-ს აბრუნებს, თუ არაფერი ემთხვევა, `Customer`-ის შემდეგ მდგომი კითხვის ნიშანი კი ამას გახსენებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[გაფრთხილებების გაჩუმება !-ით]
`!` გაფრთხილებას აქრობს და არა პრობლემას. შეამოწმე `is not null`-ით ან `??`-ით სათადარიგო მნიშვნელობა მიეცი.
:::

:::mistake[ყველაფრის ?-ით მონიშვნა]
თუ ყველა თვისება შეიძლება `null` იყოს, ყოველ გამოყენებას შემოწმება სჭირდება. აუცილებელი მნიშვნელობები `required`-ით სავალდებულო გახადე.
:::

:::mistake[Value-ს გამოყენება შემოწმების გარეშე]
`rating.Value` `null`-ზე გამონაკლისს იწვევს. გამოიყენე `rating ?? 0` ან `if (rating is int stars)`.
:::

:::mistake[სიის ნაცვლად null-ის დაბრუნება]
ვინც მეთოდს იძახებს, ადრე თუ გვიან შემოწმებას დაივიწყებს. `return [];` უსაფრთხოა.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-display-name"}

::exercise{slug="cs-predict-null"}

::exercise{slug="cs-fix-null-crash"}

::exercise{slug="cs-choose-null"}

::exercise{slug="cs-average-rating"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
