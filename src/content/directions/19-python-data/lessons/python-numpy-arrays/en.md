---
title: NumPy Arrays
summary: An array calculates with a million numbers in one line, without a loop. You will create arrays, select elements with slices and conditions, and learn why arrays are fast and when two of them share their data.
objectives:
  - Create arrays and read their shape and type
  - Calculate with whole arrays instead of loops
  - Select elements with indexes, slices and conditions
  - Tell a view from a copy
---

## Why lists are not enough {#why}

Temperatures of a year, the pixels of a photo, the prices of ten thousand products: data often consists of many numbers of the same kind. With lists, each calculation needs a loop. NumPy calculates with the whole collection at once. pandas, machine learning and scientific tools are built on it.

:::beginner
NumPy is usually imported under the short name `np`. `np.array` makes an **array** from a list:

```python title="first-array.py" runnable
import numpy as np

prices = np.array([10, 20, 30])

print(prices * 2)  # [20 40 60]
print(prices + 5)  # [15 25 35]
print(prices.sum(), prices.max(), prices.mean())  # 60 30 20.0
```

The calculation applies to every element. A list behaves differently: `[10, 20, 30] * 2` repeats the list.

Two arrays of the same length are combined element by element:

```python title="two-arrays.py" runnable
import numpy as np

prices = np.array([10, 20, 30])
quantities = np.array([3, 1, 2])

print(prices * quantities)  # [30 20 60]
print((prices * quantities).sum())  # 110
```

The first run of this page takes a few seconds, because NumPy has to be loaded into your browser.
:::

:::deep

## Why arrays are fast {#speed}

A list stores references to objects scattered over the memory, and each of them has its own type. An array is one connected block of numbers of the same type. The loop over it runs in compiled code that does not check the type each time and can process several values in one step.

The price is flexibility. All elements have the same **dtype**, and the length is fixed. `np.append` copies the whole array each time, so collect values in a list first and convert it once.

## Limits of the number types {#dtype-limits}

Unlike Python's `int`, the types of NumPy have a fixed size. A result that does not fit wraps around without an error in array calculations:

```python runnable
import numpy as np

small = np.array([100, 120], dtype=np.int8)
print(small + small)  # [-56 -16]
print(np.iinfo(np.int8).max)  # 127
print(np.array([1, 2.5]).dtype)  # float64
```

The default type for whole numbers is `int64` on common computers. Images often use `uint8`, so convert before you add brightness values.

## Shared memory {#strides}

A slice creates a new array object that describes the same block of memory: other start, other shape, other step (**strides**). This makes slicing independent of the size. `np.shares_memory(a, b)` tells you whether two arrays overlap. Selecting with a condition or a list of positions always copies, because the result is no longer regularly arranged.
:::

## Creating arrays {#creating}

```python title="creating.py" runnable
import numpy as np

print(np.zeros(3))  # [0. 0. 0.]
print(np.arange(0, 10, 2))  # [0 2 4 6 8]
print(np.linspace(0, 1, 5))  # [0.   0.25 0.5  0.75 1.  ]

rng = np.random.default_rng(seed=1)
print(rng.integers(1, 7, size=5).size)  # 5
```

`arange` works like `range`, and `linspace` divides an interval into a given number of values. A random generator with a fixed `seed` delivers the same numbers each time, which makes results repeatable.

## Shape and type {#shape}

An array can have several dimensions. A table has rows and columns:

```python title="shape.py" runnable
import numpy as np

table = np.array([[1, 2, 3], [4, 5, 6]])

print(table.shape)  # (2, 3)
print(table.ndim, table.size)  # 2 6
print(table.dtype.kind)  # i
print(np.array([1.5, 2]).dtype)  # float64

print(np.arange(6).reshape(3, 2))
```

`shape` gives rows first, then columns. `reshape` arranges the same values in a new form. The number of elements must stay the same.

## Selecting {#selecting}

Indexes and slices work as with lists. In a table, row and column stand together in one pair of brackets:

```python title="indexing.py" runnable
import numpy as np

table = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])

print(table[0, 2])  # 3
print(table[1])  # [4 5 6]
print(table[:, 0])  # [1 4 7]
print(table[1:, 1:])
```

A colon alone means "all". `table[:, 0]` is the first column.

## Selecting with conditions {#masks}

A comparison gives an array of `True` and `False`, a **mask**. In brackets, it selects the matching elements:

```python title="masks.py" runnable
import numpy as np

temperatures = np.array([12, 25, 8, 31, 19])

print(temperatures > 20)  # [False  True False  True False]
print(temperatures[temperatures > 20])  # [25 31]
print((temperatures > 20).sum())  # 2

mild = (temperatures >= 10) & (temperatures <= 20)
print(temperatures[mild])  # [12 19]

print(np.where(temperatures > 20, "warm", "cool"))
```

Conditions are combined with `&` (and), `|` (or) and `~` (not), each in parentheses. `np.where` chooses between two values.

## Views share their data {#views}

A slice of a list is a copy. A slice of an array is a **view** of the same data:

```python title="views.py" runnable
import numpy as np

data = np.array([1, 2, 3, 4])

part = data[:2]
part[0] = 99
print(data)  # [99  2  3  4]

safe = data[:2].copy()
safe[0] = 0
print(data)  # [99  2  3  4]
```

That saves time and memory with large data. If you want to change the part independently, call `copy()`.

:::note[Coming from JavaScript]
- The closest relative is a typed array such as `Float64Array`, but NumPy also has dimensions and arithmetic with operators.
- There is no need for `map`: `prices * 1.18` replaces `prices.map((p) => p * 1.18)`.
- `subarray` of a typed array is a view as well, while `slice` copies. In NumPy, the ordinary slice is the view.
- `&&` and `||` have no counterpart here. For arrays you write `&` and `|`.
:::

## In a real program {#uses}

```python title="temperatures.py" runnable
import numpy as np

# rows: weeks, columns: Monday to Sunday
week = np.array([
    [14, 15, 13, 17, 19, 21, 20],
    [18, 16, 15, 15, 14, 17, 22],
])

print("hottest:", week.max())  # hottest: 22
print("weekend:", week[:, 5:].mean())  # weekend: 20.0
print("days above 18:", (week > 18).sum())  # days above 18: 4
print("in Fahrenheit:", (week[0] * 9 / 5 + 32).round())
```

## Common mistakes {#mistakes}

:::mistake[Using and, or]
`(a > 1) and (a < 5)` raises a `ValueError` about an ambiguous truth value. Use `&`, and put each condition in parentheses.
:::

:::mistake[Changing a view by accident]
A function that changes a slice of its parameter also changes the array of the caller. Use `copy()` first.
:::

:::mistake[A loop over the elements]
`for x in array` is slower than a loop over a list. Look for the operation that works on the whole array.
:::

:::mistake[Building an array with append]
Each `np.append` copies everything. Collect in a list and call `np.array` at the end.
:::

## Practice {#practice}

::exercise{slug="py-standardize"}

::exercise{slug="py-predict-view"}

::exercise{slug="py-fix-mask"}

::exercise{slug="py-choose-selection"}

::exercise{slug="py-image-brightness"}

## Check your knowledge {#check}

::knowledge-check
