---
title: Cleaning Data with pandas
summary: Real data has gaps, duplicates, prices as text and three spellings of the same city. You will find these problems, repair them step by step, and check at the end that the table can be trusted.
objectives:
  - Find and handle missing values
  - Convert texts to numbers and dates safely
  - Unify texts and remove duplicates
  - Verify a cleaned table
---

## Why cleaning comes first {#why}

An average over wrong values is wrong, and nothing warns you. "Tbilisi" and "tbilisi " count as two cities, and an order that was entered twice counts twice. People who work with data often spend more time on cleaning than on the analysis itself.

:::beginner
First, look for gaps. pandas shows them as `NaN`. `isna` finds them, and `sum` counts them for each column:

```python title="gaps.py" runnable
import pandas as pd

people = pd.DataFrame({
    "name": ["Nino", "Luka", None, "Ana"],
    "age": [27, None, 45, 19],
})

print(people.isna().sum().to_dict())  # {'name': 1, 'age': 1}
```

There are two simple answers. `dropna` removes rows with gaps, and `fillna` fills the gaps:

```python title="fill.py" runnable
import pandas as pd

people = pd.DataFrame({
    "name": ["Nino", "Luka", None, "Ana"],
    "age": [27, None, 45, 19],
})

known = people.dropna(subset=["name"])
print(len(known))  # 3

print(known["age"].fillna(known["age"].median()).tolist())  # [27.0, 23.0, 19.0]
```

`subset` says which columns matter. A person without a name is useless here, but one without an age is not.

Which answer is right depends on the meaning. A missing number of children may be 0, a missing price certainly is not.
:::

:::deep

## Why a value is missing {#missingness}

Filling in the average assumes that values are missing by chance. If people with high incomes leave the field empty more often, the average is too low, and filling hides that. Add a column such as `age_missing` before you fill, so that the information is not lost. `mean`, `sum` and most other functions skip `NaN` by themselves. So it is often better not to fill anything at all.

## Regular expressions {#regex}

`str.extract` takes parts out of a text by a pattern, and `str.contains` tests one. Each named group becomes a column:

```python runnable
import pandas as pd

sizes = pd.Series(["250 g", "1.5kg", "unknown"])
parts = sizes.str.extract(r"(?P<amount>[\d.]+)\s*(?P<unit>k?g)")

print(parts["unit"].tolist())  # ['g', 'kg', nan]
grams = parts["amount"].astype(float) * parts["unit"].map({"g": 1, "kg": 1000})
print(grams.tolist())  # [250.0, 1500.0, nan]
```

## Cleaning as a chain {#pipe}

`assign` adds columns and returns a new table. Together with the other methods, a chain results that can be read from top to bottom. `pipe` inserts a function of your own. The raw data stays untouched, and each step can be commented out for testing.
:::

## Numbers that are texts {#numbers}

If a column contains a single text, all its values are read as text. Then `"9" > "10"` is true, and sums do not work. Remove the disturbing signs first, and convert afterwards:

```python title="numbers.py" runnable
import pandas as pd

prices = pd.Series(["12.50 GEL", "1,200", "7", "free"])

cleaned = prices.str.replace("GEL", "").str.replace(",", "").str.strip()
numbers = pd.to_numeric(cleaned, errors="coerce")

print(numbers.tolist())  # [12.5, 1200.0, 7.0, nan]
print(prices[numbers.isna()].tolist())  # ['free']
```

`errors="coerce"` turns everything that is not a number into `NaN` instead of raising an error. Always look at what was lost in the process, as in the last line.

The accessor `.str` applies text methods to a whole column. You know them from ordinary strings: `strip`, `lower`, `title`, `replace`, `startswith`.

## Dates {#dates}

`to_datetime` converts texts to dates. State the format, because `03.04.2026` can mean the third of April or the fourth of March:

```python title="dates.py" runnable
import pandas as pd

orders = pd.DataFrame({"day": ["03.04.2026", "15.04.2026", "31.02.2026"]})
orders["day"] = pd.to_datetime(orders["day"], format="%d.%m.%Y", errors="coerce")

print(orders["day"].dt.month.tolist())  # [4.0, 4.0, nan]
print(orders["day"].dt.day_name().tolist()[:2])  # ['Friday', 'Wednesday']
print((orders["day"].max() - orders["day"].min()).days)  # 12
print(orders["day"].isna().sum())  # 1
```

31 February does not exist and becomes a gap. With `.dt` you reach the parts of a date.

## The same thing in different spellings {#texts}

```python title="texts.py" runnable
import pandas as pd

city = pd.Series(["Tbilisi", " tbilisi", "TBILISI ", "Tiflis", "Batumi"])
print(city.nunique())  # 5

city = city.str.strip().str.title().replace({"Tiflis": "Tbilisi"})
print(city.value_counts().to_dict())  # {'Tbilisi': 4, 'Batumi': 1}
```

Spaces and capital letters are unified by a rule, the rest by a dictionary. `value_counts` and `unique` quickly show which spellings occur.

## Duplicates {#duplicates}

```python title="duplicates.py" runnable
import pandas as pd

customers = pd.DataFrame({
    "email": ["n@x.ge", "l@x.ge", "n@x.ge"],
    "city": ["Tbilisi", "Batumi", "Rustavi"],
})

print(customers.duplicated().sum())  # 0
print(customers.duplicated(subset="email").sum())  # 1

latest = customers.drop_duplicates(subset="email", keep="last")
print(latest["city"].tolist())  # ['Batumi', 'Rustavi']
```

Without `subset`, only completely identical rows count. Decide what makes a row unique, and which of the duplicates is the right one. Unify the texts before you look for duplicates.

:::note[Coming from JavaScript]
- `None` and `NaN` both count as missing. `isna()` recognises both, so there is no difference as between `null` and `undefined`.
- `Number("abc")` gives `NaN` silently. `pd.to_numeric` raises an error, unless you ask for `coerce`.
- `column.str.strip()` replaces `values.map((v) => v.trim())` and skips the gaps by itself.
- Months count from 1 to 12, not from 0.
:::

## In a real program {#uses}

```python title="clean.py" runnable
from io import StringIO

import pandas as pd

RAW = """order,city,amount,day
1,Tbilisi,120,2026-05-01
2, batumi,80 GEL,2026-05-02
2, batumi,80 GEL,2026-05-02
3,TBILISI,,2026-05-04
4,Kutaisi,x,2026-05-05
"""


def clean(raw):
    table = raw.drop_duplicates(subset="order").copy()
    table["city"] = table["city"].str.strip().str.title()
    amount = table["amount"].str.replace("GEL", "").str.strip()
    table["amount"] = pd.to_numeric(amount, errors="coerce")
    table["day"] = pd.to_datetime(table["day"])
    return table.dropna(subset=["amount"]).reset_index(drop=True)


raw = pd.read_csv(StringIO(RAW))
orders = clean(raw)

assert orders["order"].is_unique
assert (orders["amount"] > 0).all()
print(orders)
print(f"{len(raw) - len(orders)} of {len(raw)} rows removed")  # 3 of 5 rows removed
```

The raw data is never changed. The checks at the end state what you rely on, and the last line makes visible how much was removed.

## Common mistakes {#mistakes}

:::mistake[Filling everything with 0]
A missing temperature of 0 degrees pulls the average down. Fill in only what is true in the meaning of the column.
:::

:::mistake[Throwing away too much]
`dropna()` without `subset` removes each row with a gap anywhere. Compare the number of rows before and after.
:::

:::mistake[Letting pandas guess dates]
With days and months in an unusual order, wrong dates result without an error. State `format`.
:::

:::mistake[Changing the original file]
Keep the raw data as it is, and write the result to a new file. Then you can repeat the cleaning whenever you find a mistake in it.
:::

## Practice {#practice}

::exercise{slug="py-clean-customers"}

::exercise{slug="py-predict-missing"}

::exercise{slug="py-fix-price-column"}

::exercise{slug="py-right-repair"}

::exercise{slug="py-clean-export"}

## Check your knowledge {#check}

::knowledge-check
