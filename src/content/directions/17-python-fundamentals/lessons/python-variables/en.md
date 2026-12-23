---
title: Values and Variables in Python
summary: Your first Python programs. You will print results, give values names, calculate with numbers, build text with f-strings and convert between text and numbers.
objectives:
  - Write and run a small Python program and read its output
  - Create variables and explain what the = sign does
  - Tell int, float, str, bool and None apart
  - Build text with f-strings and convert between text and numbers
---

## What Python is good at {#why}

Python is a programming language made to be easy to read. It is used for web servers, automation, data analysis, science and machine learning. A program is a text file whose lines Python carries out from top to bottom.

You need nothing but this page. The examples and exercises run real Python in your browser. The first run downloads it, and after that programs start quickly.

:::beginner
The smallest useful program shows something on the screen:

```python title="hello.py" runnable
print("Hello!")
print(2 + 3)  # 5
```

`print` is a **function**, a ready-made command. What it should show goes between the parentheses. Text needs quotation marks, numbers do not. Everything after a `#` is a **comment**: a note for people, which Python ignores.

A **variable** is a name for a value. You choose the name, write `=` and then the value:

```python title="price.py" runnable
price = 20
quantity = 3
total = price * quantity

print(total)  # 60
```

Read `price = 20` as "from now on, `price` means 20". The sign does not ask whether both sides are equal. It **assigns** the value on the right to the name on the left.

A name can receive a new value at any time. Python calculates the right side first and then moves the name:

```python runnable
score = 0
score = score + 10
score += 5

print(score)  # 15
```

`score += 5` is a shorter way to write `score = score + 5`.
:::

:::deep

## Names are bound to objects {#binding}

Every value in Python is an object. Assignment never copies an object. It **binds** a name to it, and several names can be bound to the same object. `is` tells you whether two names refer to one object, and `==` whether two values are equal.

```python runnable
a = [1, 2]
b = a
c = [1, 2]

b.append(3)
print(a)  # [1, 2, 3]
print(a is b)  # True
print(c is a)  # False
```

Numbers, strings and booleans are **immutable**: no operation can change them. `score += 5` therefore creates a new number and binds `score` to it. The list above is mutable, so the change is visible through both names.

## Integers have no upper limit {#big-integers}

An `int` grows as large as memory allows, so whole numbers never lose digits. A `float` is a 64-bit binary number with about 15 to 17 significant digits. Many decimal fractions, such as 0.1, have no exact binary form.

```python runnable
print(2**100)  # 1267650600228229401496703205376
print(0.1 + 0.2)  # 0.30000000000000004
print(0.1 + 0.2 == 0.3)  # False
```

For money, calculate in the smallest unit (cents, tetri) with `int`, or use `Decimal` from the module `decimal`.

## Types belong to values {#dynamic-typing}

A name has no type of its own, so it may refer to a number now and to text later. The value, on the other hand, knows its type exactly, and Python refuses operations that make no sense for it. This combination is called **dynamic** and **strong** typing.
:::

## The basic types {#types}

| Type       | Example         | Used for                        |
| ---------- | --------------- | ------------------------------- |
| `int`      | `42`, `-7`      | whole numbers                   |
| `float`    | `3.14`, `2.0`   | numbers with a fractional part  |
| `str`      | `"Hello"`       | text, called a **string**       |
| `bool`     | `True`, `False` | yes or no                       |
| `NoneType` | `None`          | "there is no value here"        |

`type` tells you what kind of value you have:

```python runnable
print(type(42))  # <class 'int'>
print(type(3.14))  # <class 'float'>
print(type("42"))  # <class 'str'>
print(type(True))  # <class 'bool'>
```

`True`, `False` and `None` begin with a capital letter. `42` and `"42"` are different things: the first is a number, the second is text made of two characters.

## Calculating {#numbers}

```python runnable
print(7 + 2, 7 - 2, 7 * 2)  # 9 5 14
print(7 / 2)  # 3.5
print(7 // 2)  # 3
print(7 % 2)  # 1
print(7**2)  # 49
```

There are two kinds of division. `/` always gives a `float`, even for `6 / 2`, which is `3.0`. `//` rounds down to a whole number. `%` gives the remainder, and `**` raises to a power.

Together, `//` and `%` split an amount into larger and smaller units:

```python title="duration.py" runnable
minutes = 135

print(minutes // 60)  # 2
print(minutes % 60)  # 15
```

## Text and f-strings {#text}

Text goes between single or double quotation marks, whichever you prefer. To put values into text, write an `f` before the first quotation mark and the values in braces:

```python title="greeting.py" runnable
name = "Nino"
age = 27

print(f"{name} is {age} years old")  # Nino is 27 years old
print(f"Next year: {age + 1}")  # Next year: 28
```

After a colon you can say how a number should look. `.2f` means two digits after the point:

```python runnable
price = 12.5

print(f"{price:.2f} GEL")  # 12.50 GEL
```

## Converting between types {#conversion}

Whatever comes from a file, a form or the keyboard arrives as text. Convert it before you calculate:

```python runnable
text = "42"

print(int(text) + 1)  # 43
print(float("2.5") * 2)  # 5.0
print("Room " + str(7))  # Room 7
```

`int`, `float` and `str` create a new value of that type. If the text is not a number, `int` stops the program with a `ValueError`.

:::note[Reading from the keyboard]
On your own computer, `name = input("Your name: ")` waits for the user to type something and always returns text. The examples on this page run without a keyboard, so `input` is not available here.
:::

:::note[Coming from JavaScript]
- There is no `let` or `const`. The first assignment creates the variable. A value that should stay the same is written in capitals, such as `VAT_RATE`, but only as a convention.
- `"5" + 1` is a `TypeError` in Python. Nothing is converted silently.
- `int` and `float` are separate types, and `==` compares without converting text, like `===`.
- `None` covers what `null` and `undefined` do in JavaScript. An unknown name is a `NameError`.
- Lines end without semicolons, and names are written in `snake_case`.
:::

## Good names {#names}

A name may contain letters, digits and `_`, and may not begin with a digit. Capital and small letters are different: `total` and `Total` are two names. Python programmers write words in small letters joined by underscores: `unread_count`, `is_logged_in`.

Do not reuse the names of ready-made functions. After `print = 5` or `str = "a"`, the original function can no longer be reached under its name.

## In a real program {#uses}

```python title="checkout.py" runnable
VAT_RATE = 0.18

subtotal = 12 + 30 + 8
vat = subtotal * VAT_RATE
total = subtotal + vat

print(f"Subtotal: {subtotal:.2f}")  # Subtotal: 50.00
print(f"VAT: {vat:.2f}")  # VAT: 9.00
print(f"Total: {total:.2f}")  # Total: 59.00
```

Every step has a name, so the program explains itself, and a new tax rate changes exactly one line.

## Common mistakes {#mistakes}

:::mistake[Joining text and numbers with +]
`"Total: " + 60` raises a `TypeError`. Use an f-string, `f"Total: {total}"`, or convert with `str`.
:::

:::mistake[Forgetting the f]
`"{name} is here"` prints the braces exactly as written. Values are only filled in when an `f` stands before the quotation mark.
:::

:::mistake[Using a name before it exists]
Python works from top to bottom. A name that has not been assigned yet, or that is spelled differently, raises a `NameError`. The message contains the name, so compare it letter by letter.
:::

:::mistake[Comparing floats with ==]
`0.1 + 0.2 == 0.3` is `False`. Compare with `math.isclose` or work with whole units.
:::

## Practice {#practice}

::exercise{slug="py-receipt"}

::exercise{slug="py-predict-names"}

::exercise{slug="py-fix-total"}

::exercise{slug="py-fill-fstring"}

::exercise{slug="py-split-duration"}

## Check your knowledge {#check}

::knowledge-check
