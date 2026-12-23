---
title: ფაილები, JSON და CSV
summary: ცვლადები პროგრამის დამთავრებისას ქრება, ფაილები კი რჩება. წაიკითხავ და ჩაწერ ტექსტურ ფაილებს, ნებისმიერ სისტემაზე უსაფრთხოდ იმუშავებ მისამართებთან და მონაცემებს სხვა პროგრამებს JSON-ითა და CSV-ით გაუცვლი.
objectives:
  - ტექსტური ფაილების წაკითხვა და ჩაწერა სწორი კოდირებით
  - მისამართებთან მუშაობა pathlib-ით
  - Python-ის ობიექტების JSON-ად გარდაქმნა და პირიქით
  - CSV ფაილების წაკითხვა და ჩაწერა მოდულით csv
---

## რატომ არის ფაილი მნიშვნელოვანი {#why}

პარამეტრები, შედეგები, Excel-იდან გამოტანილი ცხრილები, ვებ სერვისების პასუხები: თითქმის ყველაფერი, რასთანაც პროგრამა მუშაობს, ფაილიდან მოდის ან ფაილში მიდის. შემთხვევების უმეტესობას სამი ფორმატი ფარავს: ჩვეულებრივი ტექსტი, JSON ჩადგმული მონაცემებისთვის და CSV ცხრილებისთვის.

:::beginner
მოდული `pathlib` ფაილს ან საქაღალდეს ობიექტად წარმოადგენს. პატარა ტექსტური ფაილებისთვის ორი მეთოდი საკმარისია:

```python title="text.py" runnable
from pathlib import Path

file = Path("shopping.txt")
file.write_text("milk\nbread\ntea\n", encoding="utf-8")

print(file.exists())  # True
print(file.read_text(encoding="utf-8").splitlines())  # ['milk', 'bread', 'tea']
```

`write_text` მთელ შიგთავსს ცვლის. ბოლოში რომ დაამატო, ფაილი რეჟიმით `"a"` (append) გახსენი. ხაზ-ხაზ მას ციკლი კითხულობს:

```python title="append.py" runnable
from pathlib import Path

file = Path("log.txt")
file.write_text("start\n", encoding="utf-8")

with file.open("a", encoding="utf-8") as output:
    output.write("saved\n")

with file.open(encoding="utf-8") as lines:
    for number, line in enumerate(lines, start=1):
        print(number, line.strip())
```

ყოველი ხაზი უხილავი `\n`-ით მთავრდება. მას `strip()` აშორებს.

ყოველთვის მიუთითე `encoding="utf-8"`. წინააღმდეგ შემთხვევაში Windows-ზე Python-ის ძველი ვერსიები სხვა კოდირებას იყენებს და ქართული ასოები გაუგებარ სიმბოლოებად იქცევა.
:::

:::deep

## ტექსტი და ბაიტები {#bytes}

ფაილში ბაიტებია. **კოდირება** განსაზღვრავს, რომელი ბაიტები რომელ ასოს აღნიშნავს. ტექსტურ რეჟიმში Python წაკითხვისას თავად შიფრავს. `"rb"` და `"wb"` თავად ბაიტებს გაძლევს, რაც სურათებისა და სხვა ბინარული ფაილებისთვის აუცილებელია:

```python runnable
word = "ჩაი"
data = word.encode("utf-8")

print(len(word), len(data))  # 3 9
print(data.decode("utf-8") == word)  # True
data[:4].decode("utf-8")  # error
```

ქართულ ასოს UTF-8-ში სამი ბაიტი სჭირდება. თუ ბაიტებს ასოს შუაში გაჭრი, `UnicodeDecodeError`-ს მიიღებ. Excel-ის ფაილები ხშირად უხილავი ნიშნით იწყება, რომელსაც `encoding="utf-8-sig"` აშორებს.

## JSON და საკუთარი ტიპები {#json-types}

`json.dumps`-მა იცის dictionary, სია, ტექსტი, რიცხვი, `bool` და `None`. დანარჩენისთვის `default` ასახელებს ფუნქციას, რომელიც მისთვის ნაცნობ რამეს აბრუნებს. უკანა გზა ავტომატური არ არის: თარიღი ტექსტად ბრუნდება.

```python runnable
import json
from datetime import date

text = json.dumps({"day": date(2026, 5, 1)}, default=str)
print(text)  # {"day": "2026-05-01"}
print(date.fromisoformat(json.loads(text)["day"]).year)  # 2026
```

გასაღებები ყოველთვის ტექსტად იქცევა: `{1: "a"}` ხდება `{"1": "a"}`. Tuple-ები კი სიებად ბრუნდება.

## უსაფრთხოება {#safety}

მოდული `pickle` Python-ის თითქმის ნებისმიერ ობიექტს ინახავს, მაგრამ pickle-ის ჩატვირთვამ შეიძლება ნებისმიერი კოდი შეასრულოს. არასდროს გახსნა ის არასანდო წყაროდან. JSON მხოლოდ მონაცემებს შეიცავს.

საშიშია გარედან მოსული სახელიც: `folder / "../../secret.txt"` საქაღალდიდან გადის. ასეთი ფაილის გახსნამდე შეამოწმე `path.resolve().is_relative_to(folder.resolve())`-ით.
:::

## მისამართები {#paths}

ნიშანი `/` მისამართის ნაწილებს აერთებს და ყველა სისტემაზე მუშაობს:

```python title="paths.py" runnable
from pathlib import Path

folder = Path("reports") / "2026"
folder.mkdir(parents=True, exist_ok=True)

for month in ["may", "june"]:
    (folder / f"{month}.txt").write_text(month, encoding="utf-8")

file = folder / "may.txt"
print(file.name, file.stem, file.suffix)  # may.txt may .txt
print(file.parent.name)  # 2026
print(sorted(p.name for p in folder.glob("*.txt")))  # ['june.txt', 'may.txt']
```

`rglob` ყველა ქვესაქაღალდეშიც ეძებს. ფარდობითი მისამართი იმ საქაღალდიდან იწყება, საიდანაც პროგრამა გაუშვეს, და არა სკრიპტის საქაღალდიდან. ამ უკანასკნელს `Path(__file__).parent` გაძლევს.

## JSON {#json}

JSON თითქმის Python-ის კოდს ჰგავს და ნებისმიერად ჩადგმულ dictionary-ებსა და სიებს ინახავს. `dumps` ობიექტს ტექსტად აქცევს, `loads` კი ტექსტს ობიექტად:

```python title="json.py" runnable
import json
from pathlib import Path

user = {"name": "ნინო", "age": 27, "active": True, "phone": None}

text = json.dumps(user, ensure_ascii=False, indent=2)
Path("user.json").write_text(text, encoding="utf-8")
print(text)

loaded = json.loads(Path("user.json").read_text(encoding="utf-8"))
print(loaded == user)  # True
```

`True` ხდება `true`, `None` კი `null`. `ensure_ascii=False` ქართულ ასოებს წაკითხვადს ტოვებს, `indent` კი ტექსტს ხაზებად ყოფს.

არასწორი ტექსტი იწვევს `json.JSONDecodeError`-ს, რომელიც `ValueError`-ის სახეობაა და ადგილს ასახელებს:

```python title="bad-json.py" runnable
import json

try:
    json.loads('{"name": "Nino",}')
except json.JSONDecodeError as error:
    print("line", error.lineno, "column", error.colno)
```

## CSV {#csv}

CSV ფაილი ცხრილია: თითო ხაზი თითო სტრიქონია, მნიშვნელობებს კი მძიმე ყოფს. `DictReader` ყოველ სტრიქონს dictionary-დ იძლევა, რომლის გასაღებებიც პირველი ხაზიდან მოდის:

```python title="csv.py" runnable
import csv
from pathlib import Path

rows = [
    {"product": "tea", "price": 3},
    {"product": "bread, dark", "price": 2.5},
]

with Path("prices.csv").open("w", encoding="utf-8", newline="") as file:
    writer = csv.DictWriter(file, fieldnames=["product", "price"])
    writer.writeheader()
    writer.writerows(rows)

with Path("prices.csv").open(encoding="utf-8", newline="") as file:
    for row in csv.DictReader(file):
        print(row)
```

დააკვირდი მეორე პროდუქტს: მასში მძიმეა, მოდულმა კი ის ბრჭყალებში ჩასვა და სწორად წაიკითხა. `line.split(",")` აქ ვერ იმუშავებდა. ყველა მნიშვნელობა ტექსტად ბრუნდება, ამიტომ თავად გარდაქმენი: `float(row["price"])`.

გახსნისას გადაეცი `newline=""`. წერტილმძიმეებიანი ფაილებისთვის, რომლებსაც Excel ხშირად ქმნის, გამოიყენე `delimiter=";"`.

## რომელი ფორმატი როდის {#choosing}

| ფორმატი | რისთვის გამოდგება                        | მოდული                |
| ------ | ----------------------------------------- | --------------------- |
| ტექსტი | log-ები, ჩანაწერები, თითო მნიშვნელობა ხაზზე | `pathlib`           |
| JSON   | ჩადგმული მონაცემები, ვებ სერვისები        | `json`                |
| CSV    | ცხრილები, Excel-თან გაცვლა                | `csv`, მოგვიანებით `pandas` |
| TOML   | პარამეტრები, რომლებსაც ადამიანი წერს      | `tomllib` (მხოლოდ კითხულობს) |
| SQLite | ბევრი მონაცემი, მათში ძებნა და ცვლილება   | `sqlite3`             |

:::note[თუ JavaScript იცი]
- `json.dumps` და `json.loads` შეესაბამება `JSON.stringify`-სა და `JSON.parse`-ს. `s`-ის გარეშე `json.dump` და `json.load` პირდაპირ გახსნილ ფაილთან მუშაობს.
- მნიშვნელობა, რომელიც JSON-მა არ იცის, მაგალითად თარიღი, `TypeError`-ს იწვევს და ჩუმად არ გარდაიქმნება და არც გამოიტოვება.
- ფაილის წაკითხვა სინქრონულია. `await` საჭირო არ არის.
- `Path` აერთიანებს იმას, რასაც `node:path` და `node:fs` გვთავაზობს.
:::

## რეალურ პროგრამაში {#uses}

```python title="report.py" runnable
import csv
import json
from collections import defaultdict
from io import StringIO

EXPORT = """city,amount
Tbilisi,120
Batumi,80
Tbilisi,30
Batumi,x
"""

totals = defaultdict(float)
skipped = []
for number, row in enumerate(csv.DictReader(StringIO(EXPORT)), start=2):
    try:
        totals[row["city"]] += float(row["amount"])
    except ValueError:
        skipped.append(number)

print(json.dumps({"totals": totals, "skipped_lines": skipped}))
```

`StringIO` გახსნილი ფაილივით იქცევა, მაგრამ ტექსტს მეხსიერებაში ინახავს. ეს ტესტებისთვისაც მოსახერხებელია.

## ხშირი შეცდომები {#mistakes}

:::mistake["w"-ით გახსნა დასამატებლად]
რეჟიმი `"w"` ფაილს გახსნისთანავე აცარიელებს. დასამატებლად გამოიყენე `"a"`.
:::

:::mistake[კოდირების დავიწყება]
პროგრამა შენს კომპიუტერზე მუშაობს, სხვაგან კი უცნაურ სიმბოლოებს აჩვენებს. მიუთითე `encoding="utf-8"` წაკითხვისასაც და ჩაწერისასაც.
:::

:::mistake[CSV-ის ხელით დაყოფა]
`split(",")` ფუჭდება, როგორც კი მნიშვნელობა მძიმეს, ბრჭყალს ან ახალ ხაზს შეიცავს. გამოიყენე მოდული `csv`.
:::

:::mistake[უკუღმა დახრილი ხაზი მისამართში]
`"C:\new"`-ში `\n` ახალი ხაზია. მისამართები `/`-ითა და `Path`-ით შეაერთე ან დაწერე raw სტრიქონი: `r"C:\new"`.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-save-settings"}

::exercise{slug="py-predict-json"}

::exercise{slug="py-fix-csv"}

::exercise{slug="py-fill-files"}

::exercise{slug="py-csv-to-json"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
