---
title: ტექსტთან მუშაობა
summary: სახელები, მისამართები, შეტყობინებები, ფაილები, თითქმის ყველა პროგრამა ტექსტთან მუშაობს. წაიკითხავ ცალკეულ სიმბოლოებს, ამოჭრი ნაწილებს, მოძებნი, ჩაანაცვლებ, დაყოფ და დააფორმატებ სტრიქონებს და გაიგებ, რატომ არ იცვლება string არასდროს.
objectives:
  - სტრიქონის სიმბოლოებისა და ნაწილების წაკითხვა
  - ტექსტის გასუფთავება, ძებნა და ჩანაცვლება მეთოდებით
  - ტექსტის დაყოფა და კვლავ შეერთება
  - რიცხვების დაფორმატება და სვეტების გასწორება
---

## რატომ სჭირდება ტექსტს ყურადღება {#why}

ადამიანები ზედმეტ ჰარებს წერენ, დიდ და პატარა ასოებს ურევენ და ველებს ცარიელს ტოვებენ. პროგრამა, რომელიც `"Nino "`-ს `"nino"`-ს ადარებს, დამთხვევას ვერ იპოვის. რამდენიმე მეთოდით ტექსტს ისეთ სახეს მისცემ, რომელსაც შეიძლება დაეყრდნო.

:::beginner
`string` სიმბოლოების მწკრივია. `Length` გეტყვის, რამდენია ისინი. ფრჩხილებში პოზიცია იწერება, თვლა კი **0**-დან იწყება:

```csharp title="characters.cs" runnable
string city = "Tbilisi";

Console.WriteLine(city.Length); // 7
Console.WriteLine(city[0]); // T
Console.WriteLine(city[^1]); // i
```

`^1` ბოლოდან ითვლის, ამიტომ ეს ბოლო სიმბოლოა.

**მეთოდები** წერტილის შემდეგ იწერება. ისინი ახალ ტექსტს აბრუნებს:

```csharp title="methods.cs" runnable
string input = "  Nino Beridze ";

Console.WriteLine(input.Trim()); // Nino Beridze
Console.WriteLine(input.Trim().ToUpper()); // NINO BERIDZE
Console.WriteLine("tea".Replace("t", "s")); // sea
```

`Trim` ტექსტის ირგვლივ ჰარებს აშორებს. მეთოდების მიყოლებით გამოძახება შეგიძლია.

ორიგინალი არ იცვლება. თუ შედეგის შენარჩუნება გინდა, შეინახე:

```csharp title="immutable.cs" runnable
string name = " ana ";
name.Trim();
Console.WriteLine($"[{name}]"); // [ ana ]

name = name.Trim();
Console.WriteLine($"[{name}]"); // [ana]
```
:::

:::deep

## სტრიქონები უცვლელია {#immutable}

არცერთი მეთოდი არსებულ სტრიქონს არ ცვლის. ამიტომ რამდენიმე ცვლადს ერთი და იმავე ტექსტის გაზიარება უსაფრთხოდ შეუძლია. ამის ფასი: ციკლში `text += "x"` ყოველ ჯერზე მთელ ტექსტს აკოპირებს. ბევრი ნაწილისთვის გამოიყენე `StringBuilder`, რომელსაც ზრდადი ბუფერი აქვს:

```csharp runnable
using System.Text;

var builder = new StringBuilder();
for (int i = 1; i <= 5; i++)
{
    builder.Append(i).Append(' ');
}
Console.WriteLine(builder.ToString().Trim()); // 1 2 3 4 5
```

რამდენიმე ნაწილისთვის `$"..."` ან `+` სრულიად საკმარისია.

## სიმბოლოები და Unicode {#unicode}

`char` 16 ბიტს ინახავს (UTF-16). ქართული ასოები ერთ `char`-ში ეტევა, ზოგ სიმბოლოს კი ორი სჭირდება, ამიტომ `Length` იმაზე მეტს ითვლის, ვიდრე ხედავ. `text.EnumerateRunes()` სრულ სიმბოლოებს ჩაუყვება.

## სწორი შედარება {#comparison}

`==` სიმბოლოებს ზუსტად ადარებს. თუ შედარებამ დიდი და პატარა ასოები არ უნდა განასხვაოს, ორივე მხარეს ნუ გარდაქმნი, პირდაპირ თქვი, რა გინდა:

```csharp runnable
string typed = "ADMIN";

Console.WriteLine(typed == "admin"); // False
Console.WriteLine(typed.Equals("admin", StringComparison.OrdinalIgnoreCase)); // True
Console.WriteLine(string.Compare("apple", "banana", StringComparison.Ordinal) < 0); // True
```

`Ordinal` სიმბოლოების ნომრებს ადარებს, `CurrentCulture` კი ენის წესებს მიჰყვება, მაგალითად სახელების დახარისხებისას. მომხმარებლის სახელებისთვის, ფაილის სახელებისა და კოდებისთვის `Ordinal` არის სწორი.
:::

## ნაწილების ამოჭრა {#ranges}

ორი წერტილი **შუალედს** აღწერს. დასაწყისი შედის, დასასრული არა:

```csharp title="ranges.cs" runnable
string date = "2026-05-17";

Console.WriteLine(date[0..4]); // 2026
Console.WriteLine(date[5..7]); // 05
Console.WriteLine(date[8..]); // 17
Console.WriteLine(date[..^3]); // 2026-05
```

ტექსტის გარეთ არსებული პოზიცია პროგრამას აჩერებს:

```csharp title="out-of-range.cs" runnable
string word = "tea";
Console.WriteLine(word[3]); // error
```

სამი სიმბოლოს ბოლო პოზიცია 2-ია.

## ძებნა {#searching}

```csharp title="search.cs" runnable
string mail = "nino@example.com";

Console.WriteLine(mail.Contains("@")); // True
Console.WriteLine(mail.StartsWith("nino")); // True
Console.WriteLine(mail.IndexOf('@')); // 4
Console.WriteLine(mail.IndexOf('#')); // -1
Console.WriteLine(mail[(mail.IndexOf('@') + 1)..]); // example.com
```

`IndexOf` პოზიციას იძლევა, ან -1-ს, თუ ვერაფერი იპოვა.

ცარიელია თუ არა ტექსტი, ან მხოლოდ ჰარებისგან ხომ არ შედგება, ამას `string.IsNullOrWhiteSpace(text)` პასუხობს.

## დაყოფა და შეერთება {#split-join}

`Split` ტექსტს გამყოფ ნიშანზე ჭრის და ნაწილების მასივს იძლევა. `string.Join` ნაწილებს აერთებს:

```csharp title="split.cs" runnable
string line = "tea, coffee,cake";

string[] items = line.Split(',', StringSplitOptions.TrimEntries);
Console.WriteLine(items.Length); // 3
Console.WriteLine(items[1]); // coffee
Console.WriteLine(string.Join(" | ", items)); // tea | coffee | cake
```

`TrimEntries` ყოველი ნაწილის ირგვლივ ჰარებს აშორებს.

## დაფორმატება {#formatting}

ფიგურულ ფრჩხილებში ორწერტილის შემდეგ ფორმატი იწერება, მძიმის შემდეგ კი სიგანე:

```csharp title="format.cs" runnable
double value = 1234.5678;

Console.WriteLine($"{value:F2}"); // 1234.57
Console.WriteLine($"{value:N1}"); // 1,234.6
Console.WriteLine($"{0.256:P0}"); // 26 %
Console.WriteLine($"{7:D3}"); // 007
Console.WriteLine($"[{"tea",-8}][{3,5}]"); // [tea     ][    3]
```

დადებითი სიგანე მარჯვნივ ასწორებს, უარყოფითი მარცხნივ. ასე კეთდება სვეტები.

## სპეციალური სიმბოლოები და გრძელი ტექსტი {#literals}

`\n` ახალ ხაზს იწყებს, `\t` ტაბულაციაა, `\"` ბრჭყალი, `\\` კი უკუდახრილი ხაზი. თუ ტექსტში ბევრი ასეთი სიმბოლო ან რამდენიმე ხაზია, სამი ბრჭყალი უფრო მოსახერხებელია. მათ შორის ყველაფერი ზუსტად ისე წერია, როგორც დაიბეჭდება:

```csharp title="raw.cs" runnable
Console.WriteLine("one\ntwo");
Console.WriteLine(@"C:\data\new"); // C:\data\new

string json = """
    {
      "name": "tea"
    }
    """;
Console.WriteLine(json);
```

ბოლო სამი ბრჭყალის ადგილი წყვეტს, რამდენი შეწევა მოშორდება.

:::note[თუ JavaScript იცი]
- მეთოდები და თვისებები დიდი ასოთი იწყება: `Length`, `Trim()`, `ToUpper()`, `includes`-ის ნაცვლად კი `Contains()`.
- `text[2..5]` შეესაბამება `text.slice(2, 5)`-ს, `text[^1]` კი `text.at(-1)`-ს.
- პოზიცია, რომელიც არ არსებობს, გამონაკლისს იწვევს და `undefined`-ს არ იძლევა.
- `Replace` **ყველა** დამთხვევას ცვლის და არა მხოლოდ პირველს.
- `items.join(", ")`-ის ნაცვლად იწერება `string.Join(", ", items)`.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="order-line.cs" runnable
string raw = " Headphones ; 2;89.9 ";

string[] parts = raw.Split(';', StringSplitOptions.TrimEntries);
string product = parts[0];
int quantity = int.Parse(parts[1]);
decimal price = decimal.Parse(parts[2]);

Console.WriteLine($"{"Product",-12}{"Qty",5}{"Total",10}");
Console.WriteLine($"{product,-12}{quantity,5}{quantity * price,10:F2}");
```

## ხშირი შეცდომები {#mistakes}

:::mistake[შედეგის უგულებელყოფა]
მხოლოდ `name.Trim();` არაფერს ცვლის. დაწერე `name = name.Trim();`.
:::

:::mistake[ერთით აცდენა]
ბოლო სიმბოლო `Length - 1` პოზიციაზეა. `text[text.Length]` პროგრამას აჩერებს. გამოიყენე `text[^1]`.
:::

:::mistake['-ისა და "-ის არევა]
`'tea'` შეცდომაა, რადგან `char` ზუსტად ერთ სიმბოლოს ინახავს. ტექსტს `"tea"` სჭირდება.
:::

:::mistake[ამოჭრა შემოწმების გარეშე]
`text[..10]` შეცდომას იწვევს, თუ ტექსტი უფრო მოკლეა. ჯერ `text.Length` შეამოწმე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-clean-username"}

::exercise{slug="cs-predict-ranges"}

::exercise{slug="cs-fix-trim"}

::exercise{slug="cs-fill-strings"}

::exercise{slug="cs-mask-card"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
