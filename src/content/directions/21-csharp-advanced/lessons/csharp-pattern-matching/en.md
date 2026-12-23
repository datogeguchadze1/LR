---
title: Pattern Matching
summary: Describe what a value looks like, and let C# do the checking. You will test types, properties, ranges and lists in one expression and replace long chains of if with a readable table.
objectives:
  - Check and convert a type with is
  - Combine conditions with and, or and not
  - Look into objects, tuples and lists with patterns
  - Write switch expressions that cover every case
---

## Why patterns {#why}

"If it is a card payment of more than 1000 and the country is not Georgia, check it." In code, this often becomes a chain of `if`, conversions and checks for `null`, in which the rule itself can hardly be seen. A **pattern** describes the shape of the value you are looking for. C# checks it and hands you the parts you need.

:::beginner
You know `is null` already. After `is`, there can be a type as well. If it fits, you get a variable of this type:

```csharp title="is-type.cs" runnable
object value = "coffee";

if (value is string text)
{
    Console.WriteLine(text.Length); // 6
}

Console.WriteLine(value is int); // False
```

Patterns can also compare. `and`, `or` and `not` connect them, and the value has to be named only once:

```csharp title="relational.cs" runnable
int age = 15;
char letter = 'e';

Console.WriteLine(age is >= 13 and <= 19); // True
Console.WriteLine(letter is 'a' or 'e' or 'i' or 'o' or 'u'); // True
Console.WriteLine(age is not 18); // True
```

In a `switch` expression, the patterns form a table. The first one that fits wins, and `_` stands for everything else:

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

## Missing cases {#exhaustive}

If a value fits none of the patterns, the `switch` expression raises an exception. The compiler warns beforehand if it finds a gap:

```csharp runnable
Console.WriteLine(Size(500));

string Size(int amount) => amount switch // warning: not every value is covered // error
{
    < 10 => "small",
    < 100 => "medium",
};
```

Take this warning seriously and add the missing case. For an `enum`, you also need `_`, because an enum variable can contain numbers without a name.

## var and discarding {#var-pattern}

`var x` fits always and gives the value a name. This is useful in combination with `when`, an additional condition of any kind:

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

## Taking records apart {#positional}

Records and tuples can be taken apart by position. Each position is a pattern itself:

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

## Looking into objects {#property-patterns}

In braces, you say what the properties must look like. Whatever you do not mention does not matter:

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

The pattern checks for `null` on its own: if `Customer` is missing, it simply does not fit. There is no exception. The shortest form, `is { }`, means "is not `null`".

## Different types {#type-patterns}

If a list contains different types, a `switch` expression decides what to do with each one:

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

The **order** counts: the special case must be above the general one. If it were the other way round, the compiler would report that the second line can never be reached.

When do you use this and when a method that each class overrides? If all types have the same ability, `override` is better, because a new type brings its own answer. If the rule belongs to somebody else, such as the accounting department, a `switch` outside the classes keeps it in one place.

## Several values at once {#tuples}

With a tuple, you can decide by several values. The result reads like a table of rules:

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

## Lists {#list-patterns}

In square brackets, you describe the elements. `..` stands for any number of further ones:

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

`[]` fits an empty list, `[var only]` a list with exactly one element, and `[var first, .., var last]` one with at least two.

:::note[Coming from JavaScript]
- `is string text` replaces `typeof value === "string"`, and `is Card card` replaces `instanceof`. In both cases you get a variable with the right type.
- Property patterns resemble destructuring, but they check at the same time: `is { Total: > 100 }`.
- A `switch` expression gives a value and needs neither `break` nor `return`. JavaScript has nothing comparable so far.
:::

## In a real program {#uses}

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

Six rules, six lines. `RetryAfter: int seconds` fits only if there is a value, and unpacks it at the same time.

## Common mistakes {#mistakes}

:::mistake[not with or]
`x is not 1 or 2` means "(not 1) or 2" and is true even for 2. Write `x is not (1 or 2)`.
:::

:::mistake[General cases first]
A pattern such as `< 100` above `< 10` catches everything small. Put the narrowest pattern at the top.
:::

:::mistake[Variables in patterns]
After `is`, only constants are allowed: `x is limit` works only if `limit` is a `const`. For variables, use `x == limit` or `when`.
:::

:::mistake[Hiding a gap with _]
`_ => ""` makes the warning disappear, but also hides a case you have forgotten. If nothing else can occur, raise an exception there.
:::

## Practice {#practice}

::exercise{slug="cs-parking-fee"}

::exercise{slug="cs-predict-patterns"}

::exercise{slug="cs-refactor-patterns"}

::exercise{slug="cs-choose-pattern"}

::exercise{slug="cs-text-commands"}

## Check your knowledge {#check}

::knowledge-check
