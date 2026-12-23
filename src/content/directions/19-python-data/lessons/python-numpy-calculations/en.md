---
title: Calculating with NumPy
summary: Averages per row, differences to a mean, prices times quantities for a whole table. You will calculate along an axis, combine arrays of different shapes, deal with missing values, and simulate chance.
objectives:
  - Summarise a table along rows or columns with axis
  - Combine arrays of different shapes through broadcasting
  - Handle missing values with nan
  - Use sorting, matrix products and random numbers
---

## Why think in whole tables {#why}

A question such as "how far is each pupil from the average of the class in each subject?" sounds like two nested loops. In NumPy it is one line. Whoever learns to think in rows, columns and shapes writes shorter programs that also run much faster.

:::beginner
Functions such as `sum` and `mean` summarise a whole table. With `axis` they do it for each column or each row:

```python title="axis.py" runnable
import numpy as np

# rows: pupils, columns: maths, history, music
grades = np.array([
    [8, 6, 10],
    [5, 9, 7],
])

print(grades.mean())  # 7.5
print(grades.mean(axis=0))  # [6.5 7.5 8.5]
print(grades.mean(axis=1))  # [8. 7.]
```

`axis=0` moves down through the rows, so one result per **column** remains. `axis=1` moves along the columns, and one result per **row** remains. A way to remember it: the axis you name disappears. From the shape `(2, 3)`, `axis=0` leaves three values, and `axis=1` leaves two.

`argmax` gives the position of the largest value instead of the value itself:

```python title="argmax.py" runnable
import numpy as np

names = np.array(["Nino", "Luka", "Ana"])
points = np.array([14, 21, 17])

best = points.argmax()
print(best, names[best])  # 1 Luka

order = points.argsort()[::-1]
print(names[order])  # ['Luka' 'Ana' 'Nino']
```

`argsort` gives the positions in sorted order, and `[::-1]` reverses them.
:::

:::deep

## The rules of broadcasting {#rules}

NumPy compares the shapes from right to left. Two dimensions fit together if they are equal or one of them is 1. Missing dimensions on the left count as 1. A dimension of size 1 is stretched, without copying any data.

- `(4, 3)` and `(3,)` give `(4, 3)`: the row is applied to every row
- `(4, 3)` and `(4, 1)` give `(4, 3)`: the column is applied to every column
- `(4, 3)` and `(4,)` do not fit, because 3 and 4 differ

`keepdims=True` keeps the summarised axis with size 1, so that the result fits again:

```python runnable
import numpy as np

table = np.array([[1, 3], [10, 30]])
shares = table / table.sum(axis=1, keepdims=True)

print(shares)
print(table.sum(axis=1).shape, table.sum(axis=1, keepdims=True).shape)  # (2,) (2, 1)
```

The dangerous case is a square table: `(3, 3)` and `(3,)` always fit, even if you meant the columns instead of the rows. No error warns you.

## Distances without loops {#distances}

With an additional axis, every element of one array meets every element of the other:

```python runnable
import numpy as np

points = np.array([1, 4, 9])
print(np.abs(points[:, None] - points))
```

The shape `(3, 1)` and the shape `(3,)` give `(3, 3)`. For large data, watch the memory: with 100,000 points, this table would have ten billion entries.

## Precision {#precision}

`float64` keeps about 16 digits. Compare results with `np.isclose` or `np.allclose` and not with `==`. Sums in NumPy add in pairs and are therefore more accurate than a plain loop.
:::

## Arrays of different shapes {#broadcasting}

A single number is applied to all elements. In the same way, NumPy applies a row to every row of a table. This is called **broadcasting**:

```python title="broadcasting.py" runnable
import numpy as np

grades = np.array([
    [8, 6, 10],
    [5, 9, 7],
])
subject_means = grades.mean(axis=0)

print(grades - subject_means)

bonus = np.array([[1], [0]])
print(grades + bonus)
```

In the first calculation, the three averages are subtracted from each row. In the second, `bonus` is a column with one value per pupil: the first gets one point more in each subject.

## Missing values {#nan}

A missing measurement is stored as `np.nan`, "not a number". It is contagious: every calculation with it gives `nan` again. The functions with `nan` in their name skip it:

```python title="nan.py" runnable
import numpy as np

measured = np.array([20.5, np.nan, 22.5])

print(measured.mean())  # nan
print(np.nanmean(measured))  # 21.5
print(np.isnan(measured).sum())  # 1
print(np.nan == np.nan)  # False
```

Because `nan` is not even equal to itself, you must look for it with `np.isnan`.

## Useful calculations {#statistics}

```python title="statistics.py" runnable
import numpy as np

sales = np.array([120, 95, 130, 150, 90, 400])

print(np.median(sales))  # 125.0
print(sales.mean().round(1))  # 164.2
print(np.percentile(sales, [25, 75]))
print(np.cumsum(sales))  # [120 215 345 495 585 985]
print(np.diff(sales))  # [-25  35  20 -60 310]
print(np.unique([3, 1, 3, 2]))  # [1 2 3]
```

One unusual day pulls the mean upwards, while the median hardly notices it. Look at both.

## Products of matrices {#matrices}

`*` multiplies element by element. `@` is the matrix product: each row is multiplied by a column, and the results are added:

```python title="matrix.py" runnable
import numpy as np

# rows: customers, columns: tea, cake
quantities = np.array([[2, 1], [0, 3]])
prices = np.array([3, 7])

print(quantities @ prices)  # [13 21]
```

The first customer pays 2 times 3 plus 1 times 7. The inner sizes must match: `(2, 2)` and `(2,)`.

## Chance {#random}

```python title="simulation.py" runnable
import numpy as np

rng = np.random.default_rng(seed=7)
dice = rng.integers(1, 7, size=(100_000, 2))

seven = (dice.sum(axis=1) == 7).mean()
print(abs(seven - 1 / 6) < 0.01)  # True
```

A hundred thousand throws with two dice: `True` counts as 1, so the average of the mask is the share of sevens. The exact probability is 1/6.

:::note[Coming from JavaScript]
- There is no built-in counterpart to tables of numbers. In JavaScript, you would nest `map` and `reduce`.
- `axis` decides which of the two loops disappears.
- `nan` behaves like `NaN` in JavaScript, including the comparison with itself.
- `Math.random` cannot be given a seed. `default_rng(seed)` makes a simulation repeatable.
:::

## In a real program {#uses}

```python title="shops.py" runnable
import numpy as np

shops = np.array(["Tbilisi", "Batumi", "Kutaisi"])
# rows: shops, columns: quarters
sales = np.array([
    [120, 135, 150, 180],
    [60, 90, 140, 70],
    [50, 55, 52, 58],
])

total = sales.sum(axis=1)
growth = (sales[:, -1] / sales[:, 0] - 1) * 100

for i in total.argsort()[::-1]:
    print(f"{shops[i]:<8}{total[i]:>5}{growth[i]:>+7.0f} %")

strongest = sales.argmax(axis=1) + 1
print("best quarter:", strongest)  # best quarter: [4 3 4]
```

## Common mistakes {#mistakes}

:::mistake[Confusing the axes]
`axis=0` gives one result per column, not per row. When in doubt, print the `shape` of the result.
:::

:::mistake[Shapes that do not fit]
The message `operands could not be broadcast together with shapes (4,3) (4,)` means that a column is needed. Write `values[:, None]`, or use `keepdims=True`.
:::

:::mistake[Searching for nan with ==]
`values == np.nan` is always `False`. Use `np.isnan(values)`.
:::

:::mistake[Confusing * and @]
For two square tables both work without an error but give different results. `*` is the product element by element.
:::

## Practice {#practice}

::exercise{slug="py-grade-report"}

::exercise{slug="py-predict-axis"}

::exercise{slug="py-fix-broadcast"}

::exercise{slug="py-shapes-that-fit"}

::exercise{slug="py-fill-gaps"}

## Check your knowledge {#check}

::knowledge-check
