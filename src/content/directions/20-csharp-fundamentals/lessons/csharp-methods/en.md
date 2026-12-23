---
title: Methods
summary: Give a piece of code a name and use it as often as you like. You will write methods with parameters and results, set default values, return several values, and understand which variables a method can see.
objectives:
  - Write and call methods with parameters
  - Return a result, or several at once with a tuple
  - Use optional and named arguments
  - Understand the scope of variables and how arguments are passed
---

## Why methods {#why}

If the calculation of a discount stands in five places, a change has to be made five times, and one of them is forgotten. A **method** contains the calculation once, under a name that says what it does. It can be tested on its own, and the rest of the program reads like a list of steps.

:::beginner
Here is a method that adds a tax to a price:

```csharp title="method.cs" runnable
decimal AddTax(decimal price)
{
    return price * 1.18m;
}

Console.WriteLine(AddTax(100m)); // 118.00
Console.WriteLine(AddTax(50m)); // 59.00
```

From left to right:

- `decimal` is the type of the result.
- `AddTax` is the name. Methods begin with a capital letter in C#.
- `decimal price` is a **parameter**, a variable that gets its value from the call.
- `return` ends the method and gives back the result.

A method that only does something and has no result has the type `void`:

```csharp title="void.cs" runnable
void Greet(string name, string greeting)
{
    Console.WriteLine($"{greeting}, {name}!");
}

Greet("Nino", "Hello"); // Hello, Nino!
Greet("Luka", "Good morning"); // Good morning, Luka!
```

Several parameters are separated by commas. The order of the values must match.
:::

:::deep

## Local functions and methods {#local-functions}

Strictly speaking, methods belong to a class. What stands between the statements of a program are **local functions**, and the compiler turns them into methods. Everything on this page applies to both, with one exception: **overloading**, meaning several methods with the same name but different parameters, works only in a class:

```csharp runnable
Console.WriteLine(Area.Of(3)); // 9
Console.WriteLine(Area.Of(3, 4)); // 12

static class Area
{
    public static int Of(int side) => side * side;

    public static int Of(int width, int height) => width * height;
}
```

A local function can also use the variables of the program around it. With `static` in front, the compiler forbids this, which makes the function independent of its surroundings.

## Changing the variable of the caller: ref and out {#ref-out}

Normally a method gets a copy of the value. With `ref`, it works with the variable itself. `out` is similar, but the method must assign a value. You know this from `TryParse`:

```csharp runnable
void Swap(ref int a, ref int b)
{
    (a, b) = (b, a);
}

int first = 1;
int second = 2;
Swap(ref first, ref second);
Console.WriteLine($"{first} {second}"); // 2 1
```

Use this rarely. A returned value is easier to understand.

## Recursion {#recursion}

A method may call itself, as long as there is a case in which it stops:

```csharp runnable
int Factorial(int n) => n <= 1 ? 1 : n * Factorial(n - 1);

Console.WriteLine(Factorial(5)); // 120
```

Each call takes up some memory. If the end is missing, the memory for calls runs out, and the program is terminated. This `StackOverflowException` cannot be caught.
:::

## Short methods with => {#expression-bodied}

If a method consists of a single expression, `=>` replaces the braces and `return`:

```csharp title="short.cs" runnable
double ToFahrenheit(double celsius) => celsius * 9 / 5 + 32;
bool IsEven(int number) => number % 2 == 0;

Console.WriteLine(ToFahrenheit(20)); // 68
Console.WriteLine(IsEven(7)); // False
```

## Leaving early {#early-return}

`return` ends the method immediately. Checking special cases first keeps the rest simple:

```csharp title="early-return.cs" runnable
string Describe(int stock)
{
    if (stock <= 0)
    {
        return "sold out";
    }
    if (stock < 5)
    {
        return "only a few left";
    }
    return "available";
}

Console.WriteLine(Describe(0)); // sold out
Console.WriteLine(Describe(3)); // only a few left
Console.WriteLine(Describe(20)); // available
```

Every path through a method with a result must return something. The compiler checks this:

```csharp title="missing-return.cs" runnable
Console.WriteLine(Sign(5));

string Sign(int number) // error
{
    if (number < 0)
    {
        return "negative";
    }
}
```

"Not all code paths return a value" means that for 5 there would be no result.

## Optional and named arguments {#optional}

A parameter with a default value can be left out in the call. With the name in front, the call says what a value means:

```csharp title="optional.cs" runnable
string Price(decimal amount, string currency = "GEL", bool withTax = false)
{
    decimal total = withTax ? amount * 1.18m : amount;
    return $"{total:F2} {currency}";
}

Console.WriteLine(Price(10m)); // 10.00 GEL
Console.WriteLine(Price(10m, "EUR")); // 10.00 EUR
Console.WriteLine(Price(10m, withTax: true)); // 11.80 GEL
```

Optional parameters stand at the end. `params` accepts any number of values:

```csharp title="params.cs" runnable
int Sum(params int[] numbers) => numbers.Sum();

Console.WriteLine(Sum(1, 2, 3)); // 6
Console.WriteLine(Sum()); // 0
```

## Several results: tuples {#tuples}

A **tuple** combines several values in parentheses. The caller can take it apart right away:

```csharp title="tuple.cs" runnable
(int Min, int Max) Range(int[] numbers) => (numbers.Min(), numbers.Max());

var range = Range([14, 9, 21]);
Console.WriteLine(range.Max); // 21

(int low, int high) = Range([5, 3]);
Console.WriteLine($"{low} to {high}"); // 3 to 5
```

## Which variables are visible {#scope}

A variable lives in the block in which it was created, that is, between the braces. Outside it does not exist:

```csharp title="scope.cs" runnable
int Double(int number)
{
    int result = number * 2;
    return result;
}

Console.WriteLine(Double(4));
Console.WriteLine(result); // error
```

This is an advantage: a method can choose the names of its variables without disturbing others.

## What a method can change {#passing}

A number is **copied** when it is passed on. With a list, the method gets access to the same list:

```csharp title="passing.cs" runnable
void Change(int number, List<int> list)
{
    number = 100;
    list.Add(100);
}

int count = 1;
List<int> values = [1];
Change(count, values);

Console.WriteLine(count); // 1
Console.WriteLine(values.Count); // 2
```

A method that changes its arguments should say so in its name, such as `AddTo...` or `Remove...`. Often it is better to return a new list.

:::note[Coming from JavaScript]
- Parameters and results have types, and the number of arguments is checked. A missing argument is a compiler error, not `undefined`.
- Named arguments replace the options object: `Price(10m, withTax: true)`.
- Tuples do what you would do with `return { min, max }` or `[min, max]`.
- `params` corresponds to the rest parameter `...numbers`.
- Methods are named with a capital letter: `AddTax`, not `addTax`.
:::

## In a real program {#uses}

```csharp title="checkout.cs" runnable
decimal[] basket = [24.90m, 60m, 32.50m];

decimal subtotal = basket.Sum();
decimal discount = Discount(subtotal, isMember: true);
decimal shipping = Shipping(subtotal - discount);

PrintLine("Subtotal", subtotal);
PrintLine("Discount", -discount);
PrintLine("Shipping", shipping);
PrintLine("Total", subtotal - discount + shipping);

decimal Discount(decimal amount, bool isMember = false)
{
    decimal rate = amount >= 100 ? 0.10m : 0m;
    return amount * (isMember ? rate + 0.05m : rate);
}

decimal Shipping(decimal amount) => amount >= 100 ? 0m : 7m;

void PrintLine(string label, decimal amount) => Console.WriteLine($"{label,-10}{amount,8:F2}");
```

The upper part reads like a summary, and the details stand below. The order does not matter to the compiler: functions may be called before they appear in the file.

## Common mistakes {#mistakes}

:::mistake[Ignoring the result]
`AddTax(price);` calculates and throws the result away. Write `decimal total = AddTax(price);`.
:::

:::mistake[Printing instead of returning]
A method that prints its result cannot be used in further calculations. Return the value, and let the caller print it.
:::

:::mistake[Doing too much]
If you need the word "and" to describe a method, there are probably two methods in it.
:::

:::mistake[Two parameters mixed up]
`Transfer(from, to)` with two texts compiles even in the wrong order. Named arguments make such calls safe.
:::

## Practice {#practice}

::exercise{slug="cs-shipping-method"}

::exercise{slug="cs-predict-passing"}

::exercise{slug="cs-refactor-greeting"}

::exercise{slug="cs-fill-method"}

::exercise{slug="cs-statistics-tuple"}

## Check your knowledge {#check}

::knowledge-check
