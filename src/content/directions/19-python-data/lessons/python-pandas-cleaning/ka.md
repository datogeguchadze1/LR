---
title: მონაცემების გასუფთავება pandas-ით
summary: რეალურ მონაცემებში გამოტოვებული მნიშვნელობები, გამეორებები, ტექსტად ჩაწერილი ფასები და ერთი ქალაქის სამი მართლწერაა. იპოვი ამ პრობლემებს, ნაბიჯ-ნაბიჯ გამოასწორებ და ბოლოს შეამოწმებ, შეიძლება თუ არა ცხრილის ნდობა.
objectives:
  - გამოტოვებული მნიშვნელობების პოვნა და დამუშავება
  - ტექსტის რიცხვებად და თარიღებად უსაფრთხოდ გარდაქმნა
  - ტექსტების გაერთგვაროვნება და გამეორებების მოშორება
  - გასუფთავებული ცხრილის შემოწმება
---

## რატომ მოდის გასუფთავება პირველი {#why}

არასწორი მნიშვნელობების საშუალო არასწორია და ამაზე არაფერი გაფრთხილებს. "Tbilisi" და "tbilisi " ორ ქალაქად ითვლება, ორჯერ შეყვანილი შეკვეთა კი ორჯერ. ვინც მონაცემებთან მუშაობს, გასუფთავებას ხშირად მეტ დროს უთმობს, ვიდრე თავად ანალიზს.

:::beginner
ჯერ გამოტოვებული მნიშვნელობები მოძებნე. pandas მათ `NaN`-ად აჩვენებს. `isna` პოულობს, `sum` კი თითოეულ სვეტში ითვლის:

```python title="gaps.py" runnable
import pandas as pd

people = pd.DataFrame({
    "name": ["Nino", "Luka", None, "Ana"],
    "age": [27, None, 45, 19],
})

print(people.isna().sum().to_dict())  # {'name': 1, 'age': 1}
```

ორი მარტივი პასუხი არსებობს. `dropna` არასრულ სტრიქონებს აშორებს, `fillna` კი ცარიელ ადგილებს ავსებს:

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

`subset` ამბობს, რომელი სვეტებია მნიშვნელოვანი. უსახელო ადამიანი აქ გამოუსადეგარია, ასაკის გარეშე კი არა.

რომელი პასუხია სწორი, მნიშვნელობის შინაარსზეა დამოკიდებული. შვილების გამოტოვებული რაოდენობა შეიძლება 0 იყოს, გამოტოვებული ფასი კი ნამდვილად არა.
:::

:::deep

## რატომ აკლია მნიშვნელობა {#missingness}

საშუალოთი შევსება გულისხმობს, რომ მნიშვნელობები შემთხვევით აკლია. თუ მაღალი შემოსავლის მქონე ადამიანები ველს უფრო ხშირად ტოვებენ ცარიელს, საშუალო ძალიან დაბალია და შევსება ამას მალავს. შევსებამდე დაამატე სვეტი, მაგალითად `age_missing`, რომ ეს ინფორმაცია არ დაიკარგოს. `mean`, `sum` და სხვა ფუნქციების უმეტესობა `NaN`-ს თავად გამოტოვებს. ამიტომ ხშირად სჯობს, საერთოდ არაფერი შეავსო.

## რეგულარული გამოსახულებები {#regex}

`str.extract` ტექსტიდან ნაწილებს შაბლონით იღებს, `str.contains` კი შაბლონს ამოწმებს. ყოველი დასახელებული ჯგუფი სვეტად იქცევა:

```python runnable
import pandas as pd

sizes = pd.Series(["250 g", "1.5kg", "unknown"])
parts = sizes.str.extract(r"(?P<amount>[\d.]+)\s*(?P<unit>k?g)")

print(parts["unit"].tolist())  # ['g', 'kg', nan]
grams = parts["amount"].astype(float) * parts["unit"].map({"g": 1, "kg": 1000})
print(grams.tolist())  # [250.0, 1500.0, nan]
```

## გასუფთავება ჯაჭვად {#pipe}

`assign` სვეტებს ამატებს და ახალ ცხრილს აბრუნებს. სხვა მეთოდებთან ერთად მიიღება ჯაჭვი, რომელიც ზემოდან ქვემოთ იკითხება. `pipe` შენს საკუთარ ფუნქციას ჩასვამს. ნედლი მონაცემები ხელუხლებელი რჩება, ყოველი ნაბიჯი კი შესამოწმებლად შეგიძლია დააკომენტარო.
:::

## რიცხვები, რომლებიც ტექსტია {#numbers}

თუ სვეტში ერთი ტექსტი მაინც არის, მისი ყველა მნიშვნელობა ტექსტად იკითხება. მაშინ `"9" > "10"` ჭეშმარიტია, ჯამი კი არ მუშაობს. ჯერ ხელის შემშლელი ნიშნები მოაშორე, შემდეგ გარდაქმენი:

```python title="numbers.py" runnable
import pandas as pd

prices = pd.Series(["12.50 GEL", "1,200", "7", "free"])

cleaned = prices.str.replace("GEL", "").str.replace(",", "").str.strip()
numbers = pd.to_numeric(cleaned, errors="coerce")

print(numbers.tolist())  # [12.5, 1200.0, 7.0, nan]
print(prices[numbers.isna()].tolist())  # ['free']
```

`errors="coerce"` შეცდომის ნაცვლად ყველაფერს, რაც რიცხვი არ არის, `NaN`-ად აქცევს. ყოველთვის ნახე, რა დაიკარგა, როგორც ბოლო ხაზში.

`.str` ტექსტის მეთოდებს მთელ სვეტზე იყენებს. ჩვეულებრივი სტრიქონებიდან მათ უკვე იცნობ: `strip`, `lower`, `title`, `replace`, `startswith`.

## თარიღები {#dates}

`to_datetime` ტექსტს თარიღად გარდაქმნის. ფორმატი მიუთითე, რადგან `03.04.2026` შეიძლება სამ აპრილს ნიშნავდეს ან ოთხ მარტს:

```python title="dates.py" runnable
import pandas as pd

orders = pd.DataFrame({"day": ["03.04.2026", "15.04.2026", "31.02.2026"]})
orders["day"] = pd.to_datetime(orders["day"], format="%d.%m.%Y", errors="coerce")

print(orders["day"].dt.month.tolist())  # [4.0, 4.0, nan]
print(orders["day"].dt.day_name().tolist()[:2])  # ['Friday', 'Wednesday']
print((orders["day"].max() - orders["day"].min()).days)  # 12
print(orders["day"].isna().sum())  # 1
```

31 თებერვალი არ არსებობს და გამოტოვებულ მნიშვნელობად იქცევა. თარიღის ნაწილებს `.dt`-ით სწვდები.

## ერთი და იგივე სხვადასხვა მართლწერით {#texts}

```python title="texts.py" runnable
import pandas as pd

city = pd.Series(["Tbilisi", " tbilisi", "TBILISI ", "Tiflis", "Batumi"])
print(city.nunique())  # 5

city = city.str.strip().str.title().replace({"Tiflis": "Tbilisi"})
print(city.value_counts().to_dict())  # {'Tbilisi': 4, 'Batumi': 1}
```

ჰარებსა და დიდ ასოებს წესი აერთგვაროვნებს, დანარჩენს dictionary. `value_counts` და `unique` სწრაფად აჩვენებს, რომელი მართლწერები გვხვდება.

## გამეორებები {#duplicates}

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

`subset`-ის გარეშე მხოლოდ სრულიად ერთნაირი სტრიქონები ითვლება. გადაწყვიტე, რა ხდის სტრიქონს უნიკალურს და გამეორებებიდან რომელია სწორი. გამეორებების ძებნამდე ტექსტები გააერთგვაროვნე.

:::note[თუ JavaScript იცი]
- `None`-იც და `NaN`-იც გამოტოვებულად ითვლება. `isna()` ორივეს ცნობს, ამიტომ `null`-სა და `undefined`-ს შორის არსებული განსხვავების მსგავსი აქ არ არის.
- `Number("abc")` ჩუმად იძლევა `NaN`-ს. `pd.to_numeric` შეცდომას იწვევს, თუ `coerce` არ მოითხოვე.
- `column.str.strip()` ცვლის `values.map((v) => v.trim())`-ს და გამოტოვებულ მნიშვნელობებს თავად ტოვებს.
- თვეები 1-დან 12-მდე ითვლება და არა 0-დან.
:::

## რეალურ პროგრამაში {#uses}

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

ნედლი მონაცემები არასდროს იცვლება. ბოლოს დაწერილი შემოწმებები ამბობს, რას ეყრდნობი, ბოლო ხაზი კი აჩვენებს, რამდენი სტრიქონი მოშორდა.

## ხშირი შეცდომები {#mistakes}

:::mistake[ყველაფრის 0-ით შევსება]
გამოტოვებული ტემპერატურა, რომელიც 0 გრადუსად იქცა, საშუალოს დაბლა სწევს. შეავსე მხოლოდ იმით, რაც სვეტის შინაარსით სწორია.
:::

:::mistake[ზედმეტის გადაგდება]
`dropna()` `subset`-ის გარეშე ყველა სტრიქონს აშორებს, რომელსაც სადმე რამე აკლია. შეადარე სტრიქონების რაოდენობა მანამდე და შემდეგ.
:::

:::mistake[თარიღების გამოცნობის მინდობა]
თუ დღე და თვე უჩვეულო თანმიმდევრობითაა, არასწორი თარიღები უშეცდომოდ მიიღება. მიუთითე `format`.
:::

:::mistake[თავდაპირველი ფაილის შეცვლა]
ნედლი მონაცემები ხელუხლებლად შეინახე, შედეგი კი ახალ ფაილში ჩაწერე. მაშინ გასუფთავების გამეორება ნებისმიერ დროს შეგეძლება, როცა მასში შეცდომას იპოვი.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-clean-customers"}

::exercise{slug="py-predict-missing"}

::exercise{slug="py-fix-price-column"}

::exercise{slug="py-right-repair"}

::exercise{slug="py-clean-export"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
