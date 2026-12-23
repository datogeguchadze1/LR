---
title: Lists and Tuples
summary: A list keeps many values in order under one name. You will add, remove and sort elements, take slices, unpack values into names, and learn when a tuple is the better choice.
objectives:
  - Create a list and read, change, add and remove its elements
  - Sort a list and explain the difference between sort and sorted
  - Unpack a list or tuple into several names
  - Copy a list and explain when two names share one list
---

## Why one name for many values {#why}

A shopping list with twenty items should not need twenty variables. You do not even know in advance how many items there will be. A **list** holds any number of values in a fixed order, and a loop can go through all of them.

:::beginner
Write the elements in square brackets, separated by commas. Indexes and slices work as they do for strings:

```python title="shopping.py" runnable
items = ["bread", "milk", "cheese"]

print(items[0])  # bread
print(items[-1])  # cheese
print(len(items))  # 3
print("milk" in items)  # True
```

Unlike a string, a list can be changed:

```python title="change.py" runnable
items = ["bread", "milk"]

items.append("eggs")
items[0] = "rolls"
print(items)  # ['rolls', 'milk', 'eggs']

items.remove("milk")
print(items)  # ['rolls', 'eggs']
```

`append` adds one element at the end. `remove` deletes the first element with this value.

To collect results, start with an empty list and append in a loop:

```python runnable
prices = [10, 25, 8, 40]
expensive = []

for price in prices:
    if price > 20:
        expensive.append(price)

print(expensive)  # [25, 40]
```
:::

:::deep

## Names share a list {#sharing}

Assignment binds a second name to the same list. A slice of everything, `list(a)` or `a.copy()` makes a new one. All three are **shallow** copies: lists inside the list are still shared. `copy.deepcopy` copies every level.

```python runnable
a = [1, [2, 3]]
b = a
c = a.copy()

a.append(4)
a[1].append(99)
print(b)  # [1, [2, 3, 99], 4]
print(c)  # [1, [2, 3, 99]]
```

The same sharing explains a famous surprise: `[[0] * 3] * 2` contains the same inner list twice, so changing one row changes both.

## What operations cost {#cost}

A list is an array of references. Reading by index and `append` take constant time on average. `insert(0, x)`, `pop(0)` and `x in items` have to touch the elements one by one, so they get slower as the list grows. For a queue, use `collections.deque`, and for many membership tests a `set`.

## Tuples can be keys {#hashable}

A tuple whose elements are all immutable has a hash, so it can be a dictionary key or a member of a set. A list cannot. A tuple is fixed only at its own level: a list inside a tuple can still change, and then the tuple has no hash.
:::

## The most important methods {#methods}

| Call               | Effect                                              |
| ------------------ | --------------------------------------------------- |
| `append(x)`        | adds `x` at the end                                 |
| `extend(other)`    | adds every element of another list                  |
| `insert(i, x)`     | puts `x` before position `i`                        |
| `pop()`            | removes the last element and returns it             |
| `remove(x)`        | deletes the first `x`, or raises a `ValueError`     |
| `index(x)`         | the position of the first `x`                       |
| `count(x)`         | how often `x` occurs                                |

`sum`, `min`, `max` and `len` are functions that take the list as an argument:

```python runnable
temperatures = [18, 24, 21]

print(sum(temperatures))  # 63
print(max(temperatures))  # 24
print(sum(temperatures) / len(temperatures))  # 21.0
```

## Sorting {#sorting}

`sorted` returns a new sorted list. The method `sort` changes the list itself and returns `None`.

```python title="sorting.py" runnable
names = ["Giorgi", "Ana", "Nino"]

print(sorted(names))  # ['Ana', 'Giorgi', 'Nino']
print(names)  # ['Giorgi', 'Ana', 'Nino']

names.sort(reverse=True)
print(names)  # ['Nino', 'Giorgi', 'Ana']
print(sorted(names, key=len))  # ['Ana', 'Nino', 'Giorgi']
```

`key` receives a function that is called for each element. Python then sorts by the results, here by the length of each name.

## Tuples and unpacking {#tuples}

A **tuple** is a sequence that cannot be changed. It suits values that belong together, such as the two coordinates of a point. Parentheses are usual, but the commas make the tuple:

```python title="point.py" runnable
point = (3, 7)
x, y = point

print(x)  # 3
print(y)  # 7
```

The second line **unpacks** the tuple: each name receives one element. This also swaps two values without a helper variable, and a star collects what is left:

```python runnable
a, b = 1, 2
a, b = b, a
print(a, b)  # 2 1

first, *rest = [10, 20, 30]
print(first)  # 10
print(rest)  # [20, 30]
```

Unpacking is especially useful in loops. `zip` pairs up two lists:

```python runnable
products = ["tea", "coffee"]
prices = [3, 5]

for product, price in zip(products, prices):
    print(f"{product}: {price}")
```

Use a list for many things of the same kind, whose number may change. Use a tuple for a small, fixed group in which each position has its own meaning.

:::note[Coming from JavaScript]
- `append`, `pop()` and `len(items)` correspond to `push`, `pop()` and `items.length`.
- `sorted` compares numbers as numbers. The default `sort` in JavaScript compares them as text.
- `==` compares the contents of two lists. Use `is` to ask whether they are the same object.
- Reading outside the list raises an `IndexError`, and assigning outside it does not make the list longer.
- Unpacking needs matching numbers of names and values. Otherwise it raises a `ValueError`.
:::

## In a real program {#uses}

```python title="ranking.py" runnable
results = [("Nino", 82), ("Giorgi", 95), ("Ana", 78)]

ranking = []
for name, points in results:
    ranking.append((points, name))
ranking.sort(reverse=True)

for place, (points, name) in enumerate(ranking, start=1):
    print(f"{place}. {name}: {points}")
```

Tuples are compared from left to right, so with the points in first place the ranking is sorted by points.

## Common mistakes {#mistakes}

:::mistake[Storing the result of sort]
`items = items.sort()` sets `items` to `None`. Either write `items.sort()` alone or use `items = sorted(items)`.
:::

:::mistake[Copying with =]
`backup = items` is a second name, not a copy. Write `backup = items.copy()`.
:::

:::mistake[append instead of extend]
`[1, 2].append([3, 4])` gives `[1, 2, [3, 4]]`. To add the elements separately, use `extend`.
:::

:::mistake[A tuple with one element]
`(5)` is just the number 5. The comma makes the tuple: `(5,)`.
:::

## Practice {#practice}

::exercise{slug="py-top-scores"}

::exercise{slug="py-predict-shared-list"}

::exercise{slug="py-fix-sort-none"}

::exercise{slug="py-list-or-tuple"}

::exercise{slug="py-moving-average"}

## Check your knowledge {#check}

::knowledge-check
