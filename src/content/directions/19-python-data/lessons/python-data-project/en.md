---
title: "Project: Analysing a Café's Sales"
summary: From a messy export to an answer somebody can act on. You will carry out a complete analysis, from the question through cleaning, checking and summarising to a short report, and organise the program so that it can be repeated each month.
objectives:
  - Turn a vague question into measurable ones
  - Organise an analysis in small functions that can be tested
  - Check results before you believe them
  - Report findings honestly and in plain words
---

## Why a project {#why}

You know the tools one by one. In practice, the difficulty lies between them: what is the question, which data can be trusted, and what does a number really mean? This lesson follows one analysis from beginning to end.

:::beginner
A café with two branches asks: "**Should we open earlier on weekends?**" There is an export from the cash register. It is good to follow a fixed order:

1. **Ask.** What exactly do we want to know, and which number would answer it?
2. **Look.** What is in the data, and what is missing?
3. **Clean.** Repair or remove, and count what was removed.
4. **Summarise.** Group and compare.
5. **Check.** Can the result be right?
6. **Tell.** One sentence with the answer, then the numbers.

The question above can be made measurable: "How much does each branch take per opening day in the first hour, on weekdays and on weekends?" First, a look at the data:

```python title="look.py" runnable
from io import StringIO

import pandas as pd

EXPORT = """receipt,time,branch,amount
1,2026-05-01 08:10,Vake,12.50
2,2026-05-01 08:40,vake ,8.00
3,2026-05-01 13:05,Saburtalo,15.00
4,2026-05-02 08:05,Vake,22.00
4,2026-05-02 08:05,Vake,22.00
5,2026-05-02 08:20,Saburtalo,-5.00
6,2026-05-02 08:55,Saburtalo,31.00
7,2026-05-03 08:15,Vake,
8,2026-05-03 08:30,Vake,27.50
"""

raw = pd.read_csv(StringIO(EXPORT))

print(raw.shape)  # (9, 4)
print(raw.isna().sum().to_dict())  # {'receipt': 0, 'time': 0, 'branch': 0, 'amount': 1}
print(raw["branch"].unique().tolist())  # ['Vake', 'vake ', 'Saburtalo']
print(raw["receipt"].duplicated().sum(), (raw["amount"] <= 0).sum())  # 1 1
```

Four problems in nine rows: a gap, two spellings of a branch, a receipt entered twice, and a negative amount.
:::

:::deep

## Raw data stays raw {#raw}

Keep three things apart: the unchanged export, the program, and the results. Whoever has the first two can produce the third again. Changes made by hand in a file cannot be repeated, and nobody can check them. Put the program under version control. Whether the data may go there too depends on whether it contains personal details.

## Uncertainty {#uncertainty}

With few days, chance has a strong influence. One way to estimate it is the **bootstrap**: draw days at random with repetition, many times, and look at how much the average varies.

```python runnable
import numpy as np

mornings = np.array([22, 31, 27, 18, 40, 25, 29, 33])
rng = np.random.default_rng(seed=3)

samples = rng.choice(mornings, size=(10_000, mornings.size))
low, high = np.percentile(samples.mean(axis=1), [2.5, 97.5])

print(mornings.mean())  # 28.125
print(low < mornings.mean() < high, high - low > 5)  # True True
```

If the ranges of two groups overlap widely, the difference may be chance. Say so in the report.

## Relation is not cause {#causation}

Suppose the mornings with higher sales are those with sunshine. Opening earlier would then not help on rainy days. Data that was only observed shows what occurs together. An experiment, such as opening one branch earlier for four weeks and not the other, comes closer to the cause.
:::

## Cleaning as a function {#clean}

Every decision becomes one line, and a comment gives the reason. The function returns the table and a record of what was removed:

```python title="clean.py" runnable
# file: cafe.py
import pandas as pd


def clean(raw):
    """Return the usable receipts and the number of rows removed per reason."""
    table = raw.copy()
    table["branch"] = table["branch"].str.strip().str.title()
    table["time"] = pd.to_datetime(table["time"])

    removed = {}
    before = len(table)
    table = table.drop_duplicates(subset="receipt")
    removed["duplicate"] = before - len(table)

    before = len(table)
    table = table.dropna(subset=["amount"])
    removed["no amount"] = before - len(table)

    # Negative amounts are refunds and say nothing about visitors in the morning.
    before = len(table)
    table = table[table["amount"] > 0]
    removed["refund"] = before - len(table)
    return table.reset_index(drop=True), removed


# file: main.py
import pandas as pd
from cafe import clean

raw = pd.DataFrame({
    "receipt": [1, 2, 2, 3, 4],
    "time": ["2026-05-01 08:10"] * 5,
    "branch": ["Vake", "vake ", "vake ", "Saburtalo", "Vake"],
    "amount": [12.5, 8, 8, -5, None],
})

table, removed = clean(raw)
print(table["branch"].tolist())  # ['Vake', 'Vake']
print(removed)  # {'duplicate': 1, 'no amount': 1, 'refund': 1}
```

## Preparing the right number {#features}

The question is about the first hour and about weekends. Both are contained in the time:

```python title="features.py" runnable
import pandas as pd

table = pd.DataFrame({
    "time": pd.to_datetime(["2026-05-01 08:10", "2026-05-02 08:05", "2026-05-02 13:00"]),
    "branch": ["Vake", "Vake", "Vake"],
    "amount": [12.5, 22.0, 9.0],
})

table["day"] = table["time"].dt.date
table["weekend"] = table["time"].dt.dayofweek >= 5
morning = table[table["time"].dt.hour == 8]

print(morning["weekend"].tolist())  # [False, True]
```

`dayofweek` counts from Monday as 0, so 5 and 6 are Saturday and Sunday.

Now a trap: the average **per receipt** does not answer the question. We want the income **per day**. So first add up each day, and then calculate the average of the days:

```python title="per-day.py" runnable
import pandas as pd

morning = pd.DataFrame({
    "branch": ["Vake"] * 5,
    "day": ["Fri", "Fri", "Sat", "Sat", "Sun"],
    "weekend": [False, False, True, True, True],
    "amount": [12.5, 8.0, 22.0, 10.0, 27.5],
})

per_day = morning.groupby(["branch", "weekend", "day"], as_index=False)["amount"].sum()
result = per_day.groupby(["branch", "weekend"])["amount"].agg(["mean", "size"])

print(result)
print(morning.groupby("weekend")["amount"].mean().round(2).tolist())  # [10.25, 19.83]
print(per_day.groupby("weekend")["amount"].mean().tolist())  # [20.5, 29.75]
```

The two last lines answer different questions. Only the second one is ours. Another subtlety: days without any receipt in the morning do not appear at all and should count as 0.

## Checking before believing {#check-results}

```python title="checks.py" runnable
import pandas as pd

table = pd.DataFrame({
    "branch": ["Vake", "Vake", "Saburtalo"],
    "amount": [12.5, 8.0, 15.0],
})
report = table.groupby("branch")["amount"].sum()

assert report.sum() == table["amount"].sum(), "the groups do not add up to the total"
assert set(table["branch"]) <= {"Vake", "Saburtalo"}, "unknown branch"
assert table["amount"].between(0, 500).all(), "implausible amount"
print("checks passed")  # checks passed
```

Also calculate one number by hand from a few rows. And ask somebody who knows the business whether the result is plausible.

## Showing it {#charts}

For a comparison, a bar chart is suitable, for a development over time a line. On your computer pandas draws both with matplotlib:

```python title="chart.py"
import matplotlib.pyplot as plt

axes = report.unstack("weekend").plot.bar(rot=0)
axes.set_ylabel("Income 8 to 9 a.m. per day (GEL)")
axes.legend(["weekday", "weekend"])
plt.savefig("morning.png", dpi=150, bbox_inches="tight")
```

Let the axis of a bar chart begin at 0, and write the unit on it.

:::note[Coming from JavaScript]
- Many people explore data in a notebook: Jupyter runs code in small cells and shows tables and charts between them. When the analysis is finished, move it to ordinary files with functions.
- To show results on a web page, write them as JSON with `report.to_json(orient="records")` and draw them there.
:::

## In a real program {#uses}

The whole analysis is a function from the raw data to a text. Next month it runs with a new file:

```python title="report.py" runnable
import pandas as pd


def morning_report(table):
    morning = table[table["time"].dt.hour == 8]
    keys = [morning["branch"], morning["time"].dt.dayofweek >= 5, morning["time"].dt.date]
    per_day = morning.groupby(keys)["amount"].sum()
    per_day.index.names = ["branch", "weekend", "day"]
    means = per_day.groupby(["branch", "weekend"]).mean().unstack(fill_value=0)

    lines = []
    for branch, row in means.iterrows():
        change = row[True] - row[False]
        lines.append(f"{branch}: {row[False]:.0f} GEL on weekdays, {row[True]:.0f} on weekends ({change:+.0f})")
    return "\n".join(lines)


table = pd.DataFrame({
    "time": pd.to_datetime([
        "2026-05-01 08:10", "2026-05-01 08:40", "2026-05-02 08:05", "2026-05-03 08:30",
        "2026-05-01 08:20", "2026-05-02 08:55",
    ]),
    "branch": ["Vake"] * 4 + ["Saburtalo"] * 2,
    "amount": [12.5, 8, 22, 28, 30, 31],
})
print(morning_report(table))
```

A good conclusion names the answer, the size and the limits: "In Vake, the first hour brings about 4 GEL more on weekends, in Saburtalo practically nothing more. The data covers only three days, so we recommend a trial of four weeks before deciding."

## Common mistakes {#mistakes}

:::mistake[Starting without a question]
Those who only "look at the data" find a hundred numbers and no answer. Write the question down first, and the number that would answer it.
:::

:::mistake[Averaging the wrong unit]
Per receipt, per day and per customer give different averages. Say in the report which one it is.
:::

:::mistake[Keeping silent about removed data]
If a third of the rows was unusable, the reader must know. State how many and why.
:::

:::mistake[Searching until something fits]
Whoever compares twenty groups will find a striking difference by chance. Test a finding on new data.
:::

## Practice {#practice}

::exercise{slug="py-project-clean"}

::exercise{slug="py-project-question"}

::exercise{slug="py-project-fix-average"}

::exercise{slug="py-project-predict-check"}

::exercise{slug="py-project-summary"}

## Check your knowledge {#check}

::knowledge-check
