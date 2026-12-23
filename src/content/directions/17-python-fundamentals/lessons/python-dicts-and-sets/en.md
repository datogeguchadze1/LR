---
title: Dictionaries and Sets
summary: A dictionary finds a value by its key, such as a price by the name of a product. You will build, read and change dictionaries, count and group with them, and use sets for unique values.
objectives:
  - Create a dictionary and read, add, change and delete entries
  - Handle a missing key with in and get
  - Loop over keys and values, and count things with a dictionary
  - Use a set to remove duplicates and compare groups
---

## Why positions are not enough {#why}

In a list you find a value by its position. But who remembers that the price of coffee stands at position 7? You want to ask for `"coffee"` and get the price. A **dictionary** does exactly that: like a real one, it leads from a word to its entry.

:::beginner
A dictionary consists of pairs of **key** and **value**. Write them in braces, with a colon between key and value:

```python title="prices.py" runnable
prices = {"coffee": 5, "tea": 3}

print(prices["coffee"])  # 5
print(len(prices))  # 2
print("tea" in prices)  # True
```

You read a value by writing its key in square brackets. Assigning works the same way. A new key is added, an existing one receives the new value:

```python title="update.py" runnable
prices = {"coffee": 5, "tea": 3}

prices["juice"] = 6
prices["tea"] = 4
del prices["coffee"]

print(prices)  # {'tea': 4, 'juice': 6}
```

Each key exists only once. A dictionary is also a good way to describe one thing with several properties:

```python runnable
person = {"name": "Nino", "age": 27, "city": "Kutaisi"}

print(f"{person['name']} lives in {person['city']}")  # Nino lives in Kutaisi
```
:::

:::deep

## Keys need a hash {#hashing}

A dictionary is a hash table. Python calculates a number from the key, the hash, and goes almost directly to the entry. Looking up therefore takes the same time on average for ten entries as for ten million, whereas `in` on a list checks one element after another.

A key must be **hashable**, which is true for numbers, strings and tuples of such values, but not for lists or dictionaries. Values can be anything. Keys that are equal are the same key, so `1`, `1.0` and `True` share one entry.

```python runnable
grid = {(0, 0): "start", (2, 1): "goal"}
print(grid[(2, 1)])  # goal

print({1: "a", True: "b"})  # {1: 'b'}
grid[[0, 1]] = "wall"  # error
```

## Views are live {#views}

`keys()`, `values()` and `items()` return views, not copies. They always show the current state. Adding or deleting a key while looping over the dictionary raises a `RuntimeError`, so loop over `list(d)` if you need to delete.

## Ready-made helpers {#collections}

The module `collections` has dictionaries for common jobs. `Counter` counts, and `defaultdict` creates missing values by calling a function you give it:

```python runnable
from collections import Counter, defaultdict

print(Counter("banana").most_common(2))  # [('a', 3), ('n', 2)]

groups = defaultdict(list)
for name in ["Ana", "Nino", "Avto"]:
    groups[name[0]].append(name)
print(dict(groups))  # {'A': ['Ana', 'Avto'], 'N': ['Nino']}
```
:::

## Missing keys {#missing}

Reading a key that does not exist raises a `KeyError`. Test with `in` first, or use `get`, which returns `None` or a value of your choice instead:

```python title="stock.py" runnable
stock = {"apples": 12, "pears": 4}

print(stock.get("apples"))  # 12
print(stock.get("plums"))  # None
print(stock.get("plums", 0))  # 0
```

Use square brackets when the key must be there, because then an error is what you want. Use `get` when it is normal for the key to be missing.

## Looping {#looping}

A loop over a dictionary gives its keys. `items()` gives pairs, which you unpack into two names:

```python title="menu.py" runnable
prices = {"coffee": 5, "tea": 3}

for product, price in prices.items():
    print(f"{product}: {price} GEL")

print(sum(prices.values()))  # 8
print(sorted(prices))  # ['coffee', 'tea']
```

The entries come in the order in which they were added.

## Counting and grouping {#counting}

`get` with a default of 0 turns a dictionary into a counter:

```python title="votes.py" runnable
votes = ["yes", "no", "yes", "yes"]
result = {}

for vote in votes:
    result[vote] = result.get(vote, 0) + 1

print(result)  # {'yes': 3, 'no': 1}
```

The first time, there is no entry, so `get` returns 0. After that it returns the count so far.

## Sets {#sets}

A **set** contains every value at most once and has no order. It is made for two questions: is this value in it, and what do two groups have in common?

```python title="sets.py" runnable
emails = ["a@x.ge", "b@x.ge", "a@x.ge"]
print(len(set(emails)))  # 2

monday = {"Nino", "Ana", "Luka"}
friday = {"Ana", "Luka", "Dato"}

print(sorted(monday & friday))  # ['Ana', 'Luka']
print(sorted(monday | friday))  # ['Ana', 'Dato', 'Luka', 'Nino']
print(sorted(monday - friday))  # ['Nino']
```

`&` gives what is in both, `|` everything, and `-` what is only in the first. `add` puts in a value, and `discard` removes one. The examples use `sorted`, because the order in which a set is printed is not defined.

:::note[Coming from JavaScript]
- A `dict` is closest to a `Map`: keys can be numbers or tuples and stay what they are. In a JavaScript object, `1` becomes `"1"`.
- Keys in a literal need quotation marks: `{name: "Nino"}` would look for a variable `name`.
- `person.name` does not work on a dictionary. Write `person["name"]`.
- A missing key raises a `KeyError` instead of giving `undefined`. `get` is the counterpart of `?? fallback`.
- `{**a, **b}` or `a | b` merges like `{...a, ...b}`.
:::

## In a real program {#uses}

Dictionaries and lists are usually nested. Data from a web service looks exactly like this:

```python title="orders.py" runnable
orders = [
    {"customer": "Nino", "total": 40},
    {"customer": "Luka", "total": 15},
    {"customer": "Nino", "total": 25},
]

spent = {}
for order in orders:
    name = order["customer"]
    spent[name] = spent.get(name, 0) + order["total"]

print(spent)  # {'Nino': 65, 'Luka': 15}
```

## Common mistakes {#mistakes}

:::mistake[Creating an empty set with braces]
`{}` is an empty dictionary. An empty set is written `set()`.
:::

:::mistake[Searching a dictionary for a value]
`"Nino" in person` looks only at the keys. For values, write `"Nino" in person.values()`.
:::

:::mistake[Deleting during a loop]
Changing the number of entries while looping raises a `RuntimeError`. Loop over a copy of the keys: `for key in list(prices):`.
:::

:::mistake[Relying on the order of a set]
The order can differ from one run to the next. Use `sorted` whenever the order matters.
:::

## Practice {#practice}

::exercise{slug="py-word-count"}

::exercise{slug="py-predict-dict"}

::exercise{slug="py-fix-missing-key"}

::exercise{slug="py-fill-dict-loop"}

::exercise{slug="py-group-by-city"}

## Check your knowledge {#check}

::knowledge-check
