---
title: Record-ები, struct-ები და enum-ები
summary: ყველაფერს სრული კლასი არ სჭირდება. მონაცემებს ერთ ხაზში record-ით აღწერ, ობიექტებს შიგთავსით შეადარებ, შეცვლილ ასლებს შექმნი და struct-სა და enum-ს იქ გამოიყენებ, სადაც შესაფერისია.
objectives:
  - მონაცემების აღწერა record-ით და შიგთავსით შედარება
  - შეცვლილი ასლების შექმნა with-ით
  - მნიშვნელობისა და მიმთითებლის ტიპების განსხვავების ახსნა
  - enum-ის გამოყენება ტექსტებისა და რიცხვების ნაცვლად
---

## რატომ კიდევ ერთი სახის კლასი {#why}

ფასი, მისამართი, წერტილი რუკაზე: ასეთი რამეები მხოლოდ მონაცემებისგან შედგება. ერთნაირი ქუჩისა და ქალაქის მქონე ორი მისამართი ერთი და იგივე მისამართია, სადაც არ უნდა ინახებოდეს მეხსიერებაში. ჩვეულებრივი კლასის შემთხვევაში შედარების, დაბეჭდვისა და კონსტრუქტორის დაწერა თავად მოგიწევდა. **Record** ამ ყველაფერს ერთ ხაზში აკეთებს.

:::beginner
მნიშვნელობები სახელის შემდეგ მრგვალ ფრჩხილებში იწერება. კომპილატორი თითოეულისთვის თვისებას ქმნის:

```csharp title="record.cs" runnable
var a = new Address("Rustaveli 5", "Tbilisi");
var b = new Address("Rustaveli 5", "Tbilisi");

Console.WriteLine(a.City); // Tbilisi
Console.WriteLine(a == b); // True
Console.WriteLine(a); // Address { Street = Rustaveli 5, City = Tbilisi }

record Address(string Street, string City);
```

კლასებისგან განსხვავებით, `==` **შიგთავსს** ადარებს, დაბეჭდვა კი ყველა მნიშვნელობას აჩვენებს.

Record-ის თვისებები შექმნის შემდეგ აღარ იცვლება. თუ სხვა მნიშვნელობა გჭირდება, `with`-ით ასლი შექმენი:

```csharp title="with.cs" runnable
var tea = new Product("tea", 3.50m);
var expensive = tea with { Price = 4.20m };

Console.WriteLine(expensive); // Product { Name = tea, Price = 4.20 }
Console.WriteLine(tea.Price); // 3.50

record Product(string Name, decimal Price);
```

ყველა დაუსახელებელი მნიშვნელობა ასლში გადადის.
:::

:::deep

## მნიშვნელობისა და მიმთითებლის ტიპები {#value-reference}

C#-ში ტიპები ორ ჯგუფად იყოფა:

- **მიმთითებლის ტიპები**: `class`, `record`, `string`, მასივები და სიები. ცვლადი ობიექტზე მითითებას შეიცავს. მინიჭება მხოლოდ მითითებას აკოპირებს.
- **მნიშვნელობის ტიპები**: `int`, `double`, `bool`, `struct`, `record struct`, `enum` და tuple-ები. ცვლადი თავად მნიშვნელობას შეიცავს. მინიჭება მთელ მნიშვნელობას აკოპირებს.

```csharp runnable
var c1 = new PointClass { X = 1 };
var c2 = c1;
c2.X = 9;
Console.WriteLine(c1.X); // 9

var s1 = new PointStruct { X = 1 };
var s2 = s1;
s2.X = 9;
Console.WriteLine(s1.X); // 1

class PointClass
{
    public int X { get; set; }
}

struct PointStruct
{
    public int X { get; set; }
}
```

მნიშვნელობის ტიპებს heap-ში ცალკე ობიექტი არ სჭირდება, ამიტომ მათი დიდი მასივი კომპაქტური და სწრაფია. სამაგიეროდ, ყოველი მინიჭება და გამოძახება მათ აკოპირებს. ამიტომ struct პატარა უნდა იყოს, დაახლოებით 16 ბაიტამდე, და არ უნდა იცვლებოდეს.

თუ მნიშვნელობის ტიპი `object` ტიპის ცვლადში ინახება, ის ობიექტში იფუთება. ამას **boxing** ჰქვია და დროსა და მეხსიერებას მოითხოვს. Generic კოლექციები, მაგალითად `List<int>`, ამას თავიდან იცილებს.

## სიები record-ებში {#collections}

Record-ის შედარება თავისი ნაწილების შედარებას იყენებს. სიის შემთხვევაში ეს მითითებების შედარებაა:

```csharp runnable
var first = new Team("A", ["Nino"]);
var second = new Team("A", ["Nino"]);
Console.WriteLine(first == second); // False

record Team(string Name, List<string> Members);
```

`with`-იც სიაზე მხოლოდ მითითებას აკოპირებს. მაშინ ორივე გუნდი წევრების ერთსა და იმავე სიას გაიზიარებდა.
:::

## Record-ები წესებითა და მეთოდებით {#members}

Record-ს შეიძლება კლასივით ჰქონდეს ტანი, გამოთვლადი თვისებებით, მეთოდებითა და შემოწმებებით:

```csharp title="record-body.cs" runnable
var range = new DateRange(new DateOnly(2026, 5, 1), new DateOnly(2026, 5, 8));
Console.WriteLine(range.Days); // 7

var wrong = new DateRange(new DateOnly(2026, 5, 8), new DateOnly(2026, 5, 1));

record DateRange(DateOnly Start, DateOnly End)
{
    public DateOnly End { get; } =
        End >= Start ? End : throw new ArgumentException("The end lies before the start"); // error

    public int Days => End.DayNumber - Start.DayNumber;
}
```

ტანში ცხადად დაწერილი თვისება ავტომატურს ცვლის. `init`-ის გარეშე შემოწმებას ვერც `with` აუვლის გვერდს.

Record-ის დაშლა tuple-ივით შეიძლება:

```csharp title="deconstruct.cs" runnable
var (name, price) = new Product("tea", 3.50m);
Console.WriteLine($"{name} costs {price}"); // tea costs 3.50

record Product(string Name, decimal Price);
```

## Struct-ები {#structs}

`struct` კლასს ჰგავს, მაგრამ `int`-ივით მნიშვნელობის ტიპია. ის პატარა მნიშვნელობებს შეეფერება, რომლებიც დიდი რაოდენობით გჭირდება, მაგალითად კოორდინატებს ან ფერებს. ყველაზე მოსახერხებელი ფორმაა `readonly record struct`, რომელიც არ იცვლება და შიგთავსით დარდება:

```csharp title="struct.cs" runnable
var start = new Point(0, 0);
var target = new Point(3, 4);

Console.WriteLine(start.DistanceTo(target)); // 5
Console.WriteLine(target == new Point(3, 4)); // True
Console.WriteLine(default(Point)); // Point { X = 0, Y = 0 }

readonly record struct Point(double X, double Y)
{
    public double DistanceTo(Point other) =>
        Math.Sqrt(Math.Pow(X - other.X, 2) + Math.Pow(Y - other.Y, 2));
}
```

Struct არასდროს არის `null`. მინიჭების გარეშე მისი ყველა ველი 0, `false` ან `null`-ია. ეს არის `default`-ის მნიშვნელობა.

## ფიქსირებული არჩევანი: enum {#enums}

თუ მხოლოდ რამდენიმე მნიშვნელობაა შესაძლებელი, `enum` მათ სახელებს აძლევს. მაშინ ბეჭდვის შეცდომას კომპილატორი პოულობს, რაც `"shiped"`-ის მსგავს ტექსტში არ მოხდებოდა:

```csharp title="enum.cs" runnable
var status = OrderStatus.Paid;
Console.WriteLine(status); // Paid
Console.WriteLine((int)status); // 1
Console.WriteLine(status < OrderStatus.Shipped); // True

string text = status switch
{
    OrderStatus.New => "waiting for payment",
    OrderStatus.Paid => "being packed",
    OrderStatus.Shipped => "on its way",
    _ => throw new ArgumentOutOfRangeException(nameof(status)),
};
Console.WriteLine(text); // being packed

bool known = Enum.TryParse("shipped", ignoreCase: true, out OrderStatus parsed);
Console.WriteLine($"{known} {parsed}"); // True Shipped

enum OrderStatus
{
    New,
    Paid,
    Shipped,
}
```

სახელების უკან რიცხვებია, 0-დან დაწყებული. თუ მათ მონაცემთა ბაზაში ინახავ, რიცხვები ცხადად დაწერე (`Paid = 1`), რომ შუაში ჩამატებულმა ახალმა ჩანაწერმა არაფერი გადააადგილოს.

## რომელი ავირჩიოთ? {#choosing}

| სახეობა                  | რისთვის                                                             |
| ------------------------ | ------------------------------------------------------------------- |
| `class`                  | რასაც იდენტობა და ცვალებადი მდგომარეობა აქვს, მაგალითად ანგარიში    |
| `record`                 | მონაცემები, რომლებსაც გადასცემენ, მაგალითად მისამართი ან შეტყობინება |
| `readonly record struct` | პატარა მნიშვნელობები დიდი რაოდენობით, მაგალითად წერტილი             |
| `enum`                   | არჩევანი რამდენიმე ფიქსირებული სახელიდან                            |

:::note[თუ JavaScript იცი]
- `product with { Price = 4 }` შეესაბამება `{ ...product, price: 4 }`-ს.
- JavaScript-ში ერთნაირი შიგთავსის ორი ობიექტი `===`-ით არასდროს არის ტოლი. Record-ები ტოლია.
- `with` spread სინტაქსივით ზედაპირული ასლია: შიგნით არსებული სიები საერთოა.
- TypeScript-ში `enum`-ის ნაცვლად `"new" | "paid" | "shipped"`-ს დაწერდი.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="cart.cs" runnable
var cart = new Cart([]);
cart = cart.Add(new Item("tea", 3.50m, 2));
cart = cart.Add(new Item("cake", 7.25m, 1));
Cart discounted = cart with { Discount = 0.10m };

Console.WriteLine($"{cart.Total:F2}"); // 14.25
Console.WriteLine($"{discounted.Total:F2}"); // 12.83

var perProduct = new Dictionary<Money, string> { [new Money(5, "EUR")] = "coupon" };
Console.WriteLine(perProduct[new Money(5, "EUR")]); // coupon

record Item(string Name, decimal Price, int Quantity)
{
    public decimal Total => Price * Quantity;
}

record Cart(IReadOnlyList<Item> Items, decimal Discount = 0)
{
    public decimal Total => Items.Sum(item => item.Total) * (1 - Discount);

    public Cart Add(Item item) => this with { Items = [.. Items, item] };
}

readonly record struct Money(decimal Amount, string Currency);
```

`Add` არაფერს ცვლის, ახალ კალათას იძლევა. ამიტომ ყოველი წინა მდგომარეობა ძალაში რჩება, რაც "გაუქმებასა" და ტესტებს ამარტივებს. რადგან record-ები შიგთავსით დარდება, ისინი ლექსიკონის გასაღებადაც გამოდგება.

## ხშირი შეცდომები {#mistakes}

:::mistake[with-ის შედეგის უგულებელყოფა]
`product with { Price = 4 }` `product`-ს არ ცვლის. ასლი ცვლადში შეინახე.
:::

:::mistake[სიაში struct-ის შეცვლა]
`points[0].X = 5;` არ კომპილირდება, რადგან `points[0]` ასლს იძლევა. მთელი მნიშვნელობა შეცვალე: `points[0] = points[0] with { X = 5 };`.
:::

:::mistake[Record იმისთვის, რასაც იდენტობა აქვს]
თბილისში მცხოვრები ორი მომხმარებელი სახელად Nino ერთი და იგივე ადამიანი არ არის. თუ იდენტობა მნიშვნელოვანია, გამოიყენე კლასი ან record-ს `Id` დაუმატე.
:::

:::mistake[დიდი struct-ები]
ოცველიანი struct ყოველ გამოძახებაზე მთლიანად კოპირდება. გამოიყენე კლასი ან record.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-money-record"}

::exercise{slug="cs-predict-copies"}

::exercise{slug="cs-fix-enum"}

::exercise{slug="cs-choose-kind"}

::exercise{slug="cs-undo-history"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
