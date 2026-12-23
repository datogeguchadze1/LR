---
title: Testing with xUnit
summary: Let the computer check whether your code still works. You will write tests with a clear structure, find the interesting cases, and replace the clock and the network with stand-ins.
objectives:
  - Structure a test as arrange, act, assert
  - Write tests with xUnit using Fact and Theory
  - Choose boundary cases and test exceptions
  - Replace dependencies such as the clock with a fake
---

## Why tests {#why}

You change the calculation of the discount, and now the invoice is wrong. You notice it three weeks later, or rather, a customer does. A **test** is a small program that calls your code and compares the result with the expected one. A hundred of them run in a second, after every change, and never get tired.

:::beginner
A test needs no special tool. In principle, this is one:

```csharp title="by-hand.cs" runnable
int Add(int a, int b) => a + b;

int result = Add(2, 3);
Console.WriteLine(result == 5 ? "passed" : $"failed: {result}"); // passed
```

In the examples on this page, a small class called `Check` does this work. It compares and raises an exception if something is wrong:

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

In real projects, a finished tool takes over this task. The best known one is called **xUnit**.
:::

:::deep

## Which test for what {#levels}

- **Unit tests** check one class or method, without a database or a network. They take milliseconds, and you have many of them.
- **Integration tests** check whether several parts work together, for example a class with a real database.
- **End-to-end tests** operate the finished program like a user. They are slow, so you write only a few for the most important paths.

## Test first {#tdd}

In **test-driven development**, you write the test before the code. It fails first, then you write just enough code to make it pass, and then you tidy up. This is particularly useful when fixing bugs: a test that shows the bug proves later that it has gone, and prevents it from coming back.

## Rules instead of examples {#properties}

Instead of single examples, you can also check rules that must always be true, with many random values:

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

The fixed number in `new Random(1)` ensures that the same values come each time and a failure can be repeated.
:::

## A project with xUnit {#xunit}

Tests live in a project of their own next to the program:

```bash
dotnet new classlib -n Shop
dotnet new xunit -n Shop.Tests
dotnet add Shop.Tests reference Shop
dotnet test
```

A test is a method with the attribute `[Fact]`:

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

`dotnet test` finds all such methods and executes them. For each test, xUnit creates a new object of the class, so the tests do not influence each other.

The most important checks:

| Check                                        | Passes if                                  |
| -------------------------------------------- | ------------------------------------------ |
| `Assert.Equal(expected, actual)`             | both are equal, also for lists             |
| `Assert.True(condition)`                     | the condition is true                      |
| `Assert.Null(value)`                         | the value is `null`                        |
| `Assert.Contains("tea", list)`               | the list contains the element              |
| `Assert.Throws<ArgumentException>(() => …)`  | exactly this exception is raised           |

## Arrange, act, assert {#aaa}

A good test has three parts: **arrange** the situation, **act** once, and **assert** the result. The name says what is being checked:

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

If the test fails, its name alone tells you what is broken.

## Many cases, one test {#theory}

With `[Theory]`, the same test runs with different values:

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

Which values are worthwhile? Bugs like to live at the **boundaries**: 17 and 18, an empty list, a list with one element, 0, a negative number, an empty text. A test with 30 finds nothing that a test with 18 would not find.

Here is the same idea with a table of tuples:

```csharp title="cases.cs" runnable
(int Age, bool Expected)[] cases = [(0, false), (17, false), (18, true), (120, true)];

foreach ((int age, bool expected) in cases)
{
    Console.WriteLine($"{age}: {(IsAdult(age) == expected ? "passed" : "FAILED")}");
}

bool IsAdult(int age) => age > 18;
```

Run it: the test at the boundary finds the bug. It should say `>= 18`.

## Replacing the clock {#fakes}

How do you test a greeting that depends on the time of day? If the method asks for the time itself, the test gives a different result in the evening than in the morning. So hand over the clock from outside, as an interface. In the test, you use a **fake**:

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

The same applies to e-mails, payments and random numbers. .NET already has a ready-made abstraction for the time: `TimeProvider`.

:::note[Coming from JavaScript]
- `[Fact]` corresponds to `test(...)` in Vitest or Jest, `[Theory]` to `test.each`, and `Assert.Equal(a, b)` to `expect(b).toEqual(a)`. Mind the order: the expected value comes first.
- `beforeEach` is simply the constructor of the test class.
- Whole modules cannot be replaced as with `vi.mock`. That is why C# classes receive their dependencies through the constructor.
:::

## In a real program {#uses}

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

The fake writes down what it was asked to do. So the test can check that exactly one e-mail was sent and none for an invalid order, without any e-mail leaving the building.

## Common mistakes {#mistakes}

:::mistake[Only testing the good case]
Tests for valid input alone say little. Also check what happens with an empty list, a negative number and a missing file.
:::

:::mistake[Repeating the calculation in the test]
`Assert.Equal(price * 0.8m, Discount(price))` contains the same mistake as the code. Write the expected number down: `Assert.Equal(80m, Discount(100m))`.
:::

:::mistake[Tests that depend on each other]
If one test needs the data of another, both fail in a different order. Every test arranges its own situation.
:::

:::mistake[Checking how instead of what]
A test that prescribes each inner step breaks with every tidying up. Check the result that matters to the caller.
:::

## Practice {#practice}

::exercise{slug="cs-write-tests"}

::exercise{slug="cs-predict-test-run"}

::exercise{slug="cs-make-testable"}

::exercise{slug="cs-choose-test-cases"}

::exercise{slug="cs-fake-gateway"}

## Check your knowledge {#check}

::knowledge-check
