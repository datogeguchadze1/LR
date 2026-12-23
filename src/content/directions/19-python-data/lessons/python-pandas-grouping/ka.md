---
title: ცხრილების დაჯგუფება და შეერთება
summary: გაყიდვები ქალაქების მიხედვით, თვის საშუალო, მომხმარებლები თავიანთი შეკვეთების გვერდით. დაყოფ ცხრილებს ჯგუფებად და შეაჯამებ, შეაერთებ ორ ცხრილს საერთო სვეტით და ააწყობ pivot ცხრილს.
objectives:
  - ჯგუფების შეჯამება groupby-ითა და agg-ით
  - ცხრილების შეერთება merge-ით და შეერთების სახეობის არჩევა
  - შეჯამების გადალაგება pivot_table-ით
  - ისეთი შეერთების ამოცნობა, რომელიც სტრიქონებს კარგავს ან ამრავლებს
---

## რატომ პასუხობს ჯგუფები კითხვების უმეტესობას {#why}

"რამდენი გავყიდეთ?" იშვიათად არის ნამდვილი კითხვა. ნამდვილია "რამდენი თითო ქალაქში, თითო თვეში, თითო პროდუქტზე?". პასუხი კი ხშირად რამდენიმე ცხრილშია გაფანტული: შეკვეთები აქ, მომხმარებლები იქ. დაჯგუფება და შეერთება ის ორი ხელსაწყოა, რომელიც ნედლ ცხრილებს პასუხებად აქცევს.

:::beginner
`groupby` სტრიქონებს ერთნაირი მნიშვნელობის მქონე ჯგუფებად ყოფს. შემდეგ ირჩევ სვეტსა და გამოთვლას:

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

წაიკითხე წინადადებად: "დააჯგუფე გაყიდვები ქალაქის მიხედვით, აიღე თანხა და შეკრიბე". ქალაქები შედეგის ინდექსად იქცევა.

`sum`-ის ნაცვლად შეგიძლია გამოიყენო `mean`, `max`, `min`, `median` ან `size`, რომელიც სტრიქონებს ითვლის:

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

## ჯგუფის გამოყენების სამი გზა {#agg-transform-filter}

- `agg` თითო ჯგუფზე თითო სტრიქონს იძლევა.
- `transform` თითო მნიშვნელობას იძლევა **თავდაპირველ სტრიქონზე**, ამიტომ შედეგი ცხრილში ახალ სვეტად ჯდება.
- `filter` მთელ ჯგუფებს ტოვებს ან აშორებს.

```python runnable
import pandas as pd

sales = pd.DataFrame({"city": ["T", "B", "T", "K"], "amount": [120, 80, 30, 5]})

groups = sales.groupby("city")["amount"]
sales["share"] = (sales["amount"] / groups.transform("sum")).round(2)
print(sales["share"].tolist())  # [0.8, 1.0, 0.2, 1.0]

large = sales.groupby("city").filter(lambda g: g["amount"].sum() >= 80)
print(large["city"].tolist())  # ['T', 'B', 'T']
```

`apply`-ს ყველაფერი შეუძლია, მაგრამ ყოველი ჯგუფისთვის Python-ის ფუნქციას იძახებს. როცა ჯგუფი ბევრია, ჩაშენებული გამოთვლები გაცილებით სწრაფია.

## გამოტოვებული მნიშვნელობები ჯგუფებში {#group-gaps}

სტრიქონები, რომელთა ჯგუფის მნიშვნელობაც აკლია, შეტყობინების გარეშე გამოიტოვება. `groupby("city", dropna=False)` მათ ცალკე ჯგუფად აქცევს. ჯგუფების ჯამი მთელი ცხრილის ჯამს შეადარე.

## დაცვა გამრავლებული სტრიქონებისგან {#validate}

თუ გასაღები ორივე მხარეს რამდენჯერმე გვხვდება, `merge` ყველა კომბინაციას ქმნის. ორჯერ სამი სტრიქონი ექვსად იქცევა და ყველა ჯამი არასწორია. მიუთითე, რას ელოდები, და pandas შეამოწმებს:

```python runnable
import pandas as pd

orders = pd.DataFrame({"customer": [1, 2], "amount": [10, 20]})
customers = pd.DataFrame({"customer": [1, 1, 2], "name": ["Nino", "Nino B.", "Luka"]})

print(len(orders.merge(customers, on="customer")))  # 3
orders.merge(customers, on="customer", validate="many_to_one")  # error
```
:::

## რამდენიმე გამოთვლა ერთდროულად {#agg}

`agg` ყოველი გამოთვლისთვის სვეტს ქმნის. მარცხნივ ახალი სახელი დგას, მარჯვნივ კი სვეტი და გამოთვლა:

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

`as_index=False` ჯგუფს ჩვეულებრივ სვეტად ტოვებს. რამდენიმე სვეტით დაჯგუფებაც შეიძლება: `groupby(["city", "month"])`.

## ორი ცხრილის შეერთება {#merge}

`merge` შესაბამის სტრიქონებს საერთო სვეტით პოულობს:

```python title="merge.py" runnable
import pandas as pd

orders = pd.DataFrame({"order": [1, 2, 3], "customer": [10, 20, 99], "amount": [40, 15, 25]})
customers = pd.DataFrame({"customer": [10, 20, 30], "name": ["Nino", "Luka", "Ana"]})

inner = orders.merge(customers, on="customer")
print(inner["name"].tolist())  # ['Nino', 'Luka']

left = orders.merge(customers, on="customer", how="left")
print(len(left), left["name"].isna().sum())  # 3 1
```

მესამე შეკვეთა უცნობ მომხმარებელს ეკუთვნის. რა მოუვა მას, შეერთების სახეობა წყვეტს:

| `how`     | რას ტოვებს                                     |
| --------- | ---------------------------------------------- |
| `"inner"` | მხოლოდ სტრიქონებს, რომლებსაც ორივე ცხრილში აქვს წყვილი (ნაგულისხმევი) |
| `"left"`  | მარცხენა ცხრილის ყველა სტრიქონს                |
| `"right"` | მარჯვენა ცხრილის ყველა სტრიქონს                |
| `"outer"` | ორივე ცხრილის ყველა სტრიქონს                   |

სადაც წყვილი არ არსებობს, მნიშვნელობა გამოტოვებულია. თუ სვეტებს სხვადასხვა სახელი ჰქვია, გამოიყენე `left_on` და `right_on`.

ერთნაირი სვეტების მქონე ცხრილები, მაგალითად თითო ფაილი თითო თვეზე, ერთმანეთის ქვეშ `pd.concat([january, february], ignore_index=True)`-ით ლაგდება.

## Pivot ცხრილი {#pivot}

ორი სვეტით შეჯამება ბადის სახით უფრო ადვილად იკითხება: ერთი ქვემოთ, მეორე გვერდზე.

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

`aggfunc`-ის გარეშე `pivot_table` საშუალოს ითვლის. უკანა გზა, განიერი ცხრილიდან გრძელისკენ, არის `melt`.

## დროის მიხედვით {#time}

თარიღების დაჯგუფება თვის, კვირის ან წლის მიხედვით შეიძლება. `dt.to_period("M")` თარიღს თავის თვედ აქცევს:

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

:::note[თუ JavaScript იცი]
- `groupby` და მის შემდეგ `sum` ცვლის `Object.groupBy`-ს და თითო ჯგუფის `reduce`-ს.
- `merge` აკეთებს იმას, რასაც სხვა შემთხვევაში საძიებო ცხრილად გამოყენებული `Map`-ით ააწყობდი.
- თუ SQL იცი: `groupby` არის `GROUP BY`, `merge` არის `JOIN`, `agg`-ის შემდეგ გაფილტვრა კი `HAVING`.
:::

## რეალურ პროგრამაში {#uses}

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

`idxmax` უდიდესი მნიშვნელობის წარწერას იძლევა, აქ ყველაზე ძლიერ კატეგორიას. `assert` უზრუნველყოფს, რომ შეერთებამ სტრიქონები არც დაკარგა და არც გაამრავლა.

## ხშირი შეცდომები {#mistakes}

:::mistake[სტრიქონების დაკარგვა შეერთებისას]
ნაგულისხმევი `inner`-ია. უცნობი მომხმარებლის შეკვეთები შეტყობინების გარეშე ქრება. გამოიყენე `how="left"` და გამოტოვებული მნიშვნელობები დათვალე.
:::

:::mistake[საშუალოების საშუალო]
ქალაქების საშუალოების საშუალო საერთო საშუალო არ არის, თუ ქალაქებს შეკვეთების სხვადასხვა რაოდენობა აქვს. თავდაპირველი სტრიქონებიდან იანგარიშე.
:::

:::mistake[სხვადასხვა ტიპის გასაღებები]
თუ ნომერი ერთ ცხრილში `int`-ია, მეორეში კი ტექსტი, `merge` შეცდომას იწვევს ან ვერაფერს პოულობს. ჯერ ერთ-ერთი `astype`-ით გარდაქმენი.
:::

:::mistake[ჯგუფის სვეტის ძებნა]
`groupby("city")`-ის შემდეგ `city` ინდექსია, ამიტომ `report["city"]` `KeyError`-ს იწვევს. გამოიყენე `as_index=False` ან `reset_index()`.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-sales-by-city"}

::exercise{slug="py-predict-merge"}

::exercise{slug="py-fix-lost-orders"}

::exercise{slug="py-choose-group-tool"}

::exercise{slug="py-best-customers"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
