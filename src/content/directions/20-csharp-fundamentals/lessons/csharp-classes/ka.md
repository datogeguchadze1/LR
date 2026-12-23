---
title: კლასები და ობიექტები
summary: გააერთიანე მონაცემები და მათი მეთოდები. შექმნი საკუთარ ტიპებს თვისებებით, კონსტრუქტორებითა და მეთოდებით და დაიცავ მათ უაზრო მნიშვნელობებისგან.
objectives:
  - თვისებებიანი კლასის აღწერა და ობიექტების შექმნა
  - ობიექტების მომზადება კონსტრუქტორებითა და required თვისებებით
  - მეთოდების დამატება, რომლებიც ობიექტის მონაცემებთან მუშაობს
  - მონაცემების დაცვა private set-ითა და შემოწმებებით
---

## რატომ კლასები {#why}

სიების გაკვეთილში პროდუქტების სახელები და ფასები ორ ცალკე სიაში იდო. თუ ერთ-ერთს დაახარისხებ, აღარაფერი ემთხვევა. სახელი და ფასი ერთმანეთს ეკუთვნის, ისევე როგორც წესი, რომ ფასი უარყოფითი არ უნდა იყოს. **კლასი** სწორედ ასეთ რამეს აღწერს: რა მონაცემები აქვს და რა შეუძლია.

:::beginner
კლასი ნახაზია, **ობიექტი** კი მის მიხედვით აგებული ნივთი. მონაცემებს **თვისებები** ჰქვია:

```csharp title="product.cs" runnable
var tea = new Product();
tea.Name = "tea";
tea.Price = 3.50m;

var cake = new Product { Name = "cake", Price = 7.25m };

Console.WriteLine($"{tea.Name}: {tea.Price}"); // tea: 3.50
Console.WriteLine($"{cake.Name}: {cake.Price}"); // cake: 7.25

class Product
{
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
}
```

`new` ობიექტს ქმნის. ყოველ ობიექტს თავისი მნიშვნელობები აქვს. `public` ნიშნავს, რომ თვისების გამოყენება გარედან შეიძლება, `{ get; set; }` კი იმას, რომ მისი წაკითხვაც შეიძლება და ჩაწერაც.

ბრძანებებიან ფაილში კლასები ბრძანებების **ქვემოთ** დგას.

კლასს მეთოდებიც შეიძლება ჰქონდეს. ისინი თავისი ობიექტის მონაცემებთან მუშაობს:

```csharp title="method.cs" runnable
var line = new OrderLine { Price = 3.50m, Quantity = 4 };
Console.WriteLine(line.Total()); // 14.00

class OrderLine
{
    public decimal Price { get; set; }
    public int Quantity { get; set; }

    public decimal Total() => Price * Quantity;
}
```
:::

:::deep

## ველები და თვისებები {#fields}

**ველი** ობიექტის შიდა ცვლადია, ჩვეულებრივ `private` და ქვედა ტირეთი დაწერილი: `_items`. თვისება გარედან ველს ჰგავს, მაგრამ ორი მეთოდისგან შედგება, `get` და `set`. `{ get; set; }`-ის შემთხვევაში ველს კომპილატორი თავად ქმნის. თუ მნიშვნელობის შემოწმება გინდა, `set` სრულად დაწერე. `value` ახალი მნიშვნელობაა, `field` კი C# 14-დან დამალული ველი:

```csharp runnable
var room = new Room { Temperature = 21 };
Console.WriteLine(room.Temperature); // 21
room.Temperature = -300;

class Room
{
    public double Temperature
    {
        get;
        set
        {
            if (value < -273.15)
            {
                throw new ArgumentOutOfRangeException(nameof(value)); // error
            }
            field = value;
        }
    }
}
```

## კლასები მიმთითებლებია {#references}

კლასის ტიპის ცვლადი ობიექტზე მითითებას შეიცავს, როგორც სიების შემთხვევაში. `var b = a;`-ს შემდეგ ორივე ცვლადი ერთსა და იმავე ობიექტს ნიშნავს. `==` მითითებებს ადარებს: ერთნაირი შიგთავსის ორი ობიექტი ტოლი არ არის. თუ გინდა, რომ ტოლი იყოს, სწორი არჩევანია `record`. მას ცალკე გაკვეთილი აქვს.

## მეხსიერება {#memory}

ობიექტები **heap**-ში ინახება. .NET-ის garbage collector მათ შლის, როგორც კი მათზე აღარაფერი მიუთითებს. თავად მათ არასდროს ათავისუფლებ. მხოლოდ ის უნდა დახურო, რაც მეხსიერების გარეთაა, მაგალითად ფაილები და კავშირები.
:::

## კონსტრუქტორები {#constructors}

ზემოთ მოყვანილ მაგალითებში უსახელო პროდუქტიც შეიძლება არსებობდეს. **კონსტრუქტორი** `new`-ს დროს სრულდება და იმ მნიშვნელობებს ითხოვს, რომლებიც ობიექტს სჭირდება:

```csharp title="constructor.cs" runnable
var product = new Product("tea", 3.50m);
Console.WriteLine(product.Name); // tea

class Product
{
    public string Name { get; }
    public decimal Price { get; }

    public Product(string name, decimal price)
    {
        if (price < 0)
        {
            throw new ArgumentException("The price must not be negative");
        }
        Name = name;
        Price = price;
    }
}
```

კონსტრუქტორს კლასის სახელი აქვს, შედეგის ტიპი კი არა. `{ get; }`-ს `set`-ის გარეშე მნიშვნელობა მხოლოდ კონსტრუქტორში ენიჭება და შემდეგ აღარასდროს იცვლება. `throw` გამონაკლისით აჩერებს. ამაზე მეტს შემდეგ გაკვეთილში გაიგებ.

თუ შესამოწმებელი არაფერია, უფრო მოკლეა კლასის სახელის შემდეგ დაწერილი **პირველადი კონსტრუქტორი**. მისი პარამეტრები მთელ კლასში ხელმისაწვდომია:

```csharp title="primary.cs" runnable
var point = new Point(3, 4);
Console.WriteLine(point.DistanceFromOrigin()); // 5

class Point(double x, double y)
{
    public double DistanceFromOrigin() => Math.Sqrt(x * x + y * y);
}
```

## სავალდებულო თვისებები {#required}

ალტერნატივაა `required`. ის ყველას, ვინც ობიექტს ქმნის, თვისების შევსებას ავალდებულებს. `init` მნიშვნელობის მინიჭებას მხოლოდ ობიექტის შექმნისას უშვებს:

```csharp title="required.cs" runnable
var user = new User { Name = "Nino", Email = "nino@example.com" };
Console.WriteLine($"{user.Name}, {user.Role}");

var incomplete = new User { Name = "Luka" }; // error

class User
{
    public required string Name { get; init; }
    public required string Email { get; init; }
    public string Role { get; set; } = "reader";
}
```

დავიწყებულ მისამართს კომპილატორი პროგრამის გაშვებამდე პოულობს, ამიტომ არაფერი იბეჭდება.

## მონაცემების დაცვა {#encapsulation}

თუ `Balance`-ში ჩაწერა ყველას შეუძლია, მის სისწორეს ვერავინ უზრუნველყოფს. `private set`-ით მას მხოლოდ თავად კლასი ცვლის, მისი მეთოდები კი წესებს ამოწმებს:

```csharp title="account.cs" runnable
var account = new Account("Nino");
account.Deposit(100);
Console.WriteLine(account.Withdraw(30)); // True
Console.WriteLine(account.Withdraw(500)); // False
Console.WriteLine(account.Balance); // 70

class Account(string owner)
{
    public string Owner { get; } = owner;
    public decimal Balance { get; private set; }

    public void Deposit(decimal amount) => Balance += amount;

    public bool Withdraw(decimal amount)
    {
        if (amount > Balance)
        {
            return false;
        }
        Balance -= amount;
        return true;
    }
}
```

გარედან `account.Balance = 1000;` კომპილატორის შეცდომაა. ამ პრინციპს **ინკაფსულაცია** ჰქვია. რასაც `public` არ აწერია, კლასის შიგნით `private`-ია.

## გამოთვლადი თვისებები და ToString {#computed}

თვისება შეიძლება ყოველ ჯერზე გამოითვლებოდეს. `ToString` წყვეტს, როგორ დაიბეჭდება ობიექტი:

```csharp title="tostring.cs" runnable
var person = new Person { First = "Ana", Last = "Lomidze" };
Console.WriteLine(person.FullName); // Ana Lomidze
Console.WriteLine(person); // Person Ana Lomidze

class Person
{
    public required string First { get; init; }
    public required string Last { get; init; }

    public string FullName => $"{First} {Last}";

    public override string ToString() => $"Person {FullName}";
}
```

`override` ცვლის მეთოდს, რომელიც ყველა კლასს თავიდანვე აქვს. მის გარეშე მხოლოდ კლასის სახელი დაიბეჭდებოდა.

## რაც ყველას საერთოა: static {#static}

`static` წევრი თავად კლასს ეკუთვნის და არა ცალკეულ ობიექტს. მას კლასის სახელით მიმართავენ, მაგალითად `Math.Sqrt`:

```csharp title="static.cs" runnable
var first = new Ticket();
var second = new Ticket();
Console.WriteLine($"{first.Number} {second.Number}"); // 1 2
Console.WriteLine(Ticket.Issued); // 2

class Ticket
{
    public static int Issued { get; private set; }

    public int Number { get; } = ++Issued;
}
```

:::note[თუ JavaScript იცი]
- ყველა თვისება წინასწარ უნდა აღიწეროს. `product.color = "red"` არ მუშაობს, თუ კლასს `Color` არ აქვს.
- `this` თითქმის არ გჭირდება: კლასის შიგნით `Price` საკმარისია. ის არც იკარგება, როგორც ეს JavaScript-ის callback-ებში ხდება.
- `private`-ს კომპილატორი ამოწმებს და ის `#name`-ს შეესაბამება.
- `{ name: "tea" }`-ს მსგავსი თავისუფალი ობიექტები არ არსებობს. მონაცემების პატარა ნაკრებისთვის record-ს ან tuple-ს იყენებენ.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="basket.cs" runnable
var basket = new Basket();
basket.Add("tea", 3.50m, 2);
basket.Add("cake", 7.25m);
basket.Add("tea", 3.50m);

Console.WriteLine($"{basket.Lines.Count} lines, total {basket.Total}"); // 2 lines, total 17.75

class Basket
{
    private readonly List<Line> _lines = [];

    public IReadOnlyList<Line> Lines => _lines;
    public decimal Total => _lines.Sum(line => line.Price * line.Quantity);

    public void Add(string product, decimal price, int quantity = 1)
    {
        foreach (Line line in _lines)
        {
            if (line.Product == product)
            {
                line.Quantity += quantity;
                return;
            }
        }
        _lines.Add(new Line { Product = product, Price = price, Quantity = quantity });
    }
}

class Line
{
    public required string Product { get; init; }
    public required decimal Price { get; init; }
    public int Quantity { get; set; }
}
```

თავად სია private-ია. გარედან მისი მხოლოდ წაკითხვა შეიძლება, ამიტომ ყოველმა ახალმა ხაზმა `Add`-ის გავლით უნდა იაროს.

## ხშირი შეცდომები {#mistakes}

:::mistake[public-ის დავიწყება]
`public`-ის გარეშე კლასის წევრი private-ია და წაიკითხავ: "is inaccessible due to its protection level".
:::

:::mistake[კლასები ბრძანებების ზემოთ]
Top-level ბრძანებებიან ფაილში ჯერ ყველა ბრძანება უნდა იყოს, შემდეგ კი კლასები. წინააღმდეგ შემთხვევაში შეცდომაა CS8803.
:::

:::mistake[ყველაფრის ცვლადობა]
თუ ყველგან `{ get; set; }` წერია, ძნელი დასადგენია, ვინ შეცვალა მნიშვნელობა. დაიწყე `{ get; }`-ით ან `init`-ით და მხოლოდ საჭირო გახსენი.
:::

:::mistake[კოპირება =-ით]
`var copy = product;` იმავე ობიექტს მეორე სახელს აძლევს. `copy`-ს ცვლილება `product`-საც ცვლის.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-bank-account"}

::exercise{slug="cs-predict-objects"}

::exercise{slug="cs-fix-temperature"}

::exercise{slug="cs-choose-access"}

::exercise{slug="cs-playlist"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
