---
title: Decisions and Loops in Python
summary: Programs become useful when they react and repeat. You will write conditions with if, elif and else, repeat work with for and while, and learn why the spaces at the start of a line matter in Python.
objectives:
  - Choose between paths with if, elif and else
  - Combine conditions with and, or and not
  - Repeat work with for, range and while
  - Leave a loop or skip a pass with break and continue
---

## Why programs need decisions {#why}

A ticket costs less for a child. A shop sends a reminder to every customer, not just to one. The first is a decision, the second a repetition. With these two tools and the values you already know, you can describe almost any process.

:::beginner
`if` runs lines only when a condition is true:

```python title="weather.py" runnable
temperature = 31

if temperature > 30:
    print("It is hot")
    print("Drink water")
else:
    print("Enjoy the day")

print("Done")
```

Two details matter:

- The line with the condition ends with a **colon**.
- The lines that belong to it are **indented** by four spaces. The first line without the indentation is outside again, so `Done` is always printed.

Change `31` to `20` and run it again.

For more than two paths there is `elif`, short for "else if". Python tests from top to bottom and takes the first path that fits:

```python title="grade.py" runnable
points = 78

if points >= 90:
    grade = "A"
elif points >= 70:
    grade = "B"
else:
    grade = "C"

print(grade)  # B
```

A `for` loop does something for every element, one after the other:

```python title="names.py" runnable
for name in ["Nino", "Giorgi", "Ana"]:
    print(f"Hello, {name}!")
```

On each pass, `name` refers to the next element. The indented lines run once for each of them.
:::

:::deep

## What counts as true {#truthiness}

A condition may be any value. `False`, `None`, zero of any numeric type and every **empty** collection (`""`, `[]`, `{}`) count as false, everything else as true. That is why `if items:` is the usual way to ask whether a list has elements.

`and` and `or` stop as soon as the answer is known and return one of the operands, not necessarily a `bool`:

```python runnable
print("" or "guest")  # guest
print(0 and 1 / 0)  # 0
print(bool([]), bool([0]))  # False True
```

## else after a loop {#loop-else}

A loop may have an `else` block. It runs when the loop ends without `break`, which suits a search:

```python runnable
for number in [4, 8, 10]:
    if number % 2 == 1:
        print("found an odd number")
        break
else:
    print("no odd number")  # no odd number
```

## Matching structure {#match}

`match` compares a value with patterns. It can take the value apart at the same time, which is where it is stronger than a chain of `elif`:

```python runnable
command = "move 3 5".split()

match command:
    case ["quit"]:
        print("bye")
    case ["move", x, y]:
        print(f"to {x}, {y}")  # to 3, 5
    case _:
        print("unknown")
```

`_` matches everything. No `break` is needed, because only the first matching case runs.
:::

## Comparing and combining {#conditions}

| Operator             | Meaning                         |
| -------------------- | ------------------------------- |
| `==`, `!=`           | equal, not equal                |
| `<`, `<=`, `>`, `>=` | smaller or larger               |
| `in`                 | is contained in                 |
| `and`                | both conditions are true        |
| `or`                 | at least one condition is true  |
| `not`                | turns true and false around     |

```python runnable
age = 25
has_ticket = True

print(age >= 18 and has_ticket)  # True
print(age < 12 or age >= 65)  # False
print(not has_ticket)  # False
print(18 <= age < 65)  # True
```

Comparisons can be chained as in mathematics: `18 <= age < 65`.

## Counting with range {#range}

`range` produces whole numbers. Like a slice, it leaves out the stop value:

```python title="range.py" runnable
for i in range(3):
    print(i)

print(list(range(1, 6)))  # [1, 2, 3, 4, 5]
print(list(range(10, 0, -5)))  # [10, 5]
```

If you need the position and the element together, use `enumerate` instead of counting by hand:

```python runnable
for number, name in enumerate(["Nino", "Ana"], start=1):
    print(f"{number}. {name}")
```

## Repeating with while {#while}

`while` repeats as long as its condition is true. Use it when you do not know the number of passes in advance:

```python title="savings.py" runnable
savings = 100
years = 0

while savings < 200:
    savings = savings * 1.1
    years += 1

print(years)  # 8
```

Something inside the loop has to change the condition. Otherwise it never ends, and this page stops your program after a few seconds.

## break and continue {#break}

`break` leaves the loop at once. `continue` skips the rest of the current pass and goes on with the next:

```python title="orders.py" runnable
total = 0

for price in [20, -1, 35, 0, 50]:
    if price == 0:
        break
    if price < 0:
        continue
    total += price

print(total)  # 55
```

`-1` is skipped, and at `0` the loop ends, so `50` is never added.

:::note[Coming from JavaScript]
- Indentation replaces braces, and conditions need no parentheses.
- `and`, `or`, `not` replace `&&`, `||`, `!`. `elif` is one word.
- `for x in items` corresponds to `for (const x of items)`. There is no loop with a counter in three parts. Use `range`.
- Empty lists and dictionaries count as false. In JavaScript, `[]` and `{}` are truthy.
- A loop variable stays available after the loop, because only functions, classes and modules have their own scope, not blocks.
- The conditional expression reads `a if condition else b`.
:::

## In a real program {#uses}

```python title="password.py" runnable
password = "sun2026"

has_digit = False
for character in password:
    if character.isdigit():
        has_digit = True
        break

if len(password) < 8:
    print("Too short")  # Too short
elif not has_digit:
    print("Add a digit")
else:
    print("Good")
```

A loop over a string visits every character. After the first digit the answer is known, so `break` saves the remaining work.

## Common mistakes {#mistakes}

:::mistake[Wrong indentation]
A missing indentation is an `IndentationError`. Worse is a line that is indented by accident: it belongs to the loop and runs on every pass. Look at the left edge first when a result repeats itself.
:::

:::mistake[Writing = instead of ==]
`=` assigns and `==` compares. `if x = 5:` is a `SyntaxError`, and Python asks whether you meant `==`.
:::

:::mistake[Shortening a comparison with or]
`if color == "red" or "blue":` is always true, because the text `"blue"` on its own counts as true. Write `if color in ("red", "blue"):`.
:::

:::mistake[Changing a list while looping over it]
Removing elements from the list you are looping over makes the loop skip some. Build a new list instead.
:::

## Practice {#practice}

::exercise{slug="py-ticket-price"}

::exercise{slug="py-predict-loop"}

::exercise{slug="py-fix-always-true"}

::exercise{slug="py-fill-range"}

::exercise{slug="py-count-until"}

## Check your knowledge {#check}

::knowledge-check
