---
title: Files, JSON and CSV
summary: Variables disappear when a program ends, files stay. You will read and write text files, handle paths safely on every system, and exchange data with other programs as JSON and CSV.
objectives:
  - Read and write text files with the right encoding
  - Work with paths using pathlib
  - Convert between Python objects and JSON
  - Read and write CSV files with the csv module
---

## Why files matter {#why}

Settings, results, exports from Excel, answers from web services: almost everything a program works with comes from a file or goes into one. Three formats cover most cases: plain text, JSON for nested data, and CSV for tables.

:::beginner
The module `pathlib` represents a file or folder as an object. Two methods are enough for small text files:

```python title="text.py" runnable
from pathlib import Path

file = Path("shopping.txt")
file.write_text("milk\nbread\ntea\n", encoding="utf-8")

print(file.exists())  # True
print(file.read_text(encoding="utf-8").splitlines())  # ['milk', 'bread', 'tea']
```

`write_text` replaces the whole contents. To add something at the end, open the file in the mode `"a"` (append). A loop reads it line by line:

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

Each line ends with an invisible `\n`. `strip()` removes it.

Always state `encoding="utf-8"`. Otherwise older versions of Python on Windows use another encoding, and Georgian letters turn into nonsense.
:::

:::deep

## Text and bytes {#bytes}

A file contains bytes. An **encoding** determines which bytes stand for which letter. In text mode, Python decodes while reading. With `"rb"` and `"wb"` you get the bytes themselves, which is necessary for images and other binary files:

```python runnable
word = "ჩაი"
data = word.encode("utf-8")

print(len(word), len(data))  # 3 9
print(data.decode("utf-8") == word)  # True
data[:4].decode("utf-8")  # error
```

A Georgian letter takes three bytes in UTF-8. Cutting bytes in the middle of a letter gives a `UnicodeDecodeError`. Files from Excel often begin with an invisible marker, which `encoding="utf-8-sig"` removes.

## JSON with your own types {#json-types}

`json.dumps` knows dictionaries, lists, texts, numbers, `bool` and `None`. For everything else, `default` names a function that returns something it knows. The way back is not automatic: a date comes back as text.

```python runnable
import json
from datetime import date

text = json.dumps({"day": date(2026, 5, 1)}, default=str)
print(text)  # {"day": "2026-05-01"}
print(date.fromisoformat(json.loads(text)["day"]).year)  # 2026
```

Keys always become texts: `{1: "a"}` turns into `{"1": "a"}`. And tuples come back as lists.

## Not through the backdoor {#safety}

The module `pickle` stores almost any Python object, but loading a pickle can execute any code. Never open one from a source you do not trust. JSON contains only data.

A name from outside is dangerous as well: `folder / "../../secret.txt"` leaves the folder. Compare with `path.resolve().is_relative_to(folder.resolve())` before you open such a file.
:::

## Paths {#paths}

The sign `/` joins parts of a path and works on every system:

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

`rglob` also searches all subfolders. A relative path starts from the folder in which the program was started, not from the folder of the script. `Path(__file__).parent` gives you the latter.

## JSON {#json}

JSON looks almost like Python code and holds dictionaries and lists nested in any way. `dumps` turns an object into text, `loads` turns text into an object:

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

`True` becomes `true`, and `None` becomes `null`. `ensure_ascii=False` keeps Georgian letters readable, and `indent` breaks the text into lines.

Invalid text raises a `json.JSONDecodeError`, which is a kind of `ValueError` and names the place:

```python title="bad-json.py" runnable
import json

try:
    json.loads('{"name": "Nino",}')
except json.JSONDecodeError as error:
    print("line", error.lineno, "column", error.colno)
```

## CSV {#csv}

A CSV file is a table: one line per row, values separated by commas. `DictReader` gives each row as a dictionary with the names from the first line:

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

Look at the second product: it contains a comma, and the module put it in quotation marks and read it back correctly. `line.split(",")` would have failed here. All values come back as text, so convert them yourself: `float(row["price"])`.

Pass `newline=""` when opening. For files with semicolons, which Excel often creates, use `delimiter=";"`.

## Which format when {#choosing}

| Format | Suitable for                              | Module                |
| ------ | ----------------------------------------- | --------------------- |
| text   | logs, notes, one value per line           | `pathlib`             |
| JSON   | nested data, exchange with web services   | `json`                |
| CSV    | tables, exchange with Excel               | `csv`, later `pandas` |
| TOML   | settings that people write by hand        | `tomllib` (reads only) |
| SQLite | much data, searching and changing it      | `sqlite3`             |

:::note[Coming from JavaScript]
- `json.dumps` and `json.loads` correspond to `JSON.stringify` and `JSON.parse`. Without `s`, `json.dump` and `json.load` work directly with an open file.
- A value that JSON does not know, such as a date, raises a `TypeError` instead of being converted or left out silently.
- Reading a file is synchronous. There is no need for `await`.
- `Path` combines what `node:path` and `node:fs` offer.
:::

## In a real program {#uses}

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

`StringIO` behaves like an open file but holds its text in memory. That is also practical for tests.

## Common mistakes {#mistakes}

:::mistake[Opening with "w" to add something]
The mode `"w"` empties the file at the moment it is opened. Use `"a"` to append.
:::

:::mistake[Forgetting the encoding]
The program works on your computer and shows strange signs on another. State `encoding="utf-8"` for reading and for writing.
:::

:::mistake[Splitting CSV by hand]
`split(",")` breaks as soon as a value contains a comma, a quotation mark or a line break. Use the module `csv`.
:::

:::mistake[Backslashes in paths]
In `"C:\new"`, the `\n` is a line break. Join paths with `/` and `Path`, or write a raw string: `r"C:\new"`.
:::

## Practice {#practice}

::exercise{slug="py-save-settings"}

::exercise{slug="py-predict-json"}

::exercise{slug="py-fix-csv"}

::exercise{slug="py-fill-files"}

::exercise{slug="py-csv-to-json"}

## Check your knowledge {#check}

::knowledge-check
