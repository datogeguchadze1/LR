---
title: Working with Text
summary: Names, addresses, messages, files, almost every program handles text. You will read single characters, cut out parts, search, replace, split and format strings, and learn why a string never changes.
objectives:
  - Read characters and parts of a string
  - Clean, search and replace text with methods
  - Split text and join it again
  - Format numbers and align columns
---

## Why text needs care {#why}

People type spaces where none belong, mix large and small letters, and leave fields empty. A program that compares `"Nino "` with `"nino"` finds no match. With a few methods you bring text into a form you can rely on.

:::beginner
A `string` is a row of characters. `Length` tells you how many there are. In brackets stands the position, and counting starts at **0**:

```csharp title="characters.cs" runnable
string city = "Tbilisi";

Console.WriteLine(city.Length); // 7
Console.WriteLine(city[0]); // T
Console.WriteLine(city[^1]); // i
```

`^1` counts from the end, so it is the last character.

**Methods** are written after a dot. They give back a new text:

```csharp title="methods.cs" runnable
string input = "  Nino Beridze ";

Console.WriteLine(input.Trim()); // Nino Beridze
Console.WriteLine(input.Trim().ToUpper()); // NINO BERIDZE
Console.WriteLine("tea".Replace("t", "s")); // sea
```

`Trim` removes the spaces around the text. You can call one method after another.

The original does not change. If you want to keep the result, store it:

```csharp title="immutable.cs" runnable
string name = " ana ";
name.Trim();
Console.WriteLine($"[{name}]"); // [ ana ]

name = name.Trim();
Console.WriteLine($"[{name}]"); // [ana]
```
:::

:::deep

## Strings are immutable {#immutable}

No method changes an existing string. Several variables can therefore share the same text without danger. The price: `text += "x"` in a loop copies the whole text each time. With many parts, use a `StringBuilder`, which has a buffer that can grow:

```csharp runnable
using System.Text;

var builder = new StringBuilder();
for (int i = 1; i <= 5; i++)
{
    builder.Append(i).Append(' ');
}
Console.WriteLine(builder.ToString().Trim()); // 1 2 3 4 5
```

For a handful of parts, `$"..."` or `+` is perfectly fine.

## Characters and Unicode {#unicode}

A `char` holds 16 bits (UTF-16). Georgian letters fit into one `char`, but some symbols need two, so `Length` counts more than you see. `text.EnumerateRunes()` walks through complete characters.

## Comparing correctly {#comparison}

`==` compares the characters exactly. For comparisons that ignore large and small letters, do not convert both sides, but say what you want:

```csharp runnable
string typed = "ADMIN";

Console.WriteLine(typed == "admin"); // False
Console.WriteLine(typed.Equals("admin", StringComparison.OrdinalIgnoreCase)); // True
Console.WriteLine(string.Compare("apple", "banana", StringComparison.Ordinal) < 0); // True
```

`Ordinal` compares the numbers of the characters, and `CurrentCulture` follows the rules of a language, for example when sorting names. For user names, file names and codes, `Ordinal` is right.
:::

## Cutting out parts {#ranges}

Two dots describe a **range**. The start is included, the end is not:

```csharp title="ranges.cs" runnable
string date = "2026-05-17";

Console.WriteLine(date[0..4]); // 2026
Console.WriteLine(date[5..7]); // 05
Console.WriteLine(date[8..]); // 17
Console.WriteLine(date[..^3]); // 2026-05
```

A position outside of the text stops the program:

```csharp title="out-of-range.cs" runnable
string word = "tea";
Console.WriteLine(word[3]); // error
```

The last position of three characters is 2.

## Searching {#searching}

```csharp title="search.cs" runnable
string mail = "nino@example.com";

Console.WriteLine(mail.Contains("@")); // True
Console.WriteLine(mail.StartsWith("nino")); // True
Console.WriteLine(mail.IndexOf('@')); // 4
Console.WriteLine(mail.IndexOf('#')); // -1
Console.WriteLine(mail[(mail.IndexOf('@') + 1)..]); // example.com
```

`IndexOf` gives the position, or -1 if nothing was found.

Whether a text is empty or consists only of spaces is answered by `string.IsNullOrWhiteSpace(text)`.

## Splitting and joining {#split-join}

`Split` cuts a text at a separator into an array of parts. `string.Join` puts parts together:

```csharp title="split.cs" runnable
string line = "tea, coffee,cake";

string[] items = line.Split(',', StringSplitOptions.TrimEntries);
Console.WriteLine(items.Length); // 3
Console.WriteLine(items[1]); // coffee
Console.WriteLine(string.Join(" | ", items)); // tea | coffee | cake
```

`TrimEntries` removes the spaces around each part.

## Formatting {#formatting}

After a colon in the braces stands the format, after a comma the width:

```csharp title="format.cs" runnable
double value = 1234.5678;

Console.WriteLine($"{value:F2}"); // 1234.57
Console.WriteLine($"{value:N1}"); // 1,234.6
Console.WriteLine($"{0.256:P0}"); // 26 %
Console.WriteLine($"{7:D3}"); // 007
Console.WriteLine($"[{"tea",-8}][{3,5}]"); // [tea     ][    3]
```

A positive width aligns to the right, a negative one to the left. That is how columns are made.

## Special characters and long texts {#literals}

`\n` starts a new line, `\t` is a tab, `\"` a quote and `\\` a backslash. If a text has many such characters or several lines, three quotes are more pleasant. Between them everything stands exactly as it is printed:

```csharp title="raw.cs" runnable
Console.WriteLine("one\ntwo");
Console.WriteLine(@"C:\data\new"); // C:\data\new

string json = """
    {
      "name": "tea"
    }
    """;
Console.WriteLine(json);
```

The position of the last three quotes decides how much indentation is removed.

:::note[Coming from JavaScript]
- Methods and properties start with a capital letter: `Length`, `Trim()`, `ToUpper()`, `Contains()` instead of `includes`.
- `text[2..5]` corresponds to `text.slice(2, 5)`, and `text[^1]` to `text.at(-1)`.
- A position that does not exist raises an exception and does not give `undefined`.
- `Replace` replaces **all** occurrences, not only the first.
- `string.Join(", ", items)` instead of `items.join(", ")`.
:::

## In a real program {#uses}

```csharp title="order-line.cs" runnable
string raw = " Headphones ; 2;89.9 ";

string[] parts = raw.Split(';', StringSplitOptions.TrimEntries);
string product = parts[0];
int quantity = int.Parse(parts[1]);
decimal price = decimal.Parse(parts[2]);

Console.WriteLine($"{"Product",-12}{"Qty",5}{"Total",10}");
Console.WriteLine($"{product,-12}{quantity,5}{quantity * price,10:F2}");
```

## Common mistakes {#mistakes}

:::mistake[Ignoring the result]
`name.Trim();` alone does nothing visible. Write `name = name.Trim();`.
:::

:::mistake[Being off by one]
The last character is at `Length - 1`. `text[text.Length]` stops the program. Use `text[^1]`.
:::

:::mistake[Swapping ' and "]
`'tea'` is an error, because a `char` holds exactly one character. Text needs `"tea"`.
:::

:::mistake[Cutting without checking]
`text[..10]` fails if the text is shorter. Check `text.Length` first.
:::

## Practice {#practice}

::exercise{slug="cs-clean-username"}

::exercise{slug="cs-predict-ranges"}

::exercise{slug="cs-fix-trim"}

::exercise{slug="cs-fill-strings"}

::exercise{slug="cs-mask-card"}

## Check your knowledge {#check}

::knowledge-check
