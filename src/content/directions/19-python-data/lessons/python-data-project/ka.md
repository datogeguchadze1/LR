---
title: "პროექტი: კაფის გაყიდვების ანალიზი"
summary: მოუწესრიგებელი ფაილიდან პასუხამდე, რომლის მიხედვითაც ვიღაც იმოქმედებს. ჩაატარებ სრულ ანალიზს, კითხვიდან გასუფთავების, შემოწმებისა და შეჯამების გავლით მოკლე ანგარიშამდე, და პროგრამას ისე ააწყობ, რომ ყოველთვე გაიმეორო.
objectives:
  - ბუნდოვანი კითხვის ისეთ კითხვებად ქცევა, რომლებსაც რიცხვი უპასუხებს
  - ანალიზის აწყობა პატარა ფუნქციებით, რომელთა შემოწმებაც შეიძლება
  - შედეგების შემოწმება, სანამ დაიჯერებ
  - აღმოჩენების გულწრფელად და მარტივი სიტყვებით გადმოცემა
---

## რატომ პროექტი {#why}

ხელსაწყოები ცალ-ცალკე უკვე იცი. პრაქტიკაში სირთულე მათ შორის იმალება: რა არის კითხვა, რომელ მონაცემს შეიძლება ვენდოთ და რას ნიშნავს რიცხვი სინამდვილეში? ეს გაკვეთილი ერთ ანალიზს თავიდან ბოლომდე მიჰყვება.

:::beginner
ორფილიალიანი კაფე კითხულობს: "**გავხსნათ თუ არა შაბათ-კვირას უფრო ადრე?**" არსებობს სალაროდან გამოტანილი ფაილი. კარგია, თუ ფიქსირებულ თანმიმდევრობას დაიცავ:

1. **იკითხე.** ზუსტად რისი ცოდნა გვინდა და რომელი რიცხვი გვიპასუხებდა?
2. **დაათვალიერე.** რა არის მონაცემებში და რა აკლია?
3. **გაასუფთავე.** გამოასწორე ან მოაშორე და დათვალე, რა მოაშორე.
4. **შეაჯამე.** დააჯგუფე და შეადარე.
5. **შეამოწმე.** შეიძლება თუ არა შედეგი სწორი იყოს?
6. **მოჰყევი.** ერთი წინადადება პასუხით, შემდეგ რიცხვები.

ზემოთ დასმული კითხვის გაზომვა ასე შეიძლება: "რამდენს შოულობს თითოეული ფილიალი სამუშაო დღის პირველ საათში კვირის დღეებში და შაბათ-კვირას?" ჯერ მონაცემებს შევხედოთ:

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

ცხრა სტრიქონში ოთხი პრობლემაა: გამოტოვებული თანხა, ფილიალის ორი მართლწერა, ორჯერ შეყვანილი ქვითარი და უარყოფითი თანხა.
:::

:::deep

## ნედლი მონაცემები ნედლად რჩება {#raw}

სამი რამ ცალ-ცალკე შეინახე: უცვლელი ფაილი, პროგრამა და შედეგები. ვისაც პირველი ორი აქვს, მესამეს თავიდან მიიღებს. ფაილში ხელით შეტანილი ცვლილება არც მეორდება და ვერც ვერავინ ამოწმებს. პროგრამა ვერსიების კონტროლში მოათავსე. შეიძლება თუ არა იქ მონაცემების მოთავსებაც, იმაზეა დამოკიდებული, შეიცავს თუ არა ისინი პირად ინფორმაციას.

## განუსაზღვრელობა {#uncertainty}

როცა დღეები ცოტაა, შემთხვევითობის გავლენა ძლიერია. მისი შეფასების ერთ-ერთი გზაა **bootstrap**: დღეები ბევრჯერ, შემთხვევით და გამეორებებით ამოირჩიე და ნახე, რამდენად მერყეობს საშუალო.

```python runnable
import numpy as np

mornings = np.array([22, 31, 27, 18, 40, 25, 29, 33])
rng = np.random.default_rng(seed=3)

samples = rng.choice(mornings, size=(10_000, mornings.size))
low, high = np.percentile(samples.mean(axis=1), [2.5, 97.5])

print(mornings.mean())  # 28.125
print(low < mornings.mean() < high, high - low > 5)  # True True
```

თუ ორი ჯგუფის შუალედები დიდწილად იკვეთება, განსხვავება შეიძლება შემთხვევითი იყოს. ანგარიშში ეს თქვი.

## კავშირი მიზეზი არ არის {#causation}

დავუშვათ, მეტი გაყიდვა მზიან დილებში იყო. მაშინ წვიმიან დღეებში ადრე გახსნა არაფერს მოგვცემდა. მონაცემები, რომლებიც მხოლოდ დაკვირვებით შეგროვდა, აჩვენებს, რა ხდება ერთად. მიზეზს უფრო უახლოვდება ექსპერიმენტი: მაგალითად, ოთხი კვირით მხოლოდ ერთი ფილიალი გახსენი ადრე, მეორე კი არა.
:::

## გასუფთავება ფუნქციად {#clean}

ყოველი გადაწყვეტილება ერთ ხაზად იქცევა, მიზეზს კი კომენტარი ხსნის. ფუნქცია ცხრილს და მოშორებული სტრიქონების აღრიცხვას აბრუნებს:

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

## სწორი რიცხვის მომზადება {#features}

კითხვა პირველ საათსა და შაბათ-კვირას ეხება. ორივე დროშია ჩაწერილი:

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

`dayofweek` ორშაბათიდან ითვლის, რომელიც 0-ია, ამიტომ 5 და 6 შაბათი და კვირაა.

ახლა კი ხაფანგი: საშუალო **თითო ქვითარზე** კითხვას არ პასუხობს. ჩვენ **თითო დღის** შემოსავალი გვინდა. ამიტომ ჯერ ყოველი დღე შეკრიბე და შემდეგ დღეების საშუალო გამოთვალე:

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

ბოლო ორი ხაზი სხვადასხვა კითხვას პასუხობს. ჩვენი მხოლოდ მეორეა. კიდევ ერთი დეტალი: დღე, რომელსაც დილით არცერთი ქვითარი არ აქვს, საერთოდ არ ჩანს, არადა 0-ად უნდა ჩაითვალოს.

## შემოწმება, სანამ დაიჯერებ {#check-results}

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

ერთი რიცხვი რამდენიმე სტრიქონიდან ხელითაც გამოთვალე. და ჰკითხე ადამიანს, რომელიც საქმეს იცნობს, დამაჯერებელია თუ არა შედეგი.

## ჩვენება {#charts}

შედარებისთვის სვეტოვანი დიაგრამა გამოდგება, დროში ცვლილებისთვის კი ხაზოვანი. შენს კომპიუტერზე ორივეს pandas matplotlib-ით ხატავს:

```python title="chart.py"
import matplotlib.pyplot as plt

axes = report.unstack("weekend").plot.bar(rot=0)
axes.set_ylabel("Income 8 to 9 a.m. per day (GEL)")
axes.legend(["weekday", "weekend"])
plt.savefig("morning.png", dpi=150, bbox_inches="tight")
```

სვეტოვანი დიაგრამის ღერძი 0-დან დაიწყე და ერთეული დააწერე.

:::note[თუ JavaScript იცი]
- ბევრი მონაცემებს notebook-ში იკვლევს: Jupyter კოდს პატარა უჯრებად უშვებს და მათ შორის ცხრილებსა და დიაგრამებს აჩვენებს. როცა ანალიზი დასრულდება, ის ფუნქციებიან ჩვეულებრივ ფაილებში გადაიტანე.
- შედეგის ვებგვერდზე საჩვენებლად ჩაწერე ის JSON-ად, `report.to_json(orient="records")`, და იქ დახატე.
:::

## რეალურ პროგრამაში {#uses}

მთელი ანალიზი ფუნქციაა ნედლი მონაცემებიდან ტექსტამდე. მომავალ თვეში ის ახალი ფაილით გაეშვება:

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

კარგი დასკვნა პასუხს, სიდიდესა და საზღვრებს ასახელებს: "ვაკეში პირველი საათი შაბათ-კვირას დაახლოებით 4 ლარით მეტს შემოიტანს, საბურთალოზე კი თითქმის არაფრით მეტს. მონაცემები მხოლოდ სამ დღეს მოიცავს, ამიტომ გადაწყვეტილებამდე ოთხკვირიან ცდას გირჩევთ."

## ხშირი შეცდომები {#mistakes}

:::mistake[დაწყება კითხვის გარეშე]
ვინც მონაცემებს მხოლოდ "ათვალიერებს", ას რიცხვს პოულობს და არცერთ პასუხს. ჯერ კითხვა ჩაწერე და ის რიცხვი, რომელიც მას უპასუხებდა.
:::

:::mistake[არასწორი ერთეულის საშუალო]
თითო ქვითარი, თითო დღე და თითო მომხმარებელი სხვადასხვა საშუალოს იძლევა. ანგარიშში თქვი, რომელია.
:::

:::mistake[მოშორებული მონაცემების დამალვა]
თუ სტრიქონების მესამედი გამოუსადეგარი იყო, მკითხველმა ეს უნდა იცოდეს. თქვი, რამდენი და რატომ.
:::

:::mistake[ძებნა, სანამ რამე არ დაემთხვევა]
ვინც ოც ჯგუფს ადარებს, თვალშისაცემ განსხვავებას შემთხვევითაც იპოვის. აღმოჩენა ახალ მონაცემებზე შეამოწმე.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-project-clean"}

::exercise{slug="py-project-question"}

::exercise{slug="py-project-fix-average"}

::exercise{slug="py-project-predict-check"}

::exercise{slug="py-project-summary"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
