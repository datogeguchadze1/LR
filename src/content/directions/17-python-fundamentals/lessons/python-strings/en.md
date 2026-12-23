---
title: Strings in Python
summary: Text is everywhere, from names and addresses to whole files. You will pick characters and slices out of a string, clean and change text with methods, split and join it, and format it neatly.
objectives:
  - Reach single characters and slices by their position
  - Clean, search and change text with string methods
  - Split a text into a list and join a list into a text
  - Explain why a string method returns a new string
---

## Why text needs tools {#why}

Users type spaces where none belong, mix capital and small letters, and write phone numbers in ten different ways. Before a program can compare or store such text, it has to clean it. Python has a ready-made tool for almost every step.

:::beginner
A string is a row of characters, and each has a number, its **index**. Counting starts at 0:

```python title="index.py" runnable
word = "Python"

print(word[0])  # P
print(word[1])  # y
print(word[-1])  # n
print(len(word))  # 6
```

`len` gives the number of characters. Because counting starts at 0, the last index is `len(word) - 1`. The shorter way to the end is a negative index: `-1` is the last character, `-2` the one before it.

A **slice** takes a part of the text. Write where it starts and where it stops, with a colon between them:

```python title="slice.py" runnable
word = "Python"

print(word[0:2])  # Py
print(word[2:])  # thon
print(word[:3])  # Pyt
```

The character at the stop position is not included. If you leave out a number, the slice begins at the start or runs to the end.
:::

:::deep

## Strings never change {#immutable}

A string is **immutable**. `word[0] = "J"` raises a `TypeError`, and every method that seems to change text returns a new string.

```python runnable
word = "Python"
word.upper()
print(word)  # Python

word = word.upper()
print(word)  # PYTHON
```

Adding to a string with `+=` in a long loop may copy all earlier text each time. Collect the parts in a list and call `"".join(parts)` once at the end.

## Slices in full {#slices}

A slice has the form `[start:stop:step]`. A step of `-1` walks backwards. Positions outside the text are allowed in a slice and simply cut off, whereas a single index outside raises an `IndexError`.

```python runnable
word = "Python"

print(word[::2])  # Pto
print(word[::-1])  # nohtyP
print(word[2:100])  # thon
print(word[100])  # error
```

## Characters are Unicode {#unicode}

A `str` is a sequence of Unicode code points, not bytes. `len` counts code points, so a Georgian letter counts as one, although it takes three bytes in UTF-8. `encode` turns text into `bytes`, and `decode` does the reverse.

```python runnable
city = "თბილისი"

print(len(city))  # 7
print(len(city.encode("utf-8")))  # 21
```

To compare text without regard to case, use `casefold()`, which is made for this purpose and handles more languages than `lower()`.
:::

## Methods that clean and change {#methods}

A **method** is a function that belongs to a value. You write it after the value and a dot:

```python title="clean.py" runnable
raw = "  Nino Beridze "
name = raw.strip()

print(name.upper())  # NINO BERIDZE
print(name.lower())  # nino beridze
print(name.replace("Nino", "Ana"))  # Ana Beridze
```

| Method             | What it returns                                  |
| ------------------ | ------------------------------------------------ |
| `strip()`          | the text without spaces at both ends             |
| `lower()`          | everything in small letters                      |
| `upper()`          | everything in capital letters                    |
| `title()`          | each word with a capital first letter            |
| `replace(a, b)`    | every `a` replaced by `b`                        |
| `removeprefix(a)`  | the text without `a` at the start                |
| `count(a)`         | how often `a` occurs                             |

Methods can be chained, because each one returns a string: `raw.strip().lower()`.

## Searching {#searching}

```python runnable
email = "nino@example.com"

print("@" in email)  # True
print(email.startswith("nino"))  # True
print(email.endswith(".ge"))  # False
print(email.find("@"))  # 4
print(email.find("?"))  # -1
```

`in` answers with yes or no and is usually all you need. `find` returns the index of the first match, or `-1` if there is none.

## Splitting and joining {#split-join}

`split` cuts a text into a **list** of parts, and `join` puts such a list together:

```python title="split.py" runnable
line = "bread,milk,cheese"
items = line.split(",")

print(items)  # ['bread', 'milk', 'cheese']
print(items[0])  # bread
print(" + ".join(items))  # bread + milk + cheese
```

Without an argument, `split()` cuts at any amount of white space, which is ideal for words. The text before `.join` is what goes between the parts.

## Neat output with f-strings {#format}

After the colon in an f-string you can set a width and an alignment: `<` left, `>` right, `^` centre.

```python title="table.py" runnable
print(f"{'bread':<8}|{2.5:>6.2f}|")  # bread   |  2.50|
print(f"{'milk':<8}|{12:>6.2f}|")  # milk    | 12.00|
print(f"{1234567:,}")  # 1,234,567
print(f"{0.256:.1%}")  # 25.6%
```

## Special characters and long text {#special}

Inside a string, `\n` starts a new line and `\t` is a tab. Three quotation marks begin a text that may run over several lines:

```python runnable
print("first\nsecond")

message = """Dear Nino,
your order is ready."""
print(message)
```

An `r` before the quotation mark turns backslashes into ordinary characters, which helps with Windows paths: `r"C:\new"`.

:::note[Coming from JavaScript]
- Single and double quotation marks are the same. An f-string `f"{x}"` corresponds to a template literal, but it needs three quotation marks to span lines.
- `len(text)` replaces `text.length`, and `"a" in text` replaces `text.includes("a")`.
- `join` belongs to the separator: `", ".join(items)`, not `items.join(", ")`.
- `replace` changes every match, like `replaceAll`.
- `text[-1]` works directly, and an index outside the text raises an `IndexError` instead of giving `undefined`.
:::

## In a real program {#uses}

```python title="slug.py" runnable
title = "  My First Blog Post "

words = title.strip().lower().split()
slug = "-".join(words)
print(slug)  # my-first-blog-post
```

This is how many sites build the address of a page from its title.

## Common mistakes {#mistakes}

:::mistake[Ignoring the result of a method]
`name.strip()` alone changes nothing. Store the result: `name = name.strip()`.
:::

:::mistake[Expecting the stop position in a slice]
`"Python"[0:2]` has two characters, those with index 0 and 1. The stop position is never included.
:::

:::mistake[Joining numbers]
`",".join([1, 2])` raises a `TypeError`, because `join` only accepts strings. Convert the numbers first: `",".join(["1", "2"])`.
:::

:::mistake[Using strip to remove a word]
`strip("abc")` removes any of the letters a, b and c from both ends, not the word "abc". Use `removeprefix` or `removesuffix` for whole words.
:::

## Practice {#practice}

::exercise{slug="py-clean-username"}

::exercise{slug="py-predict-slices"}

::exercise{slug="py-fix-strip"}

::exercise{slug="py-choose-slices"}

::exercise{slug="py-mask-card"}

## Check your knowledge {#check}

::knowledge-check
