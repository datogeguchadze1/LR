---
title: Errors and Exceptions
summary: Files are missing, users type letters into number fields, connections break. You will read error messages, catch the errors you can deal with, raise your own, and clean up in every case.
objectives:
  - Read a traceback and find the line that caused an error
  - Catch a specific exception with try and except
  - Use else and finally for the right purpose
  - Raise exceptions and define your own type
---

## Why errors are useful {#why}

An error message feels like a failure, but it is information: what went wrong, and where. A program that continues with wrong data is far worse than one that stops. The skill is to read the message, and to handle exactly those problems that you expect.

:::beginner
When Python cannot carry out a line, it raises an **exception** and stops. Run this program and read the output:

```python title="crash.py" runnable
def price_per_person(total, people):
    return total / people  # error


print(price_per_person(100, 0))
```

The output is called a **traceback**. Read it from the bottom:

- The last line names the kind of error and explains it: `ZeroDivisionError: division by zero`.
- Above it stands the line where it happened, and above that the line that called the function.

If you expect a problem, put the risky lines into `try` and the answer into `except`:

```python title="catch.py" runnable
text = "abc"

try:
    number = int(text)
    print(number * 2)
except ValueError:
    print("Please type a number")  # Please type a number

print("The program goes on")  # The program goes on
```

As soon as a line in `try` fails, Python jumps to the matching `except`. The rest of the `try` block is skipped. Without an error, `except` is skipped instead.
:::

:::deep

## Exceptions are classes {#hierarchy}

Exceptions form a tree of classes, and `except` also catches everything derived from the class it names. `KeyError` and `IndexError` are both a `LookupError`, `FileNotFoundError` is an `OSError`, and nearly all are an `Exception`. `KeyboardInterrupt` and `SystemExit` are deliberately outside `Exception`, so that a program can still be stopped. A bare `except:` catches even those.

```python runnable
print(issubclass(KeyError, LookupError))  # True
print(issubclass(KeyboardInterrupt, Exception))  # False
```

## Keeping the cause {#chaining}

When you translate one exception into another, `raise ... from error` keeps the original as `__cause__`, and the traceback shows both. That way a clear message does not hide the technical reason.

```python runnable
class ConfigError(Exception):
    """The configuration cannot be used."""


def read_port(config):
    try:
        return int(config["port"])
    except (KeyError, ValueError) as error:
        raise ConfigError("port is missing or not a number") from error


try:
    read_port({"port": "abc"})
except ConfigError as error:
    print(error)  # port is missing or not a number
    print(type(error.__cause__).__name__)  # ValueError
```

`error.add_note("...")` adds information to an exception that is passed on.

## Asking forgiveness {#eafp}

Python code often tries an operation and handles the failure instead of checking first. This is known as EAFP, "easier to ask forgiveness than permission". It avoids the gap between a check and the action: a file can disappear after `exists()` has said yes. When failure is common, a check such as `dict.get` reads better and is faster.
:::

## Common kinds of errors {#kinds}

| Exception           | Typical cause                                      |
| ------------------- | -------------------------------------------------- |
| `SyntaxError`       | the text is not valid Python, nothing runs         |
| `NameError`         | a name does not exist, often a typing mistake      |
| `TypeError`         | an operation on the wrong type, `"a" + 1`          |
| `ValueError`        | the right type but an unusable value, `int("x")`   |
| `KeyError`          | a key is missing in a dictionary                   |
| `IndexError`        | a position outside the list                        |
| `AttributeError`    | a value has no such method or attribute            |
| `FileNotFoundError` | a file does not exist                              |

## Catching the right error {#specific}

Name the exceptions you expect. Several can share an answer, and `as` gives you the exception itself:

```python title="lookup.py" runnable
prices = {"tea": "3", "coffee": "five"}


def price(product):
    try:
        return int(prices[product])
    except KeyError:
        return "unknown product"
    except ValueError as error:
        return f"bad price: {error}"


print(price("tea"))  # 3
print(price("cake"))  # unknown product
print(price("coffee"))  # bad price: invalid literal for int() with base 10: 'five'
```

An error you did not name goes on upwards, to the caller and finally to the traceback. That is good: you hear about problems you have not thought of.

## else and finally {#else-finally}

`else` runs when nothing failed. `finally` always runs, with or without an error, and is meant for cleaning up:

```python title="finally.py" runnable
def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("cannot divide")
    else:
        print("result", result)
    finally:
        print("done")


divide(6, 3)
divide(6, 0)
```

Keep `try` as short as possible and move the rest to `else`. Then you catch only errors from the line you had in mind.

## Raising errors yourself {#raise}

A function that receives impossible values should say so immediately. `raise` creates an exception:

```python title="raise.py" runnable
def set_age(age):
    if age < 0:
        raise ValueError(f"age must not be negative, got {age}")
    return age


try:
    set_age(-5)
except ValueError as error:
    print(error)  # age must not be negative, got -5
```

For errors with a meaning in your program, define a class of your own. A name and `Exception` in parentheses are enough:

```python runnable
class NotEnoughMoney(Exception):
    """The account has less money than requested."""


def withdraw(balance, amount):
    if amount > balance:
        raise NotEnoughMoney(f"{amount - balance} GEL missing")
    return balance - amount


try:
    withdraw(50, 80)
except NotEnoughMoney as error:
    print(error)  # 30 GEL missing
```

:::note[Coming from JavaScript]
- `except` corresponds to `catch`, and `raise` to `throw`. Only exceptions can be raised, not any value.
- `except ValueError` selects by type. In JavaScript you test with `instanceof` inside a single `catch`.
- `try` has an `else` block, which JavaScript does not.
- Python raises errors where JavaScript stays silent: a missing key, a bad number, a wrong count of arguments.
- After the `except` block, the name from `as error` no longer exists.
:::

## In a real program {#uses}

```python title="import.py" runnable
lines = ["tea;3", "coffee;5", "cake", "juice;six"]

prices = {}
problems = []
for number, line in enumerate(lines, start=1):
    try:
        product, price = line.split(";")
        prices[product] = int(price)
    except ValueError as error:
        problems.append(f"line {number}: {error}")

print(prices)  # {'tea': 3, 'coffee': 5}
print(len(problems))  # 2
```

One bad line does not stop the import, and nothing is lost silently. Every problem is recorded with its line number.

## Common mistakes {#mistakes}

:::mistake[Catching everything]
`except:` or `except Exception:` also hides typing mistakes in your own code. Name the exceptions you expect.
:::

:::mistake[Swallowing an error]
`except ValueError: pass` makes a problem invisible. At least record it, or explain in a comment why it does not matter.
:::

:::mistake[Too much inside try]
With twenty lines in `try`, you no longer know which of them failed. Only the risky line belongs there.
:::

:::mistake[Reading a traceback from the top]
The most important information stands in the last line. After that, look for the last line that comes from your own file.
:::

## Practice {#practice}

::exercise{slug="py-parse-amount"}

::exercise{slug="py-predict-finally"}

::exercise{slug="py-fix-broad-except"}

::exercise{slug="py-match-errors"}

::exercise{slug="py-bank-transfer"}

## Check your knowledge {#check}

::knowledge-check
