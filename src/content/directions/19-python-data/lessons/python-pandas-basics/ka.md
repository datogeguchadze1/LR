---
title: პირველი ნაბიჯები pandas-ით
summary: pandas ცხრილებთან მუშაობს, როგორც ელექტრონული ცხრილი, რომელსაც კოდით მართავ. წაიკითხავ ცხრილს, გადახედავ მას, ამოარჩევ სტრიქონებსა და სვეტებს, გამოთვლი ახალ სვეტებს და შედეგს დაახარისხებ.
objectives:
  - DataFrame-ის შექმნა და CSV-დან წაკითხვა
  - უცნობი ცხრილის მიმოხილვა
  - სტრიქონებისა და სვეტების ამორჩევა პირობებითა და loc-ით
  - გამოთვლილი სვეტების დამატება და დახარისხება
---

## რატომ არა ელექტრონული ცხრილი {#why}

ელექტრონული ცხრილი დასათვალიერებლად კარგია. მაგრამ მომავალ თვეში ახალი ფაილი მოვა და ყველა დაჭერას გაიმეორებ. pandas-ის პროგრამას ხელახლა უშვებ და ზუსტად იმავეს აკეთებს. ის მილიონ სტრიქონსაც უმკლავდება და აჩვენებს ყოველ ნაბიჯს, რომლითაც რიცხვი მიიღე.

:::beginner
**DataFrame** სახელიანი სვეტების მქონე ცხრილია. მისი აწყობა dictionary-დან შეგიძლია, სადაც თითო სვეტს თითო სია აქვს:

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

მარცხნივ **ინდექსია**, ანუ სტრიქონების წარწერები. თუ სხვა რამეს არ მიუთითებ, ისინი 0, 1, 2 და ასე შემდეგაა.

ერთი სვეტი **Series**-ია. მასთან ისე შეგიძლია იანგარიშო, როგორც NumPy მასივთან:

```python title="column.py" runnable
import pandas as pd

products = pd.DataFrame({"name": ["tea", "coffee", "cake"], "price": [3, 5, 7]})

print(products["price"].mean())  # 5.0
print(products["price"].max())  # 7

products["with_tax"] = products["price"] * 1.18
print(products)
```

ახალი სახელისთვის მინიჭება სვეტს ამატებს.
:::

:::deep

## ინდექსი რიცხვზე მეტია {#index}

ორი Series-ის გამოთვლისას **წარწერები** ემთხვევა ერთმანეთს და არა პოზიციები. თუ წყვილი აკლია, შედეგი `NaN`-ია:

```python runnable
import pandas as pd

may = pd.Series({"tea": 10, "cake": 4})
june = pd.Series({"cake": 6, "tea": 1, "juice": 3})

print((may + june).to_dict())  # {'cake': 10.0, 'juice': nan, 'tea': 11.0}
print(may.add(june, fill_value=0).to_dict())  # {'cake': 10.0, 'juice': 3.0, 'tea': 11.0}
```

ეს მნიშვნელობების ჩუმად არევას გვარიდებს. მოულოდნელია, როცა ინდექსი გაფილტვრის შემდეგ არის დარჩენილი. `reset_index(drop=True)` სტრიქონებს თავიდან ნომრავს.

## Copy-on-Write {#copy-on-write}

pandas 3.0-დან ყოველი ამორჩევა ასლივით იქცევა. ნამდვილად კი მხოლოდ მაშინ კოპირდება, როცა ორიდან ერთ-ერთი იცვლება. ამიტომ ჯაჭვური მინიჭება, მაგალითად `df[df["x"] > 1]["y"] = 0`, მხოლოდ დროებით ობიექტს ცვლის და ცხრილს არასდროს. გამოიყენე ერთი ნაბიჯი `loc`-ით. გაფრთხილება `SettingWithCopyWarning`, რომელსაც ძველ ტექსტებში შეხვდები, წარსულს ეკუთვნის.

## სვეტების ტიპები {#dtypes}

ყოველ სვეტს ერთი ტიპი აქვს. ტექსტი ინახება როგორც `str`, თარიღი როგორც `datetime64`, მთელი რიცხვების სვეტი კი, რომელსაც მნიშვნელობა აკლია, `float64` ხდება, რადგან `NaN` ათწილადია. დიდი ასოთი დაწერილ ტიპს `Int64` მთელ რიცხვებშიც შეუძლია გამოტოვებული მნიშვნელობის შენახვა. სვეტებში, სადაც ცოტა განსხვავებული ტექსტია, `category` ბევრ მეხსიერებას ზოგავს.
:::

## ცხრილის წაკითხვა {#reading}

რეალურად მონაცემები ფაილიდან მოდის. მას `read_csv` კითხულობს, რომელიც ვებმისამართსაც იღებს და ფაილის მსგავს ობიექტსაც:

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

შენს კომპიუტერზე დაწერდი `pd.read_csv("people.csv")`-ს. არსებობს `read_excel` და `read_json`-იც, ცხრილს კი `people.to_csv("out.csv", index=False)` წერს.

ჯერ ცხრილს გადახედე:

| გამოსახულება             | რას აჩვენებს                                   |
| ------------------------ | ---------------------------------------------- |
| `df.head()`              | პირველ ხუთ სტრიქონს                            |
| `df.shape`               | სტრიქონებისა და სვეტების რაოდენობას            |
| `df.info()`              | სვეტებს, ტიპებს და შევსებული მნიშვნელობების რაოდენობას |
| `df.describe()`          | საშუალოს, მინიმუმს, მაქსიმუმს და სხვას         |
| `df["x"].value_counts()` | რამდენჯერ გვხვდება თითოეული მნიშვნელობა        |

## ამორჩევა {#selecting}

ფრჩხილებში ჩაწერილი სახელი ერთ სვეტს ირჩევს, სახელების სია რამდენიმეს. პირობა კი სტრიქონებს ირჩევს:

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

როგორც NumPy-ში, პირობები `&`-ითა და `|`-ით ერთიანდება, თითოეული ფრჩხილებში.

## სტრიქონები და სვეტები ერთად: loc {#loc}

`loc[rows, columns]` წარწერებითა და პირობებით მუშაობს, `iloc` კი პოზიციებით. გარკვეული უჯრების შეცვლის სწორი გზაც `loc`-ია:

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

გაითვალისწინე, რომ წარწერებიანი slice ბოლოს მოიცავს: `products.loc["tea":"coffee"]` ორ სტრიქონს იძლევა.

## დახარისხება {#sorting}

```python title="sort.py" runnable
import pandas as pd

people = pd.DataFrame({"name": ["Nino", "Luka", "Ana"], "points": [14, 21, 14]})

ranking = people.sort_values(["points", "name"], ascending=[False, True])
print(ranking["name"].tolist())  # ['Luka', 'Ana', 'Nino']
print(people.nlargest(1, "points")["name"].tolist())  # ['Luka']
```

`sort_values` ახალ ცხრილს აბრუნებს. ძველი თავის თანმიმდევრობას ინარჩუნებს.

:::note[თუ JavaScript იცი]
- DataFrame ობიექტების მასივს ჰგავს, მაგრამ სვეტებად ინახება და ყოველ სვეტს ერთი ტიპი აქვს.
- `people[people["age"] > 25]` შეესაბამება `people.filter((p) => p.age > 25)`-ს.
- `df["b"] = df["a"] * 2` ყველა სტრიქონზე გაშვებულ `map`-ს ცვლის.
- Jupyter-ის მსგავს notebook-ში ცხრილები ლამაზად ჩანს და pandas-ით ბევრი სწორედ იქ მუშაობს.
:::

## რეალურ პროგრამაში {#uses}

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

## ხშირი შეცდომები {#mistakes}

:::mistake[ორი ფრჩხილი შეცვლისას]
`df[df["stock"] == 0]["price"] = 2` დროებით ასლს ცვლის და ცხრილი უცვლელი რჩება. დაწერე `df.loc[condition, "price"] = 2`.
:::

:::mistake[შიდა ფრჩხილების დავიწყება]
`df["name", "age"]` `KeyError`-ს იწვევს. რამდენიმე სვეტს სია სჭირდება: `df[["name", "age"]]`.
:::

:::mistake[ადგილზე შეცვლის მოლოდინი]
მხოლოდ `df.sort_values("age")` `df`-ზე არ მოქმედებს. შეინახე შედეგი: `df = df.sort_values("age")`.
:::

:::mistake[ციკლი სტრიქონებზე]
`for _, row in df.iterrows()` ნელია და იშვიათად არის საჭირო. იანგარიშე მთელი სვეტებით.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-expensive-products"}

::exercise{slug="py-predict-dataframe"}

::exercise{slug="py-fix-chained-assignment"}

::exercise{slug="py-fill-selection"}

::exercise{slug="py-low-stock"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
