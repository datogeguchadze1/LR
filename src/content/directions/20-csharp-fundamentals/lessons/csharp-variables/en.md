---
title: Values, Variables and Types
summary: Your first C# program. You will print text, store values in variables, get to know the most important types, and learn why C# checks a program before it starts.
objectives:
  - Print text and values with Console.WriteLine
  - Create variables with a type or with var
  - Choose between int, double, decimal, bool and string
  - Convert text to numbers and read input
---

## Why C# {#why}

C# (say "C sharp") is used for web servers, desktop programs, games made with Unity, and tools in many companies. Its compiler reads the whole program before it runs and reports many mistakes right away. That feels strict at first, but it saves a lot of searching later.

:::beginner
A program is a list of **statements**, executed from top to bottom. Each one ends with a semicolon:

```csharp title="hello.cs" runnable
Console.WriteLine("Hello!");
Console.WriteLine(2 + 3); // 5
```

`Console.WriteLine` prints a line. Text stands in double quotes. Everything after `//` is a comment for people, and the computer ignores it.

A **variable** is a name for a value. In front of the name stands the **type**, the kind of value:

```csharp title="variables.cs" runnable
string name = "Nino";
int age = 27;

Console.WriteLine(name); // Nino
age = age + 1;
Console.WriteLine(age); // 28
```

To put values into a text, write `$` before the quotes and the values in braces:

```csharp title="interpolation.cs" runnable
string product = "tea";
int price = 3;
int quantity = 4;

Console.WriteLine($"{quantity} x {product}: {price * quantity} GEL"); // 4 x tea: 12 GEL
```

The first run on this page takes several seconds, because the C# compiler has to be loaded into your browser. After that it goes quickly.
:::

:::deep

## What happens when you start a program {#compile}

The compiler translates the source code into an intermediate language (IL) that does not depend on the processor. When the program runs, the **runtime** of .NET translates the IL into machine code. On this page, the same compiler and the same runtime work inside your browser.

Every program needs a starting point. In older examples you find it written out as `class Program { static void Main() { ... } }`. The short form used here is called **top-level statements**: the compiler adds the class and the method for you.

## How numbers are stored {#storage}

An `int` has 32 bits and reaches from about -2.1 to 2.1 billion. If a result is larger, it wraps around without an error, unless you ask for a check:

```csharp runnable
int big = int.MaxValue;
Console.WriteLine(big); // 2147483647
Console.WriteLine(unchecked(big + 1)); // -2147483648
Console.WriteLine((long)big + 1); // 2147483648

int sum = checked(big + big); // error
```

`double` stores numbers in binary, so 0.1 can only be stored approximately. `decimal` calculates in decimal places and is slower but exact for amounts of money.

## var is not "any type" {#var}

With `var`, the compiler takes the type from the value on the right. The type is as fixed as if you had written it. After `var x = 5;`, the line `x = "five";` is a compiler error.
:::

## The most important types {#types}

| Type      | For                              | Example             |
| --------- | -------------------------------- | ------------------- |
| `int`     | whole numbers                    | `42`                |
| `long`    | very large whole numbers         | `8_000_000_000`     |
| `double`  | decimal numbers, measurements    | `3.75`              |
| `decimal` | amounts of money                 | `19.90m`            |
| `bool`    | true or false                    | `true`              |
| `string`  | text                             | `"tea"`             |
| `char`    | a single character               | `'t'`               |

The `m` after a number makes it a `decimal`. Money belongs in a `decimal`, because `double` is only approximate:

```csharp title="money.cs" runnable
Console.WriteLine(0.1 + 0.2 == 0.3); // False
Console.WriteLine(0.1m + 0.2m == 0.3m); // True

decimal price = 19.90m;
Console.WriteLine(price * 3); // 59.70
```

If the type is obvious from the value, you can write `var` and leave it to the compiler. A value that must never change is marked `const`:

```csharp title="var.cs" runnable
var city = "Tbilisi";
var temperature = 21.5;
const int DaysPerWeek = 7;

Console.WriteLine(city.GetType()); // System.String
Console.WriteLine(temperature.GetType()); // System.Double
Console.WriteLine(DaysPerWeek * 2); // 14
```

## The compiler checks first {#checks}

A text does not fit into an `int`. The compiler notices this before the program starts, so not even the first line is executed:

```csharp title="type-error.cs" runnable
Console.WriteLine("Start");
int count = "three"; // error
```

Read a message from left to right: the file, the line and column, the number of the error, and what is wrong.

## Calculating {#math}

`+ - * /` work as expected, and `%` gives the remainder. One rule surprises many: dividing two whole numbers gives a whole number, and the rest is cut off.

```csharp title="division.cs" runnable
Console.WriteLine(7 / 2); // 3
Console.WriteLine(7 % 2); // 1
Console.WriteLine(7 / 2.0); // 3.5

int total = 10;
int people = 4;
Console.WriteLine((double)total / people); // 2.5
```

`(double)` in front of a value converts it. This is called a **cast**. One decimal number in the calculation is enough.

Short forms save typing: `count += 5` means `count = count + 5`, and `count++` adds one.

## Text and numbers {#conversion}

`Console.ReadLine()` reads a line that the user types. It always gives text. `int.Parse` turns it into a number:

```csharp title="input.cs" runnable
// input: 27
Console.Write("Your age: ");
int age = int.Parse(Console.ReadLine()!);
Console.WriteLine($"Next year you will be {age + 1}.");
```

On this page there is no keyboard input. A line such as `// input: 27` provides it instead, and you can change it. The `!` says "there will be a line here". What it means exactly is explained in the lesson on null safety.

`int.Parse("abc")` stops the program. `TryParse` is more careful and tells you whether it worked:

```csharp title="tryparse.cs" runnable
bool ok = int.TryParse("12", out int number);
Console.WriteLine($"{ok} {number}"); // True 12

bool bad = int.TryParse("abc", out int other);
Console.WriteLine($"{bad} {other}"); // False 0
```

The number arrives in the variable after `out`.

:::note[Coming from JavaScript]
- There are different types for whole and decimal numbers. `7 / 2` is `3`, not `3.5`.
- A variable keeps its type forever. `var` does not mean the same as in JavaScript.
- Text needs double quotes. `'a'` is a single character, a `char`.
- `$"{name}"` corresponds to a template literal with `${name}`.
- `==` compares without converting. `"5" == 5` does not even compile.
:::

## In a real program {#uses}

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

`:F2` inside the braces prints two decimal places.

## Common mistakes {#mistakes}

:::mistake[Dividing whole numbers]
`int average = sum / count;` cuts off the decimal places. Convert one of the values: `(double)sum / count`.
:::

:::mistake[double for money]
Small errors add up. Use `decimal` and write the numbers with `m`, such as `4.99m`.
:::

:::mistake[Forgetting the semicolon]
`; expected` points to the place where the statement should have ended, often the line above the one you are looking at.
:::

:::mistake[Forgetting the $]
`"Hello {name}"` prints the braces as they are. Only `$"Hello {name}"` inserts the value.
:::

## Practice {#practice}

::exercise{slug="cs-receipt"}

::exercise{slug="cs-predict-division"}

::exercise{slug="cs-fix-average"}

::exercise{slug="cs-choose-types"}

::exercise{slug="cs-split-minutes"}

## Check your knowledge {#check}

::knowledge-check
