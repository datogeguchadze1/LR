---
title: შაბლონებთან შედარება
summary: აღწერე, როგორ გამოიყურება მნიშვნელობა, შემოწმება კი C#-ს მიანდე. ტიპებს, თვისებებს, დიაპაზონებსა და სიებს ერთ გამოსახულებაში შეამოწმებ და if-ების გრძელ ჯაჭვებს წასაკითხი ცხრილით შეცვლი.
objectives:
  - ტიპის შემოწმება და გარდაქმნა is-ით
  - პირობების გაერთიანება and-ით, or-ითა და not-ით
  - ობიექტებში, tuple-ებსა და სიებში ჩახედვა შაბლონებით
  - switch გამოსახულებების დაწერა, რომლებიც ყველა შემთხვევას ფარავს
---

## რატომ შაბლონები {#why}

"თუ ეს 1000-ზე მეტი თანხის ბარათით გადახდაა და ქვეყანა საქართველო არ არის, შეამოწმე." კოდში ეს ხშირად `if`-ების, გარდაქმნებისა და `null`-ის შემოწმებების ჯაჭვად იქცევა, რომელშიც თავად წესი ძლივს ჩანს. **შაბლონი** აღწერს იმ მნიშვნელობის ფორმას, რომელსაც ეძებ. C# მას ამოწმებს და საჭირო ნაწილებს გაძლევს.

:::beginner
`is null` უკვე იცი. `is`-ის შემდეგ ტიპიც შეიძლება იდგეს. თუ ის ემთხვევა, ამ ტიპის ცვლადს მიიღებ:

```csharp title="is-type.cs" runnable
object value = "coffee";

if (value is string text)
{
    Console.WriteLine(text.Length); // 6
}

Console.WriteLine(value is int); // False
```

შაბლონებს შედარებაც შეუძლია. მათ `and`, `or` და `not` აკავშირებს, მნიშვნელობის დასახელება კი მხოლოდ ერთხელ არის საჭირო:

```csharp title="relational.cs" runnable
int age = 15;
char letter = 'e';

Console.WriteLine(age is >= 13 and <= 19); // True
Console.WriteLine(letter is 'a' or 'e' or 'i' or 'o' or 'u'); // True
Console.WriteLine(age is not 18); // True
```

`switch` გამოსახულებაში შაბლონები ცხრილს ქმნის. პირველი შესაფერისი იმარჯვებს, `_` კი ყველა დანარჩენს ნიშნავს:

```csharp title="switch.cs" runnable
Console.WriteLine(Describe(-3)); // frost
Console.WriteLine(Describe(24)); // warm

string Describe(int degrees) => degrees switch
{
    < 0 => "frost",
    < 15 => "cool",
    < 28 => "warm",
    _ => "hot",
};
```
:::

:::deep

## გამოტოვებული შემთხვევები {#exhaustive}

თუ მნიშვნელობა არცერთ შაბლონს არ ემთხვევა, `switch` გამოსახულება გამონაკლისს იწვევს. თუ კომპილატორი ხარვეზს იპოვის, წინასწარ გაფრთხილებს:

```csharp runnable
Console.WriteLine(Size(500));

string Size(int amount) => amount switch // warning: not every value is covered // error
{
    < 10 => "small",
    < 100 => "medium",
};
```

ეს გაფრთხილება სერიოზულად მიიღე და გამოტოვებული შემთხვევა დაამატე. `enum`-ისთვისაც გჭირდება `_`, რადგან enum ცვლადი უსახელო რიცხვებსაც შეიძლება შეიცავდეს.

## var და უგულებელყოფა {#var-pattern}

`var x` ყოველთვის ემთხვევა და მნიშვნელობას სახელს აძლევს. ეს სასარგებლოა `when`-თან ერთად, რომელიც ნებისმიერი სახის დამატებითი პირობაა:

```csharp runnable
Console.WriteLine(Check("level")); // reads the same backwards
Console.WriteLine(Check("tea")); // normal

string Check(string word) => word switch
{
    "" => "empty",
    var w when w.SequenceEqual(w.Reverse()) => "reads the same backwards",
    _ => "normal",
};
```

## Record-ების დაშლა {#positional}

Record-ებისა და tuple-ების დაშლა პოზიციით შეიძლება. ყოველი პოზიცია თავად შაბლონია:

```csharp runnable
Console.WriteLine(Place(new Point(0, 0))); // origin
Console.WriteLine(Place(new Point(0, 4))); // on the y axis at 4
Console.WriteLine(Place(new Point(2, 3))); // somewhere

string Place(Point point) => point switch
{
    (0, 0) => "origin",
    (0, var y) => $"on the y axis at {y}",
    (var x, 0) => $"on the x axis at {x}",
    _ => "somewhere",
};

record Point(int X, int Y);
```
:::

## ობიექტებში ჩახედვა {#property-patterns}

ფიგურულ ფრჩხილებში ამბობ, როგორი უნდა იყოს თვისებები. რასაც არ ახსენებ, მნიშვნელობა არ აქვს:

```csharp title="properties.cs" runnable
var order = new Order(120m, new Customer("Nino", true));

if (order is { Total: > 100, Customer.IsMember: true })
{
    Console.WriteLine("free shipping"); // free shipping
}

if (order is { Customer: { Name: var name } })
{
    Console.WriteLine(name); // Nino
}

record Customer(string Name, bool IsMember);

record Order(decimal Total, Customer? Customer);
```

შაბლონი `null`-ს თავად ამოწმებს: თუ `Customer` არ არის, უბრალოდ არ ემთხვევა. გამონაკლისი არ ხდება. უმოკლესი ფორმა `is { }` ნიშნავს "არ არის `null`".

## სხვადასხვა ტიპი {#type-patterns}

თუ სია სხვადასხვა ტიპს შეიცავს, `switch` გამოსახულება წყვეტს, რა უქნას თითოეულს:

```csharp title="types.cs" runnable
Payment[] payments =
[
    new CardPayment(1500m, "FR"),
    new CardPayment(20m, "GE"),
    new CashPayment(80m),
    new TransferPayment(300m, null),
];

foreach (Payment payment in payments)
{
    Console.WriteLine(Review(payment));
}

string Review(Payment payment) => payment switch
{
    CardPayment { Country: not "GE", Amount: > 1000 } => "check by hand",
    CardPayment card => $"card from {card.Country}",
    CashPayment => "no check",
    TransferPayment { Iban: null } => "IBAN is missing",
    TransferPayment => "wait for the bank",
    _ => throw new ArgumentException($"Unknown payment: {payment}"),
};

abstract record Payment(decimal Amount);

record CardPayment(decimal Amount, string Country) : Payment(Amount);

record CashPayment(decimal Amount) : Payment(Amount);

record TransferPayment(decimal Amount, string? Iban) : Payment(Amount);
```

**თანმიმდევრობა** მნიშვნელოვანია: კერძო შემთხვევა ზოგადის ზემოთ უნდა იდგეს. პირიქით რომ იყოს, კომპილატორი შეგატყობინებდა, რომ მეორე ხაზამდე მისვლა შეუძლებელია.

როდის ვიყენებთ ამას და როდის მეთოდს, რომელსაც ყოველი კლასი ცვლის? თუ ყველა ტიპს ერთი და იგივე უნარი აქვს, `override` სჯობს, რადგან ახალ ტიპს საკუთარი პასუხი მოაქვს. თუ წესი სხვას ეკუთვნის, მაგალითად ბუღალტერიას, კლასების გარეთ მდგომი `switch` მას ერთ ადგილას ინახავს.

## რამდენიმე მნიშვნელობა ერთად {#tuples}

Tuple-ით შეგიძლია რამდენიმე მნიშვნელობის მიხედვით გადაწყვიტო. შედეგი წესების ცხრილივით იკითხება:

```csharp title="tuple.cs" runnable
Console.WriteLine(Next("draft", "submit")); // review
Console.WriteLine(Next("review", "reject")); // draft
Console.WriteLine(Next("published", "submit")); // published

string Next(string state, string action) => (state, action) switch
{
    ("draft", "submit") => "review",
    ("review", "approve") => "published",
    ("review", "reject") => "draft",
    _ => state,
};
```

## სიები {#list-patterns}

კვადრატულ ფრჩხილებში ელემენტებს აღწერ. `..` ნიშნავს ნებისმიერი რაოდენობის დანარჩენ ელემენტს:

```csharp title="lists.cs" runnable
Console.WriteLine(Run("add 2 3")); // 5
Console.WriteLine(Run("say hello dear world")); // hello dear world
Console.WriteLine(Run("add 2")); // unknown command

string Run(string line) => line.Split(' ') switch
{
    ["add", var a, var b] => $"{int.Parse(a) + int.Parse(b)}",
    ["say", .. var words] => string.Join(' ', words),
    _ => "unknown command",
};
```

`[]` ემთხვევა ცარიელ სიას, `[var only]` ზუსტად ერთელემენტიანს, `[var first, .., var last]` კი ისეთს, რომელშიც ორი ელემენტი მაინც არის.

:::note[თუ JavaScript იცი]
- `is string text` ცვლის `typeof value === "string"`-ს, `is Card card` კი `instanceof`-ს. ორივე შემთხვევაში სწორი ტიპის ცვლადს იღებ.
- თვისებების შაბლონები destructuring-ს ჰგავს, მაგრამ თან ამოწმებს: `is { Total: > 100 }`.
- `switch` გამოსახულება მნიშვნელობას იძლევა და არც `break` სჭირდება, არც `return`. JavaScript-ში მსგავსი ჯერ არაფერია.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="responses.cs" runnable
Response[] responses =
[
    new(200, "[1, 2]", null),
    new(204, null, null),
    new(404, null, null),
    new(429, null, 30),
    new(503, null, null),
];

foreach (Response response in responses)
{
    Console.WriteLine($"{response.Status}: {Handle(response)}");
}

string Handle(Response response) => response switch
{
    { Status: >= 200 and < 300, Body: { Length: > 0 } body } => $"read {body.Length} characters",
    { Status: >= 200 and < 300 } => "done, no content",
    { Status: 429, RetryAfter: int seconds } => $"try again in {seconds} s",
    { Status: 429 or >= 500 } => "try again later",
    { Status: 401 or 403 } => "sign in",
    _ => "give up",
};

record Response(int Status, string? Body, int? RetryAfter);
```

ექვსი წესი, ექვსი ხაზი. `RetryAfter: int seconds` მხოლოდ მაშინ ემთხვევა, როცა მნიშვნელობა არსებობს, და მას თან ხსნის.

## ხშირი შეცდომები {#mistakes}

:::mistake[not და or ერთად]
`x is not 1 or 2` ნიშნავს "(არა 1) ან 2" და 2-ისთვისაც ჭეშმარიტია. დაწერე `x is not (1 or 2)`.
:::

:::mistake[ზოგადი შემთხვევები თავში]
შაბლონი `< 100`, რომელიც `< 10`-ის ზემოთ დგას, ყველა პატარა რიცხვს იჭერს. ყველაზე ვიწრო შაბლონი ზემოთ დააყენე.
:::

:::mistake[ცვლადები შაბლონებში]
`is`-ის შემდეგ მხოლოდ კონსტანტებია დაშვებული: `x is limit` მხოლოდ მაშინ მუშაობს, თუ `limit` არის `const`. ცვლადებისთვის გამოიყენე `x == limit` ან `when`.
:::

:::mistake[ხარვეზის დამალვა _-ით]
`_ => ""` გაფრთხილებას აქრობს, მაგრამ დავიწყებულ შემთხვევასაც მალავს. თუ სხვა არაფერი შეიძლება მოხდეს, იქ გამონაკლისი გამოიწვიე.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-parking-fee"}

::exercise{slug="cs-predict-patterns"}

::exercise{slug="cs-refactor-patterns"}

::exercise{slug="cs-choose-pattern"}

::exercise{slug="cs-text-commands"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
