---
title: Comprehensions
summary: Many loops only build a new list out of an old one. A comprehension says this in one readable line. You will transform and filter lists, build dictionaries and sets, and learn when a normal loop is better.
objectives:
  - Turn a loop that builds a list into a list comprehension
  - Filter elements with a condition
  - Build dictionaries and sets with comprehensions
  - Decide when a normal loop is easier to read
---

## Why a shorter form exists {#why}

Create an empty list, loop, append: you have written this pattern many times. The three lines say how the list is made, while the reader only wants to know what is in it. A comprehension puts the description first.

:::beginner
Here is the same result twice, first with a loop and then with a **list comprehension**:

```python title="squares.py" runnable
numbers = [1, 2, 3, 4]

squares = []
for n in numbers:
    squares.append(n * n)
print(squares)  # [1, 4, 9, 16]

squares = [n * n for n in numbers]
print(squares)  # [1, 4, 9, 16]
```

Read the short form from the middle: "for every `n` in `numbers`, take `n * n`". The square brackets say that the result is a list.

An `if` at the end keeps only some of the elements:

```python title="filter.py" runnable
prices = [10, 25, 8, 40]

expensive = [p for p in prices if p > 20]
print(expensive)  # [25, 40]

labels = [f"{p} GEL" for p in prices if p < 20]
print(labels)  # ['10 GEL', '8 GEL']
```

The order is always the same: what to take, from where, under which condition.
:::

:::deep

## Generator expressions {#generators}

With parentheses instead of square brackets, you get a **generator expression**. It produces one element at a time and stores none of them, so the size of the data does not matter. As the only argument of a function, it needs no extra parentheses:

```python runnable
import sys

print(sum(n * n for n in range(1_000_000)))  # 333332833333500000
print(sys.getsizeof([n for n in range(10_000)]) > 30_000)  # True
print(sys.getsizeof(n for n in range(10_000)) < 1_000)  # True
```

A generator can be used only once. `any` and `all` stop at the first element that decides the result.

## A scope of its own {#scope}

The loop variable of a comprehension does not exist outside it and does not overwrite a variable with the same name. Only `:=`, which assigns within an expression, writes to the surrounding scope. It avoids calculating a value twice:

```python runnable
texts = ["12", " 7 ", "", "30"]

numbers = [int(clean) for t in texts if (clean := t.strip())]
print(numbers)  # [12, 7, 30]
```

## Speed {#speed}

A list comprehension is somewhat faster than the loop with `append`, because it avoids looking up and calling the method each time. Choose it because it is clearer, not for the speed.
:::

## Choosing between two values {#conditional}

An `if` after the source filters. An `if` with `else` **before** the `for` chooses a value and keeps all elements:

```python title="signs.py" runnable
temperatures = [4, -2, 7, -5]

print([t for t in temperatures if t > 0])  # [4, 7]
print([t if t > 0 else 0 for t in temperatures])  # [4, 0, 7, 0]
```

## Dictionaries and sets {#dicts}

Braces with `key: value` build a dictionary, braces with a single value build a set:

```python title="dicts.py" runnable
names = ["Nino", "Ana", "Luka"]

lengths = {name: len(name) for name in names}
print(lengths)  # {'Nino': 4, 'Ana': 3, 'Luka': 4}

print(sorted({len(name) for name in names}))  # [3, 4]

prices = {"tea": 3, "coffee": 5}
doubled = {product: price * 2 for product, price in prices.items()}
print(doubled)  # {'tea': 6, 'coffee': 10}
```

## Nested data {#nested}

Two `for` parts work like two nested loops, the outer one first. That makes one flat list out of a list of lists:

```python title="flat.py" runnable
rows = [[1, 2], [3], [4, 5]]

flat = [value for row in rows for value in row]
print(flat)  # [1, 2, 3, 4, 5]
```

More than two `for` parts are hard to read. Write loops instead.

## any and all {#any-all}

Together with these functions, a comprehension without brackets answers questions about a whole list:

```python runnable
ages = [27, 19, 34]

print(all(age >= 18 for age in ages))  # True
print(any(age > 60 for age in ages))  # False
print(sum(1 for age in ages if age > 20))  # 2
```

:::note[Coming from JavaScript]
- `[f(x) for x in items if test(x)]` does what `items.filter(test).map(f)` does, in one step.
- `map` and `filter` exist in Python as functions, but comprehensions are the usual style.
- `any` and `all` correspond to `some` and `every`.
- `{x.id: x for x in items}` replaces `Object.fromEntries(items.map(...))`.
- There is no `reduce` method. For most cases, `sum`, `max` or a loop is clearer. `functools.reduce` exists as well.
:::

## In a real program {#uses}

```python title="report.py" runnable
orders = [
    {"customer": "Nino", "total": 40, "paid": True},
    {"customer": "Luka", "total": 15, "paid": False},
    {"customer": "Ana", "total": 25, "paid": True},
]

income = sum(order["total"] for order in orders if order["paid"])
debtors = [order["customer"] for order in orders if not order["paid"]]

print(income)  # 65
print(debtors)  # ['Luka']
```

## Common mistakes {#mistakes}

:::mistake[Using a comprehension only for its effect]
`[print(x) for x in items]` builds a useless list of `None`. If you do not need the list, write a loop.
:::

:::mistake[Putting else at the end]
`[x for x in items if x > 0 else 0]` is a `SyntaxError`. A choice with `else` stands before the `for`.
:::

:::mistake[Squeezing too much into one line]
If you have to read it twice, give the parts names or use a loop. A function for the condition often helps: `[u for u in users if is_active(u)]`.
:::

:::mistake[Using a generator twice]
After `g = (n for n in items)`, a second `sum(g)` gives 0, because the generator is used up. Build a list if you need the values again.
:::

## Practice {#practice}

::exercise{slug="py-clean-names"}

::exercise{slug="py-predict-comprehension"}

::exercise{slug="py-refactor-loop"}

::exercise{slug="py-fill-dict-comprehension"}

::exercise{slug="py-invert-tags"}

## Check your knowledge {#check}

::knowledge-check
