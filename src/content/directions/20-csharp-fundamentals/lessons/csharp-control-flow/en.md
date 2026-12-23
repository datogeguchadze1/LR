---
title: Decisions and Loops
summary: Programs decide and repeat. You will write conditions with if and switch, combine them, repeat statements with for, foreach and while, and leave a loop at the right moment.
objectives:
  - Make decisions with if, else and the conditional operator
  - Combine conditions with &&, || and !
  - Choose between many cases with a switch expression
  - Repeat statements with for, foreach and while
---

## Why programs need decisions {#why}

A shop gives a discount only above a certain amount. A login stops after three attempts. A report contains one line per order, however many there are. Without conditions and loops, a program would do exactly the same thing every time.

:::beginner
`if` executes a block only if the condition in parentheses is true. `else` covers all other cases:

```csharp title="if.cs" runnable
int age = 15;

if (age >= 18)
{
    Console.WriteLine("Adult ticket");
}
else
{
    Console.WriteLine("Child ticket"); // Child ticket
}
```

The braces mark what belongs together. Conditions compare values with `==` (equal), `!=` (not equal), `<`, `>`, `<=` and `>=`.

A `for` loop repeats a block a certain number of times:

```csharp title="for.cs" runnable
for (int i = 1; i <= 3; i++)
{
    Console.WriteLine($"Round {i}");
}
```

There are three parts in the parentheses: the start (`int i = 1`), the condition for another round (`i <= 3`), and the step after each round (`i++`).

`foreach` visits everything in a collection, for example the characters of a text:

```csharp title="foreach.cs" runnable
foreach (char letter in "tea")
{
    Console.WriteLine(letter);
}
```
:::

:::deep

## Short-circuit evaluation {#short-circuit}

`&&` does not look at the right side if the left is already false, and `||` does not if the left is true. That is why a check may protect what follows:

```csharp runnable
string text = "";

if (text.Length > 0 && text[0] == '#')
{
    Console.WriteLine("Comment");
}
Console.WriteLine("No exception"); // No exception
```

With `&`, both sides would always be evaluated, and `text[0]` would raise an exception.

## The switch statement {#switch-statement}

Besides the switch expression there is the older statement. It executes statements instead of giving a value. Each case must end with `break`, `return` or something similar. Falling through into the next case, as in C, is not allowed:

```csharp runnable
string command = "stop";

switch (command)
{
    case "start":
    case "run":
        Console.WriteLine("Starting");
        break;
    case "stop":
        Console.WriteLine("Stopping"); // Stopping
        break;
    default:
        Console.WriteLine("Unknown");
        break;
}
```

## Loops and changes {#modification}

While a `foreach` visits a list, the list must not be changed. Otherwise, an `InvalidOperationException` follows. Collect what you want to remove, or use a `for` loop that runs backwards.
:::

## Several cases {#else-if}

`else if` adds further conditions. They are checked from top to bottom, and only the **first** one that is true counts:

```csharp title="else-if.cs" runnable
int points = 85;
string grade;

if (points >= 90)
{
    grade = "excellent";
}
else if (points >= 70)
{
    grade = "good";
}
else
{
    grade = "practise more";
}

Console.WriteLine(grade); // good
```

For a choice between two values, the **conditional operator** is shorter: `condition ? value if true : value if false`.

```csharp title="conditional.cs" runnable
int items = 1;
string word = items == 1 ? "item" : "items";
Console.WriteLine($"{items} {word}"); // 1 item
```

## Combining conditions {#logic}

`&&` means "and", `||` means "or", and `!` reverses a condition:

```csharp title="logic.cs" runnable
int hour = 14;
bool holiday = false;

bool open = hour >= 9 && hour < 18 && !holiday;
Console.WriteLine(open); // True

bool weekend = false;
Console.WriteLine(weekend || holiday); // False
```

A range needs two comparisons. `9 <= hour < 18` does not compile.

## Many cases: switch {#switch}

If one value decides among many cases, a **switch expression** is easier to read. It gives a value:

```csharp title="switch.cs" runnable
string day = "Sat";

string opening = day switch
{
    "Sat" => "10 to 16",
    "Sun" => "closed",
    _ => "9 to 18",
};
Console.WriteLine(opening); // 10 to 16

int points = 85;
string grade = points switch
{
    >= 90 => "excellent",
    >= 70 => "good",
    _ => "practise more",
};
Console.WriteLine(grade); // good
```

`_` stands for everything else. Here too, the first match counts.

## Repeating while something is true {#while}

`while` repeats as long as the condition is true. It is used if the number of rounds is not known:

```csharp title="while.cs" runnable
decimal savings = 100m;
int years = 0;

while (savings < 120m)
{
    savings *= 1.05m;
    years++;
}
Console.WriteLine($"{years} years: {savings:F2}"); // 4 years: 121.55
```

Something inside the loop must change the condition. Otherwise it never ends. On this page, such a program is stopped after a few seconds.

`do { ... } while (condition);` checks at the end, so the block runs at least once.

## Leaving and skipping {#break}

`break` ends the loop immediately, and `continue` jumps to the next round:

```csharp title="break.cs" runnable
for (int n = 1; n <= 10; n++)
{
    if (n % 2 == 1)
    {
        continue;
    }
    if (n > 6)
    {
        break;
    }
    Console.WriteLine(n);
}
```

This prints 2, 4 and 6: odd numbers are skipped, and at 8 the loop ends.

:::note[Coming from JavaScript]
- A condition must be a `bool`. `if (name)` or `if (count)` does not compile. Write `if (count > 0)`.
- There is no `===`. `==` never converts types.
- `foreach (var x in items)` corresponds to `for (const x of items)`.
- The switch expression has no counterpart in JavaScript. It gives a value and needs no `break`.
:::

## In a real program {#uses}

```csharp title="login.cs" runnable
// input: tea
// input: 1234
// input: open sesame
const string Password = "open sesame";
const int MaxAttempts = 3;
bool success = false;

for (int attempt = 1; attempt <= MaxAttempts && !success; attempt++)
{
    string? entered = Console.ReadLine();
    success = entered == Password;
    if (!success)
    {
        Console.WriteLine($"Wrong, {MaxAttempts - attempt} attempts left");
    }
}

Console.WriteLine(success ? "Welcome!" : "Locked"); // Welcome!
```

Each line `// input:` provides one line for `Console.ReadLine`.

## Common mistakes {#mistakes}

:::mistake[Conditions in the wrong order]
If `points >= 70` stands before `points >= 90`, nobody ever gets "excellent". Begin with the strictest condition.
:::

:::mistake[One round too many]
`for (int i = 0; i <= 5; i++)` runs six times. To visit positions, use `i < text.Length`.
:::

:::mistake[A semicolon after if]
`if (x > 5);` ends the statement right there, and the block below is always executed. The compiler warns: "Possible mistaken empty statement".
:::

:::mistake[Leaving out the braces]
Without braces, only one statement belongs to the `if`, even if more are indented. Always write the braces.
:::

## Practice {#practice}

::exercise{slug="cs-ticket-price"}

::exercise{slug="cs-predict-loop"}

::exercise{slug="cs-fix-order"}

::exercise{slug="cs-choose-loop"}

::exercise{slug="cs-fizzbuzz"}

## Check your knowledge {#check}

::knowledge-check
