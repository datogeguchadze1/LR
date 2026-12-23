---
title: Grouping and Joining Tables
summary: Sales per city, the average per month, customers next to their orders. You will split tables into groups and summarise them, join two tables through a common column, and build a pivot table.
objectives:
  - Summarise groups with groupby and agg
  - Join tables with merge and choose the kind of join
  - Rearrange a summary with pivot_table
  - Recognise joins that lose or multiply rows
---

## Why groups answer most questions {#why}

"How much did we sell?" is rarely the real question. It is "how much per city, per month, per product?". And the answer is often spread over several tables: orders here, customers there. Grouping and joining are the two tools that turn raw tables into answers.

:::beginner
`groupby` divides the rows into groups with the same value. After that you choose a column and a calculation:

```python title="groups.py" runnable
import pandas as pd

sales = pd.DataFrame({
    "city": ["Tbilisi", "Batumi", "Tbilisi", "Batumi"],
    "amount": [120, 80, 30, 20],
})

totals = sales.groupby("city")["amount"].sum()
print(totals.to_dict())  # {'Batumi': 100, 'Tbilisi': 150}
print(totals["Tbilisi"])  # 150
```

Read it as a sentence: "group the sales by city, take the amount, and add it up". The cities become the index of the result.

In place of `sum` you can use `mean`, `max`, `min`, `median` or `size`, which counts the rows:

```python title="count.py" runnable
import pandas as pd

sales = pd.DataFrame({
    "city": ["Tbilisi", "Batumi", "Tbilisi"],
    "amount": [120, 80, 30],
})

print(sales.groupby("city").size().to_dict())  # {'Batumi': 1, 'Tbilisi': 2}
print(sales.groupby("city")["amount"].mean().to_dict())  # {'Batumi': 80.0, 'Tbilisi': 75.0}
```
:::

:::deep

## Three ways to use a group {#agg-transform-filter}

- `agg` gives one row per group.
- `transform` gives one value per **original row**, so the result fits into the table as a new column.
- `filter` keeps or removes whole groups.

```python runnable
import pandas as pd

sales = pd.DataFrame({"city": ["T", "B", "T", "K"], "amount": [120, 80, 30, 5]})

groups = sales.groupby("city")["amount"]
sales["share"] = (sales["amount"] / groups.transform("sum")).round(2)
print(sales["share"].tolist())  # [0.8, 1.0, 0.2, 1.0]

large = sales.groupby("city").filter(lambda g: g["amount"].sum() >= 80)
print(large["city"].tolist())  # ['T', 'B', 'T']
```

`apply` can do everything but calls a Python function for each group. With many groups, the built-in calculations are far faster.

## Gaps in groups {#group-gaps}

Rows whose group value is missing are left out without a message. `groupby("city", dropna=False)` makes them a group of their own. Compare the sum of the groups with the total sum of the table.

## Protection against multiplied rows {#validate}

If a key occurs several times on both sides, `merge` creates every combination. Two times three rows become six, and all sums are wrong. State what you expect, and pandas checks it:

```python runnable
import pandas as pd

orders = pd.DataFrame({"customer": [1, 2], "amount": [10, 20]})
customers = pd.DataFrame({"customer": [1, 1, 2], "name": ["Nino", "Nino B.", "Luka"]})

print(len(orders.merge(customers, on="customer")))  # 3
orders.merge(customers, on="customer", validate="many_to_one")  # error
```
:::

## Several calculations at once {#agg}

`agg` creates a column for each calculation. On the left stands the new name, on the right the column and the calculation:

```python title="agg.py" runnable
import pandas as pd

sales = pd.DataFrame({
    "city": ["Tbilisi", "Batumi", "Tbilisi", "Batumi"],
    "amount": [120, 80, 30, 20],
})

report = sales.groupby("city", as_index=False).agg(
    orders=("amount", "size"),
    total=("amount", "sum"),
    largest=("amount", "max"),
)
print(report.to_string(index=False))
print(list(report.columns))  # ['city', 'orders', 'total', 'largest']
```

`as_index=False` keeps the group as an ordinary column. You can also group by several columns: `groupby(["city", "month"])`.

## Joining two tables {#merge}

`merge` finds matching rows through a common column:

```python title="merge.py" runnable
import pandas as pd

orders = pd.DataFrame({"order": [1, 2, 3], "customer": [10, 20, 99], "amount": [40, 15, 25]})
customers = pd.DataFrame({"customer": [10, 20, 30], "name": ["Nino", "Luka", "Ana"]})

inner = orders.merge(customers, on="customer")
print(inner["name"].tolist())  # ['Nino', 'Luka']

left = orders.merge(customers, on="customer", how="left")
print(len(left), left["name"].isna().sum())  # 3 1
```

Order 3 belongs to an unknown customer. The kind of join decides what happens to it:

| `how`     | Keeps                                          |
| --------- | ---------------------------------------------- |
| `"inner"` | only rows with a partner in both tables (default) |
| `"left"`  | all rows of the left table                     |
| `"right"` | all rows of the right table                    |
| `"outer"` | all rows of both tables                        |

Where no partner exists, there are gaps. If the columns have different names, use `left_on` and `right_on`.

To put tables with the same columns below each other, such as one file per month, use `pd.concat([january, february], ignore_index=True)`.

## Pivot tables {#pivot}

A summary by two columns is easier to read as a grid: one of them down, the other across.

```python title="pivot.py" runnable
import pandas as pd

sales = pd.DataFrame({
    "city": ["Tbilisi", "Tbilisi", "Batumi", "Batumi", "Tbilisi"],
    "month": ["May", "June", "May", "June", "May"],
    "amount": [100, 150, 60, 90, 20],
})

table = sales.pivot_table(
    index="city", columns="month", values="amount", aggfunc="sum", fill_value=0
)
print(table)
print(table.loc["Tbilisi", "May"])  # 120
```

Without `aggfunc`, `pivot_table` calculates the mean. The way back, from a wide table to a long one, is `melt`.

## Over time {#time}

Dates can be grouped by month, week or year. `dt.to_period("M")` turns a date into its month:

```python title="months.py" runnable
import pandas as pd

sales = pd.DataFrame({
    "day": pd.to_datetime(["2026-05-03", "2026-05-20", "2026-06-01"]),
    "amount": [10, 20, 5],
})

monthly = sales.groupby(sales["day"].dt.to_period("M"))["amount"].sum()
for month, amount in monthly.items():
    print(month, amount)
```

:::note[Coming from JavaScript]
- `groupby` followed by `sum` replaces `Object.groupBy` and a `reduce` for each group.
- `merge` does what you would otherwise build with a `Map` as a lookup table.
- If you know SQL: `groupby` is `GROUP BY`, `merge` is `JOIN`, and a filter after `agg` is `HAVING`.
:::

## In a real program {#uses}

```python title="report.py" runnable
import pandas as pd

orders = pd.DataFrame({
    "product": ["tea", "cake", "tea", "coffee", "cake"],
    "quantity": [2, 1, 5, 3, 4],
})
products = pd.DataFrame({
    "product": ["tea", "coffee", "cake"],
    "category": ["drinks", "drinks", "food"],
    "price": [3, 5, 7],
})

lines = orders.merge(products, on="product", how="left", validate="many_to_one")
assert len(lines) == len(orders)

lines["income"] = lines["quantity"] * lines["price"]
report = lines.groupby("category")["income"].agg(["sum", "mean"]).round(1)
print(report)
print(report["sum"].idxmax())  # drinks
```

`idxmax` gives the label of the largest value, here the strongest category. The `assert` makes sure that the join neither lost nor multiplied rows.

## Common mistakes {#mistakes}

:::mistake[Losing rows in a join]
The default is `inner`. Orders with an unknown customer disappear without a message. Use `how="left"` and count the gaps.
:::

:::mistake[Averaging averages]
The average of the city averages is not the overall average if the cities have different numbers of orders. Calculate from the original rows.
:::

:::mistake[Keys of different types]
If the number is `int` in one table and text in the other, `merge` raises an error or finds nothing. Convert one of them first with `astype`.
:::

:::mistake[Looking for the group column]
After `groupby("city")`, `city` is the index, so `report["city"]` raises a `KeyError`. Use `as_index=False` or `reset_index()`.
:::

## Practice {#practice}

::exercise{slug="py-sales-by-city"}

::exercise{slug="py-predict-merge"}

::exercise{slug="py-fix-lost-orders"}

::exercise{slug="py-choose-group-tool"}

::exercise{slug="py-best-customers"}

## Check your knowledge {#check}

::knowledge-check
