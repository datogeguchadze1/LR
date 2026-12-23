---
title: მნიშვნელობები, ცვლადები და ტიპები
summary: შენი პირველი პროგრამა C#-ზე. დაბეჭდავ ტექსტს, შეინახავ მნიშვნელობებს ცვლადებში, გაიცნობ უმთავრეს ტიპებს და გაიგებ, რატომ ამოწმებს C# პროგრამას გაშვებამდე.
objectives:
  - ტექსტისა და მნიშვნელობების დაბეჭდვა Console.WriteLine-ით
  - ცვლადების შექმნა ტიპით ან var-ით
  - int-ს, double-ს, decimal-ს, bool-სა და string-ს შორის არჩევანი
  - ტექსტის რიცხვად გარდაქმნა და შემავალი ტექსტის წაკითხვა
---

## რატომ C# {#why}

C#-ს (გამოითქმის "სი შარპი") იყენებენ ვებსერვერებისთვის, დესკტოპის პროგრამებისთვის, Unity-ზე აწყობილი თამაშებისა და ბევრი კომპანიის შიდა ხელსაწყოებისთვის. მისი კომპილატორი მთელ პროგრამას გაშვებამდე კითხულობს და ბევრ შეცდომას მაშინვე გვატყობინებს. თავიდან ეს მკაცრი გეჩვენება, მაგრამ შემდეგ ბევრ ძებნას გაგარიდებს.

:::beginner
პროგრამა **ბრძანებების** სიაა, რომელიც ზემოდან ქვემოთ სრულდება. ყოველი ბრძანება წერტილმძიმით მთავრდება:

```csharp title="hello.cs" runnable
Console.WriteLine("Hello!");
Console.WriteLine(2 + 3); // 5
```

`Console.WriteLine` ერთ ხაზს ბეჭდავს. ტექსტი ორმაგ ბრჭყალებში იწერება. ყველაფერი `//`-ის შემდეგ კომენტარია ადამიანებისთვის და კომპიუტერი მას არ კითხულობს.

**ცვლადი** მნიშვნელობის სახელია. სახელის წინ **ტიპი** იწერება, ანუ მნიშვნელობის სახეობა:

```csharp title="variables.cs" runnable
string name = "Nino";
int age = 27;

Console.WriteLine(name); // Nino
age = age + 1;
Console.WriteLine(age); // 28
```

ტექსტში მნიშვნელობების ჩასასმელად ბრჭყალების წინ `$` დაწერე, მნიშვნელობები კი ფიგურულ ფრჩხილებში:

```csharp title="interpolation.cs" runnable
string product = "tea";
int price = 3;
int quantity = 4;

Console.WriteLine($"{quantity} x {product}: {price * quantity} GEL"); // 4 x tea: 12 GEL
```

ამ გვერდზე პირველ გაშვებას რამდენიმე წამი სჭირდება, რადგან C#-ის კომპილატორი შენს ბრაუზერში უნდა ჩაიტვირთოს. შემდეგ ყველაფერი სწრაფად მუშაობს.
:::

:::deep

## რა ხდება პროგრამის გაშვებისას {#compile}

კომპილატორი კოდს შუალედურ ენაზე (IL) თარგმნის, რომელიც პროცესორზე დამოკიდებული არ არის. პროგრამის მუშაობისას .NET-ის **runtime** IL-ს მანქანურ კოდად აქცევს. ამ გვერდზე იგივე კომპილატორი და იგივე runtime შენს ბრაუზერში მუშაობს.

ყველა პროგრამას საწყისი წერტილი სჭირდება. ძველ მაგალითებში ის სრულად წერია: `class Program { static void Main() { ... } }`. აქ გამოყენებულ მოკლე ფორმას **top-level statements** ჰქვია: კლასსა და მეთოდს კომპილატორი თავად ამატებს.

## როგორ ინახება რიცხვები {#storage}

`int`-ს 32 ბიტი აქვს და დაახლოებით -2.1 მილიარდიდან 2.1 მილიარდამდე წვდება. თუ შედეგი უფრო დიდია, ის შეცდომის გარეშე მეორე ბოლოდან გრძელდება, თუ შემოწმებას არ მოითხოვ:

```csharp runnable
int big = int.MaxValue;
Console.WriteLine(big); // 2147483647
Console.WriteLine(unchecked(big + 1)); // -2147483648
Console.WriteLine((long)big + 1); // 2147483648

int sum = checked(big + big); // error
```

`double` რიცხვებს ორობით სისტემაში ინახავს, ამიტომ 0.1 მხოლოდ მიახლოებით ინახება. `decimal` ათობითი ნიშნებით ითვლის. ის უფრო ნელია, მაგრამ ფულის თანხებისთვის ზუსტი.

## var არ ნიშნავს "ნებისმიერ ტიპს" {#var}

`var`-ის შემთხვევაში კომპილატორი ტიპს მარჯვნივ მდგომი მნიშვნელობიდან იღებს. ტიპი ისევე ფიქსირებულია, თითქოს თავად დაგეწერა. `var x = 5;`-ის შემდეგ ხაზი `x = "five";` კომპილატორის შეცდომაა.
:::

## უმთავრესი ტიპები {#types}

| ტიპი      | რისთვის                           | მაგალითი            |
| --------- | --------------------------------- | ------------------- |
| `int`     | მთელი რიცხვები                    | `42`                |
| `long`    | ძალიან დიდი მთელი რიცხვები        | `8_000_000_000`     |
| `double`  | ათწილადები, გაზომვები             | `3.75`              |
| `decimal` | ფულის თანხები                     | `19.90m`            |
| `bool`    | ჭეშმარიტი ან მცდარი               | `true`              |
| `string`  | ტექსტი                            | `"tea"`             |
| `char`    | ერთი სიმბოლო                      | `'t'`               |

რიცხვის შემდეგ დაწერილი `m` მას `decimal`-ად აქცევს. ფული `decimal`-ში უნდა შეინახო, რადგან `double` მხოლოდ მიახლოებითია:

```csharp title="money.cs" runnable
Console.WriteLine(0.1 + 0.2 == 0.3); // False
Console.WriteLine(0.1m + 0.2m == 0.3m); // True

decimal price = 19.90m;
Console.WriteLine(price * 3); // 59.70
```

თუ ტიპი მნიშვნელობიდან ისედაც ჩანს, შეგიძლია `var` დაწერო და ტიპის გარკვევა კომპილატორს მიანდო. მნიშვნელობა, რომელიც არასდროს უნდა შეიცვალოს, `const`-ით აღინიშნება:

```csharp title="var.cs" runnable
var city = "Tbilisi";
var temperature = 21.5;
const int DaysPerWeek = 7;

Console.WriteLine(city.GetType()); // System.String
Console.WriteLine(temperature.GetType()); // System.Double
Console.WriteLine(DaysPerWeek * 2); // 14
```

## კომპილატორი ჯერ ამოწმებს {#checks}

ტექსტი `int`-ში არ ეტევა. კომპილატორი ამას პროგრამის გაშვებამდე ამჩნევს, ამიტომ პირველი ხაზიც კი არ სრულდება:

```csharp title="type-error.cs" runnable
Console.WriteLine("Start");
int count = "three"; // error
```

შეტყობინება მარცხნიდან მარჯვნივ წაიკითხე: ფაილი, ხაზი და სვეტი, შეცდომის ნომერი და რა არის არასწორი.

## ანგარიში {#math}

`+ - * /` ისე მუშაობს, როგორც ელოდები, `%` კი ნაშთს იძლევა. ერთი წესი ბევრს აკვირვებს: ორი მთელი რიცხვის გაყოფა მთელ რიცხვს იძლევა, დანარჩენი კი იკვეცება.

```csharp title="division.cs" runnable
Console.WriteLine(7 / 2); // 3
Console.WriteLine(7 % 2); // 1
Console.WriteLine(7 / 2.0); // 3.5

int total = 10;
int people = 4;
Console.WriteLine((double)total / people); // 2.5
```

მნიშვნელობის წინ დაწერილი `(double)` მას გარდაქმნის. ამას **cast** ჰქვია. გამოთვლაში ერთი ათწილადიც საკმარისია.

მოკლე ფორმები წერას ზოგავს: `count += 5` ნიშნავს `count = count + 5`, `count++` კი ერთს უმატებს.

## ტექსტი და რიცხვები {#conversion}

`Console.ReadLine()` კითხულობს ხაზს, რომელსაც მომხმარებელი აკრეფს. ის ყოველთვის ტექსტს იძლევა. `int.Parse` მას რიცხვად აქცევს:

```csharp title="input.cs" runnable
// input: 27
Console.Write("Your age: ");
int age = int.Parse(Console.ReadLine()!);
Console.WriteLine($"Next year you will be {age + 1}.");
```

ამ გვერდზე კლავიატურიდან შეყვანა არ არის. მის ნაცვლად ტექსტს `// input: 27`-ის მსგავსი ხაზი იძლევა და მისი შეცვლა შეგიძლია. `!` ამბობს: "აქ ხაზი ნამდვილად იქნება". ზუსტ მნიშვნელობას null-ისგან დაცვის გაკვეთილი ხსნის.

`int.Parse("abc")` პროგრამას აჩერებს. `TryParse` უფრო ფრთხილია და გეტყვის, გამოვიდა თუ არა:

```csharp title="tryparse.cs" runnable
bool ok = int.TryParse("12", out int number);
Console.WriteLine($"{ok} {number}"); // True 12

bool bad = int.TryParse("abc", out int other);
Console.WriteLine($"{bad} {other}"); // False 0
```

რიცხვი `out`-ის შემდეგ მდგომ ცვლადში ხვდება.

:::note[თუ JavaScript იცი]
- მთელ რიცხვებსა და ათწილადებს სხვადასხვა ტიპი აქვს. `7 / 2` არის `3` და არა `3.5`.
- ცვლადი ტიპს სამუდამოდ ინარჩუნებს. `var` იმავეს არ ნიშნავს, რასაც JavaScript-ში.
- ტექსტს ორმაგი ბრჭყალები სჭირდება. `'a'` ერთი სიმბოლოა, `char`.
- `$"{name}"` შეესაბამება template literal-ს, რომელშიც `${name}` წერია.
- `==` გარდაქმნის გარეშე ადარებს. `"5" == 5` საერთოდ არ კომპილირდება.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="receipt.cs" runnable
const decimal TaxRate = 0.18m;

string item = "Headphones";
decimal price = 89.90m;
int quantity = 2;

decimal net = price * quantity;
decimal tax = net * TaxRate;

Console.WriteLine($"{quantity} x {item}");
Console.WriteLine($"Net:   {net:F2}"); // Net:   179.80
Console.WriteLine($"Tax:   {tax:F2}"); // Tax:   32.36
Console.WriteLine($"Total: {net + tax:F2}"); // Total: 212.16
```

ფიგურულ ფრჩხილებში ჩაწერილი `:F2` ორ ათობით ნიშანს ბეჭდავს.

## ხშირი შეცდომები {#mistakes}

:::mistake[მთელი რიცხვების გაყოფა]
`int average = sum / count;` ათობით ნიშნებს კვეცავს. ერთ-ერთი მნიშვნელობა გარდაქმენი: `(double)sum / count`.
:::

:::mistake[double ფულისთვის]
პატარა ცდომილებები გროვდება. გამოიყენე `decimal` და რიცხვები `m`-ით დაწერე, მაგალითად `4.99m`.
:::

:::mistake[წერტილმძიმის დავიწყება]
`; expected` იმ ადგილზე მიუთითებს, სადაც ბრძანება უნდა დამთავრებულიყო. ხშირად ეს იმ ხაზის ზემოთაა, რომელსაც უყურებ.
:::

:::mistake[$-ის დავიწყება]
`"Hello {name}"` ფრჩხილებს ისე ბეჭდავს, როგორც წერია. მნიშვნელობას მხოლოდ `$"Hello {name}"` სვამს.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-receipt"}

::exercise{slug="cs-predict-division"}

::exercise{slug="cs-fix-average"}

::exercise{slug="cs-choose-types"}

::exercise{slug="cs-split-minutes"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
