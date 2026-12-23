---
title: ტესტირება xUnit-ით
summary: კომპიუტერს შეამოწმებინე, მუშაობს თუ არა შენი კოდი კვლავ. გამართული აგებულების ტესტებს დაწერ, საინტერესო შემთხვევებს იპოვი და საათსა და ქსელს შემცვლელებით ჩაანაცვლებ.
objectives:
  - ტესტის აგება სქემით arrange, act, assert
  - xUnit ტესტების დაწერა Fact-ითა და Theory-ით
  - სასაზღვრო შემთხვევების შერჩევა და გამონაკლისების ტესტირება
  - დამოკიდებულებების, მაგალითად საათის, ჩანაცვლება fake-ით
---

## რატომ ტესტები {#why}

ფასდაკლების გამოთვლას ცვლი და ახლა ინვოისია არასწორი. ამას სამი კვირის შემდეგ ამჩნევ, უფრო სწორად, მომხმარებელი ამჩნევს. **ტესტი** პატარა პროგრამაა, რომელიც შენს კოდს იძახებს და შედეგს მოსალოდნელს ადარებს. ასი ასეთი ტესტი ერთ წამში სრულდება, ყოველი ცვლილების შემდეგ, და არასდროს იღლება.

:::beginner
ტესტს განსაკუთრებული ხელსაწყო არ სჭირდება. არსებითად, ესეც ტესტია:

```csharp title="by-hand.cs" runnable
int Add(int a, int b) => a + b;

int result = Add(2, 3);
Console.WriteLine(result == 5 ? "passed" : $"failed: {result}"); // passed
```

ამ გვერდის მაგალითებში ამ საქმეს პატარა კლასი `Check` აკეთებს. ის ადარებს და გამონაკლისს იწვევს, თუ რამე არასწორია:

```csharp title="check.cs" runnable
Run("adds numbers", () => Check.Equal(5, Add(2, 3)));
Run("adds negative numbers", () => Check.Equal(-1, Add(2, -3)));

int Add(int a, int b) => a + b;

void Run(string name, Action test)
{
    try
    {
        test();
        Console.WriteLine($"passed: {name}");
    }
    catch (Exception exception)
    {
        Console.WriteLine($"FAILED: {name} - {exception.Message}");
    }
}

static class Check
{
    public static void Equal<T>(T expected, T actual)
    {
        if (!EqualityComparer<T>.Default.Equals(expected, actual))
        {
            throw new Exception($"expected {expected}, got {actual}");
        }
    }
}
```

ნამდვილ პროექტებში ამ საქმეს მზა ხელსაწყო იბარებს. ყველაზე ცნობილს **xUnit** ჰქვია.
:::

:::deep

## რომელი ტესტი რისთვის {#levels}

- **Unit ტესტები** ერთ კლასს ან მეთოდს ამოწმებს, მონაცემთა ბაზისა და ქსელის გარეშე. ისინი მილიწამებში სრულდება და ბევრი გაქვს.
- **ინტეგრაციული ტესტები** ამოწმებს, მუშაობს თუ არა რამდენიმე ნაწილი ერთად, მაგალითად კლასი ნამდვილ მონაცემთა ბაზასთან.
- **End-to-end ტესტები** მზა პროგრამას მომხმარებელივით მართავს. ისინი ნელია, ამიტომ მხოლოდ რამდენიმეს წერ უმნიშვნელოვანესი გზებისთვის.

## ჯერ ტესტი {#tdd}

**Test-driven development**-ში ტესტს კოდამდე წერ. ჯერ ის ვარდება, შემდეგ ზუსტად იმდენ კოდს წერ, რომ გაიაროს, და ბოლოს ალაგებ. ეს განსაკუთრებით სასარგებლოა შეცდომების გასწორებისას: ტესტი, რომელიც შეცდომას აჩვენებს, მოგვიანებით ამტკიცებს, რომ ის გაქრა, და დაბრუნების საშუალებას არ აძლევს.

## წესები მაგალითების ნაცვლად {#properties}

ცალკეული მაგალითების ნაცვლად შეგიძლია ისეთი წესებიც შეამოწმო, რომლებიც ყოველთვის უნდა სრულდებოდეს, ბევრი შემთხვევითი მნიშვნელობით:

```csharp runnable
var random = new Random(1);
for (int i = 0; i < 1000; i++)
{
    int amount = random.Next(0, 10_000);
    int people = random.Next(1, 20);
    int[] parts = Split(amount, people);

    if (parts.Sum() != amount || parts.Max() - parts.Min() > 1)
    {
        throw new Exception($"wrong for {amount} and {people}");
    }
}
Console.WriteLine("1000 cases checked"); // 1000 cases checked

int[] Split(int amount, int people) =>
    [.. Enumerable.Range(0, people).Select(i => amount / people + (i < amount % people ? 1 : 0))];
```

ფიქსირებული რიცხვი `new Random(1)`-ში უზრუნველყოფს, რომ ყოველ ჯერზე ერთი და იგივე მნიშვნელობები მოვიდეს და ჩავარდნის გამეორება შეიძლებოდეს.
:::

## პროექტი xUnit-ით {#xunit}

ტესტები საკუთარ პროექტში ცხოვრობს, პროგრამის გვერდით:

```bash
dotnet new classlib -n Shop
dotnet new xunit -n Shop.Tests
dotnet add Shop.Tests reference Shop
dotnet test
```

ტესტი არის მეთოდი ატრიბუტით `[Fact]`:

```csharp
public class CartTests
{
    [Fact]
    public void Total_adds_up_all_items()
    {
        var cart = new Cart();
        cart.Add("tea", 3.50m);
        cart.Add("cake", 7.25m);

        decimal total = cart.Total;

        Assert.Equal(10.75m, total);
    }
}
```

`dotnet test` ყველა ასეთ მეთოდს პოულობს და ასრულებს. ყოველი ტესტისთვის xUnit კლასის ახალ ობიექტს ქმნის, ამიტომ ტესტები ერთმანეთზე გავლენას არ ახდენს.

უმთავრესი შემოწმებები:

| შემოწმება                                    | გადის, თუ                                  |
| -------------------------------------------- | ------------------------------------------ |
| `Assert.Equal(expected, actual)`             | ორივე ტოლია, სიებისთვისაც                  |
| `Assert.True(condition)`                     | პირობა ჭეშმარიტია                          |
| `Assert.Null(value)`                         | მნიშვნელობა `null`-ია                      |
| `Assert.Contains("tea", list)`               | სია ელემენტს შეიცავს                       |
| `Assert.Throws<ArgumentException>(() => …)`  | ზუსტად ეს გამონაკლისი ხდება                |

## Arrange, act, assert {#aaa}

კარგ ტესტს სამი ნაწილი აქვს: **arrange** მოამზადებს სიტუაციას, **act** ერთხელ იმოქმედებს, **assert** კი შედეგს შეამოწმებს. სახელი ამბობს, რა მოწმდება:

```csharp title="aaa.cs" runnable
Withdraw_reduces_the_balance();
Console.WriteLine("passed"); // passed

void Withdraw_reduces_the_balance()
{
    // Arrange
    var account = new Account(100m);

    // Act
    account.Withdraw(30m);

    // Assert
    if (account.Balance != 70m)
    {
        throw new Exception($"expected 70, got {account.Balance}");
    }
}

class Account(decimal balance)
{
    public decimal Balance { get; private set; } = balance;

    public void Withdraw(decimal amount) => Balance -= amount;
}
```

თუ ტესტი ჩავარდა, მარტო მისი სახელიც გეუბნება, რა გაფუჭდა.

## ბევრი შემთხვევა, ერთი ტესტი {#theory}

`[Theory]`-ით ერთი და იგივე ტესტი სხვადასხვა მნიშვნელობით სრულდება:

```csharp
[Theory]
[InlineData(0, false)]
[InlineData(17, false)]
[InlineData(18, true)]
[InlineData(120, true)]
public void Adults_are_18_or_older(int age, bool expected)
{
    Assert.Equal(expected, Rules.IsAdult(age));
}
```

რომელი მნიშვნელობები ღირს? შეცდომებს **საზღვრებზე** უყვარს ცხოვრება: 17 და 18, ცარიელი სია, ერთელემენტიანი სია, 0, უარყოფითი რიცხვი, ცარიელი ტექსტი. ტესტი 30-ით ვერაფერს იპოვის ისეთს, რასაც 18-ით ვერ იპოვიდა.

აი იგივე იდეა tuple-ების ცხრილით:

```csharp title="cases.cs" runnable
(int Age, bool Expected)[] cases = [(0, false), (17, false), (18, true), (120, true)];

foreach ((int age, bool expected) in cases)
{
    Console.WriteLine($"{age}: {(IsAdult(age) == expected ? "passed" : "FAILED")}");
}

bool IsAdult(int age) => age > 18;
```

გაუშვი: საზღვარზე მდგომი ტესტი შეცდომას პოულობს. იქ `>= 18` უნდა ეწეროს.

## საათის ჩანაცვლება {#fakes}

როგორ შევამოწმოთ მისალმება, რომელიც დღის მონაკვეთზეა დამოკიდებული? თუ მეთოდი დროს თავად კითხულობს, ტესტი საღამოს სხვა შედეგს იძლევა, ვიდრე დილით. ამიტომ საათი გარედან გადაეცი, ინტერფეისად. ტესტში **fake**-ს იყენებ:

```csharp title="fake.cs" runnable
var morning = new Greeter(new FakeClock(new DateTime(2026, 5, 1, 8, 0, 0)));
var evening = new Greeter(new FakeClock(new DateTime(2026, 5, 1, 20, 0, 0)));

Console.WriteLine(morning.Greet("Nino")); // Good morning, Nino
Console.WriteLine(evening.Greet("Nino")); // Good evening, Nino

interface IClock
{
    DateTime Now { get; }
}

class SystemClock : IClock
{
    public DateTime Now => DateTime.Now;
}

class FakeClock(DateTime now) : IClock
{
    public DateTime Now => now;
}

class Greeter(IClock clock)
{
    public string Greet(string name) => $"Good {(clock.Now.Hour < 12 ? "morning" : "evening")}, {name}";
}
```

იგივე ეხება წერილებს, გადახდებსა და შემთხვევით რიცხვებს. დროისთვის .NET-ს უკვე აქვს მზა აბსტრაქცია: `TimeProvider`.

:::note[თუ JavaScript იცი]
- `[Fact]` შეესაბამება `test(...)`-ს Vitest-ში ან Jest-ში, `[Theory]` `test.each`-ს, `Assert.Equal(a, b)` კი `expect(b).toEqual(a)`-ს. თანმიმდევრობას მიაქციე ყურადღება: მოსალოდნელი მნიშვნელობა პირველია.
- `beforeEach` უბრალოდ სატესტო კლასის კონსტრუქტორია.
- მთელი მოდულების ჩანაცვლება, როგორც `vi.mock`-ით, არ შეიძლება. ამიტომ C#-ის კლასები დამოკიდებულებებს კონსტრუქტორით იღებს.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="order-service.cs" runnable
var mail = new FakeMail();
var service = new OrderService(mail);

service.Place("nino@example.com", 50m);
Console.WriteLine(mail.Sent.Count); // 1
Console.WriteLine(mail.Sent[0]); // nino@example.com: Your order for 50

try
{
    service.Place("luka@example.com", 0m);
}
catch (ArgumentOutOfRangeException)
{
    Console.WriteLine($"rejected, mails: {mail.Sent.Count}"); // rejected, mails: 1
}

interface IMail
{
    void Send(string to, string text);
}

class FakeMail : IMail
{
    public List<string> Sent { get; } = [];

    public void Send(string to, string text) => Sent.Add($"{to}: {text}");
}

class OrderService(IMail mail)
{
    public void Place(string customer, decimal total)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(total);
        mail.Send(customer, $"Your order for {total}");
    }
}
```

Fake იწერს, რა სთხოვეს. ასე ტესტს შეუძლია შეამოწმოს, რომ ზუსტად ერთი წერილი გაიგზავნა, არასწორი შეკვეთისთვის კი არცერთი, ისე, რომ სინამდვილეში არცერთი წერილი არ გაგზავნილა.

## ხშირი შეცდომები {#mistakes}

:::mistake[მხოლოდ კარგი შემთხვევის ტესტირება]
მარტო სწორი მონაცემების ტესტები ცოტას ამბობს. შეამოწმე ისიც, რა ხდება ცარიელი სიის, უარყოფითი რიცხვისა და არარსებული ფაილის დროს.
:::

:::mistake[გამოთვლის გამეორება ტესტში]
`Assert.Equal(price * 0.8m, Discount(price))` იმავე შეცდომას შეიცავს, რასაც კოდი. მოსალოდნელი რიცხვი პირდაპირ დაწერე: `Assert.Equal(80m, Discount(100m))`.
:::

:::mistake[ერთმანეთზე დამოკიდებული ტესტები]
თუ ერთ ტესტს მეორის მონაცემები სჭირდება, სხვა თანმიმდევრობით ორივე ჩავარდება. ყოველი ტესტი საკუთარ სიტუაციას თავად ამზადებს.
:::

:::mistake[შემოწმება, როგორ, და არა რა]
ტესტი, რომელიც ყოველ შიდა ნაბიჯს განსაზღვრავს, ყოველი დალაგებისას ტყდება. შეამოწმე შედეგი, რომელიც გამომძახებლისთვის მნიშვნელოვანია.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-write-tests"}

::exercise{slug="cs-predict-test-run"}

::exercise{slug="cs-make-testable"}

::exercise{slug="cs-choose-test-cases"}

::exercise{slug="cs-fake-gateway"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
