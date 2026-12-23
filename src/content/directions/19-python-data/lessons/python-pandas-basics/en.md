---
title: First Steps with pandas
summary: pandas works with tables, like a spreadsheet you control with code. You will read a table, look it over, pick rows and columns, calculate new columns, and sort the result.
objectives:
  - Create a DataFrame and read one from CSV
  - Get an overview of an unknown table
  - Select rows and columns with conditions and loc
  - Add calculated columns and sort
---

## Why not a spreadsheet {#why}

A spreadsheet is good for looking at things. But next month the new export arrives, and you repeat all the clicks. A pandas program is run again and does exactly the same. It also copes with a million rows and shows every step that led to a number.

:::beginner
A **DataFrame** is a table with named columns. You can build one from a dictionary with one list per column:

```python title="first-table.py" runnable
import pandas as pd

products = pd.DataFrame({
    "name": ["tea", "coffee", "cake"],
    "price": [3, 5, 7],
    "sold": [40, 65, 20],
})

print(products)
print(products.shape)  # (3, 3)
```

On the left stands the **index**, the labels of the rows. Without other instructions they are 0, 1, 2 and so on.

A single column is a **Series**. You can calculate with it as with a NumPy array:

```python title="column.py" runnable
import pandas as pd

products = pd.DataFrame({"name": ["tea", "coffee", "cake"], "price": [3, 5, 7]})

print(products["price"].mean())  # 5.0
print(products["price"].max())  # 7

products["with_tax"] = products["price"] * 1.18
print(products)
```

An assignment to a new name adds a column.
:::

:::deep

## The index is more than a number {#index}

Calculations between two Series match the **labels**, not the positions. Missing partners give `NaN`:

```python runnable
import pandas as pd

may = pd.Series({"tea": 10, "cake": 4})
june = pd.Series({"cake": 6, "tea": 1, "juice": 3})

print((may + june).to_dict())  # {'cake': 10.0, 'juice': nan, 'tea': 11.0}
print(may.add(june, fill_value=0).to_dict())  # {'cake': 10.0, 'juice': 3.0, 'tea': 11.0}
```

This prevents values from being mixed up silently. It surprises when an index is left over from filtering. `reset_index(drop=True)` numbers the rows anew.

## Copy-on-Write {#copy-on-write}

Since pandas 3.0, every selection behaves like a copy. It is only really copied when one of the two is changed. A chained assignment such as `df[df["x"] > 1]["y"] = 0` therefore changes only a temporary object, and never the table. Use one step with `loc`. The warning `SettingWithCopyWarning` in older texts belongs to the past.

## Types of columns {#dtypes}

Each column has one type. Text is stored as `str`, dates as `datetime64`, and a column with whole numbers and a gap becomes `float64`, because `NaN` is a decimal number. The type `Int64` with a capital letter can store gaps in whole numbers. For columns with few different texts, `category` saves much memory.
:::

## Reading a table {#reading}

In real life the data comes from a file. `read_csv` reads one, and also accepts an address on the web or an object that behaves like a file:

```python title="read.py" runnable
from io import StringIO

import pandas as pd

FILE = """name,city,age
Nino,Tbilisi,27
Luka,Batumi,34
Ana,Tbilisi,19
Gio,Kutaisi,45
"""

people = pd.read_csv(StringIO(FILE))

print(people.head(2))
print(people["age"].dtype)  # int64
print(people["city"].value_counts().to_dict())  # {'Tbilisi': 2, 'Batumi': 1, 'Kutaisi': 1}
```

On your computer, you would write `pd.read_csv("people.csv")`. There is also `read_excel` and `read_json`, and `people.to_csv("out.csv", index=False)` writes a table.

Get an overview first:

| Expression               | Shows                                          |
| ------------------------ | ---------------------------------------------- |
| `df.head()`              | the first five rows                            |
| `df.shape`               | the number of rows and columns                 |
| `df.info()`              | columns, types and how many values are filled  |
| `df.describe()`          | mean, minimum, maximum and more                |
| `df["x"].value_counts()` | how often each value occurs                    |

## Selecting {#selecting}

A name in brackets selects one column, a list of names selects several. A condition selects rows:

```python title="select.py" runnable
import pandas as pd

people = pd.DataFrame({
    "name": ["Nino", "Luka", "Ana", "Gio"],
    "city": ["Tbilisi", "Batumi", "Tbilisi", "Kutaisi"],
    "age": [27, 34, 19, 45],
})

print(people[["name", "age"]].shape)  # (4, 2)

adults = people[people["age"] > 25]
print(adults["name"].tolist())  # ['Nino', 'Luka', 'Gio']

both = people[(people["age"] > 20) & (people["city"] == "Tbilisi")]
print(both["name"].tolist())  # ['Nino']

print(people[people["city"].isin(["Batumi", "Kutaisi"])]["name"].tolist())  # ['Luka', 'Gio']
```

As in NumPy, conditions are combined with `&` and `|`, each in parentheses.

## Rows and columns at once: loc {#loc}

`loc[rows, columns]` works with labels and conditions, and `iloc` with positions. `loc` is also the right way to change certain cells:

```python title="loc.py" runnable
import pandas as pd

products = pd.DataFrame(
    {"price": [3, 5, 7], "stock": [0, 12, 4]},
    index=["tea", "coffee", "cake"],
)

print(products.loc["coffee", "price"])  # 5
print(products.iloc[0]["price"])  # 3
print(products.loc[products["stock"] > 0, "price"].tolist())  # [5, 7]

products.loc[products["stock"] == 0, "price"] = 2
print(products["price"].tolist())  # [2, 5, 7]
```

Note that a slice with labels includes its end: `products.loc["tea":"coffee"]` gives two rows.

## Sorting {#sorting}

```python title="sort.py" runnable
import pandas as pd

people = pd.DataFrame({"name": ["Nino", "Luka", "Ana"], "points": [14, 21, 14]})

ranking = people.sort_values(["points", "name"], ascending=[False, True])
print(ranking["name"].tolist())  # ['Luka', 'Ana', 'Nino']
print(people.nlargest(1, "points")["name"].tolist())  # ['Luka']
```

`sort_values` returns a new table. The old one keeps its order.

:::note[Coming from JavaScript]
- A DataFrame resembles an array of objects, but it is stored by columns, and each column has one type.
- `people[people["age"] > 25]` corresponds to `people.filter((p) => p.age > 25)`.
- `df["b"] = df["a"] * 2` replaces a `map` over all rows.
- In a notebook such as Jupyter, tables are displayed nicely, and many people work with pandas there.
:::

## In a real program {#uses}

```python title="sales.py" runnable
from io import StringIO

import pandas as pd

EXPORT = """product,price,quantity
tea,3,40
coffee,5,65
cake,7,20
juice,4,5
"""

sales = pd.read_csv(StringIO(EXPORT))
sales["income"] = sales["price"] * sales["quantity"]
sales["share"] = (sales["income"] / sales["income"].sum() * 100).round(1)

top = sales.sort_values("income", ascending=False).head(3)
print(top[["product", "income", "share"]].to_string(index=False))
```

## Common mistakes {#mistakes}

:::mistake[Two brackets for a change]
`df[df["stock"] == 0]["price"] = 2` changes a temporary copy, and the table stays as it was. Write `df.loc[condition, "price"] = 2`.
:::

:::mistake[Forgetting the inner brackets]
`df["name", "age"]` raises a `KeyError`. For several columns, a list is needed: `df[["name", "age"]]`.
:::

:::mistake[Expecting changes in place]
`df.sort_values("age")` alone has no effect on `df`. Store the result: `df = df.sort_values("age")`.
:::

:::mistake[Looping over rows]
`for _, row in df.iterrows()` is slow and rarely necessary. Calculate with whole columns.
:::

## Practice {#practice}

::exercise{slug="py-expensive-products"}

::exercise{slug="py-predict-dataframe"}

::exercise{slug="py-fix-chained-assignment"}

::exercise{slug="py-fill-selection"}

::exercise{slug="py-low-stock"}

## Check your knowledge {#check}

::knowledge-check
