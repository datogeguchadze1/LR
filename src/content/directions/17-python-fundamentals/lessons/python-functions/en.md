---
title: Functions in Python
summary: A function gives a piece of work a name, so that you can use it anywhere. You will write functions with parameters, default values and return values, and learn which names a function can see.
objectives:
  - Define and call functions with parameters and default values
  - Explain the difference between returning a value and printing it
  - Use positional and keyword arguments, *args and **kwargs
  - Predict which variable a name inside a function refers to
---

## Why functions matter {#why}

Suppose the price with tax is calculated in five places. When the rate changes, you must find all five. A function keeps the rule in one place and gives it a name. The rest of the program only says what it needs.

:::beginner
`def` defines a function. Its name, its **parameters** in parentheses and a colon follow, and then the indented lines that do the work:

```python title="area.py" runnable
def area(width, height):
    return width * height


print(area(4, 3))  # 12
print(area(10, 2))  # 20
```

There are two separate moments. The lines with `def` only describe the work. It is done when you **call** the function with `area(4, 3)`. The values `4` and `3` are the **arguments**, which the parameters `width` and `height` receive.

`return` hands the result back to the place of the call. You can store it or calculate with it:

```python runnable
def with_tax(price):
    return price * 1.2


total = with_tax(10) + with_tax(20)
print(total)  # 36.0
```

Printing is something else. `print` shows a value to a person, `return` gives it to the program. A function without `return` gives back `None`:

```python runnable
def show(price):
    print(price)


result = show(5)
print(result)  # None
```
:::

:::deep

## Default values are created once {#mutable-defaults}

Python evaluates a default value when it runs the `def` line, not at each call. A list as a default is therefore shared by all calls. Use `None` and create the list inside:

```python runnable
def add_bad(item, items=[]):
    items.append(item)
    return items


def add(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items


print(add_bad(1), add_bad(2))  # [1, 2] [1, 2]
print(add(1), add(2))  # [1] [2]
```

## Name lookup: LEGB {#legb}

A name is looked up in the **L**ocal scope, then in **E**nclosing functions, then in the **G**lobal scope of the module, and last among the **B**uilt-ins. Whether a name is local is decided when the function is compiled: one assignment anywhere in the body makes it local everywhere in it. That is why this fails before anything is assigned:

```python runnable
count = 0


def increase():
    count += 1  # error


increase()
```

`global count` or, for an enclosing function, `nonlocal count` changes the rule. A parameter and a return value are almost always the better design.

## Arguments are passed by assignment {#passing}

A parameter is a new name for the object that was passed. Assigning to the parameter does not affect the caller, but changing a list through it does.

## Controlling how arguments are given {#markers}

Parameters before a `/` can only be passed by position, parameters after a `*` only by keyword: `def resize(image, /, *, width)`. Keyword-only parameters keep calls readable and let you reorder them later.
:::

## Default values and keyword arguments {#defaults}

A parameter with `=` may be left out. In a call you can also name the parameters, which makes long calls easier to read:

```python title="greet.py" runnable
def greet(name, greeting="Hello", mark="!"):
    return f"{greeting}, {name}{mark}"


print(greet("Nino"))  # Hello, Nino!
print(greet("Nino", "Good morning"))  # Good morning, Nino!
print(greet("Nino", mark="."))  # Hello, Nino.
```

Parameters with a default come after those without one, and in a call the named arguments come last.

## Returning early, and more than one value {#return}

`return` ends the function immediately. Dealing with special cases first keeps the main part simple:

```python title="average.py" runnable
def average(numbers):
    if not numbers:
        return None
    return sum(numbers) / len(numbers)


print(average([4, 8]))  # 6.0
print(average([]))  # None
```

Several values separated by commas are returned as a tuple, which the caller can unpack:

```python runnable
def split_time(minutes):
    return minutes // 60, minutes % 60


hours, rest = split_time(135)
print(hours, rest)  # 2 15
```

## Any number of arguments {#args}

A parameter with one star collects all extra positional arguments in a tuple. Two stars collect the named ones in a dictionary:

```python title="args.py" runnable
def total(*numbers):
    return sum(numbers)


def describe(name, **details):
    return f"{name}: {details}"


print(total(1, 2, 3))  # 6
print(describe("Nino", city="Batumi"))  # Nino: {'city': 'Batumi'}

values = [4, 5]
print(total(*values))  # 9
```

In a call, the star does the opposite: it unpacks a list into single arguments.

## Local and global names {#scope}

A variable created in a function exists only there and disappears when the function ends. A function can read the variables of the file around it, but an assignment creates a new local one:

```python title="scope.py" runnable
city = "Tbilisi"


def move():
    city = "Batumi"
    return city


print(move())  # Batumi
print(city)  # Tbilisi
```

## Functions are values {#values}

A function without parentheses is a value like any other. You can pass it to another function. `lambda` writes a small one without a name:

```python title="sort-key.py" runnable
people = [("Nino", 27), ("Ana", 19), ("Luka", 34)]


def age(person):
    return person[1]


print(sorted(people, key=age))  # [('Ana', 19), ('Nino', 27), ('Luka', 34)]
print(max(people, key=lambda p: p[1]))  # ('Luka', 34)
```

## Explaining a function {#docstrings}

A text in the first line of the body is the **docstring**. Editors show it, and `help(function)` prints it:

```python runnable
def with_tax(price, rate=0.18):
    """Return the price including tax."""
    return price * (1 + rate)


print(with_tax.__doc__)  # Return the price including tax.
```

:::note[Coming from JavaScript]
- A call with too few or too many arguments raises a `TypeError`. Nothing becomes `undefined`.
- Keyword arguments replace the options object: `resize(image, width=200)`.
- Default values are evaluated once, not at every call as in JavaScript.
- A `lambda` can only contain one expression. For everything else, use `def`.
- A `def` is not hoisted. The function exists from the line on that defines it.
:::

## In a real program {#uses}

```python title="order.py" runnable
def subtotal(items):
    return sum(price * quantity for price, quantity in items)


def delivery(amount, free_from=50):
    return 0 if amount >= free_from else 5


def order_total(items):
    amount = subtotal(items)
    return amount + delivery(amount)


print(order_total([(12, 2), (8, 1)]))  # 37
print(order_total([(30, 2)]))  # 60
```

Every rule has its own small function. If delivery becomes free from another amount, one line changes. The expression inside `sum` is a shortcut that the lesson on comprehensions explains.

## Common mistakes {#mistakes}

:::mistake[Printing instead of returning]
`total = show(5) + 1` fails with a `TypeError` about `NoneType`, because `show` only prints. Return the value, and print it where it is called.
:::

:::mistake[Forgetting the parentheses]
`average` is the function itself, `average([4, 8])` calls it. If you see `<function average at 0x...>` in the output, the parentheses are missing.
:::

:::mistake[A list or dictionary as a default value]
All calls share it. Write `items=None` and create the list inside the function.
:::

:::mistake[return inside the loop]
A `return` indented one level too far ends the function on the first pass.
:::

## Practice {#practice}

::exercise{slug="py-delivery-cost"}

::exercise{slug="py-predict-scope"}

::exercise{slug="py-fix-shared-default"}

::exercise{slug="py-valid-calls"}

::exercise{slug="py-apply-discounts"}

## Check your knowledge {#check}

::knowledge-check
