---
title: მოდულები და სტანდარტული ბიბლიოთეკა
summary: ყველაფერს მარტო არავინ წერს. ისწავლი მზა ხელსაწყოების იმპორტს სტანდარტული ბიბლიოთეკიდან, საკუთარი პროგრამის ფაილებად დაყოფას და სხვების შექმნილი პაკეტების დაყენებას.
objectives:
  - მოდულის იმპორტი და მისი ფუნქციების გამოყენება
  - პროგრამის რამდენიმე ფაილად დაყოფა
  - იმის ახსნა, რას აკეთებს __main__-ის შემოწმება
  - პაკეტების დაყენება ვირტუალურ გარემოში
---

## რატომ იყოფა პროგრამა {#why}

სამიათასხაზიანი ფაილი ძნელად იკითხება და მასზე ორი ადამიანი ერთდროულად თითქმის ვერ იმუშავებს. ფაილებად დაყოფილი, თითოეულში თითო თემით, იგივე პროგრამა მართვადი ხდება. იგივე მექანიზმი მზა კოდის უზარმაზარ კოლექციასაც ხსნის: Python-ს ორასზე მეტი მოდული მოჰყვება.

:::beginner
**მოდული** Python-ის კოდიანი ფაილია. `import` მის შიგთავსს ხელმისაწვდომს ხდის. ამის შემდეგ წერ მოდულის სახელს, წერტილს და იმას, რაც მისგან გჭირდება:

```python title="use-math.py" runnable
import math

print(math.sqrt(49))  # 7.0
print(math.ceil(4.1))  # 5
print(round(math.pi, 2))  # 3.14
```

თუ მხოლოდ ერთი-ორი რამ გჭირდება, პირდაპირ დააიმპორტე:

```python title="use-random.py" runnable
from random import choice, randint

print(randint(1, 6))
print(choice(["heads", "tails"]))
```

რამდენჯერმე გაუშვი: შედეგი იცვლება, რადგან შემთხვევითია.

`math` და `random` **სტანდარტულ ბიბლიოთეკას** ეკუთვნის. ის Python-თან ერთად ყენდება, ამიტომ არაფრის ჩამოტვირთვა არ არის საჭირო. იმპორტები ფაილის დასაწყისში იწერება.
:::

:::deep

## რას აკეთებს import {#import-system}

`import shapes` ჯერ `sys.modules`-ში ეძებს, dictionary-ში, სადაც უკვე ჩატვირთული მოდულებია. მხოლოდ მაშინ, თუ მოდული იქ არ არის, ეძებს მას Python `sys.path`-ის საქაღალდეებში, ფაილს ერთხელ, ზემოდან ქვემოთ ასრულებს და შედეგს ინახავს. პროგრამის ნებისმიერ ადგილას მეორე იმპორტი იმავე ობიექტს აბრუნებს, ამიტომ მოდული ბუნებრივი ადგილია იმისთვის, რაც მხოლოდ ერთხელ უნდა არსებობდეს.

```python runnable
import sys
import math
import math as m

print(m is math)  # True
print("math" in sys.modules)  # True
```

`sys.path`-ში პირველ ადგილზე გაშვებული პროგრამის საქაღალდე დგას. სწორედ ამიტომ ფარავს შენი ფაილი `random.py` სტანდარტული ბიბლიოთეკის მოდულს.

## წრიული იმპორტი {#circular}

თუ `a` აიმპორტებს `b`-ს, `b` კი `a`-ს, ერთ-ერთი მეორეს ნახევრად დასრულებულს ხედავს და `from a import x` `ImportError`-ით ჩერდება. ჩვეულებრივ შველის მესამე მოდული, სადაც ორივესთვის საჭირო კოდი გადადის.

## პაკეტები {#packages}

მოდულების საქაღალდე **პაკეტია**. მასში მოთავსებული ფაილი `__init__.py` იმპორტისას სრულდება და შეუძლია ყველაზე მნიშვნელოვანი სახელები შემოგთავაზოს. შიგნით მდებარე მოდულებს წერტილით მიმართავ: `from shop.prices import with_tax`. თავად პაკეტის შიგნით `from .prices import with_tax` ნიშნავს "იმავე საქაღალდიდან".
:::

## საკუთარი მოდულები {#own}

ყოველი ფაილი, რომელსაც წერ, სხვა ფაილმა შეიძლება დააიმპორტოს. ამ გვერდის მაგალითები რამდენიმე ფაილს შეიძლება შეიცავდეს. თითოეული კომენტარით იწყება, რომელიც მას ასახელებს, პროგრამა კი `main.py`-დან იწყება:

```python title="two files" runnable
# file: shapes.py
def area(width, height):
    return width * height


def perimeter(width, height):
    return 2 * (width + height)


# file: main.py
import shapes
from shapes import perimeter

print(shapes.area(3, 4))  # 12
print(perimeter(3, 4))  # 14
```

შენს კომპიუტერზე ეს ერთ საქაღალდეში მოთავსებული ორი ფაილი იქნებოდა. მოდულის სახელი ფაილის სახელია `.py`-ის გარეშე.

## გაშვება თუ იმპორტი {#main}

იმპორტი მთელ ფაილს ასრულებს. ამიტომ მოდულში დაწერილი სატესტო ბეჭდვა ყველა პროგრამაში გამოჩნდებოდა, რომელიც მას აიმპორტებს. ამ ორ შემთხვევას ცვლადი `__name__` არჩევს: გაშვებულ ფაილში ის `"__main__"`-ია, ყველა დანარჩენში კი მოდულის სახელი.

```python title="main check" runnable
# file: greeting.py
def greet(name):
    return f"Hello, {name}!"


if __name__ == "__main__":
    print("Testing", greet("test"))

# file: main.py
from greeting import greet

print(greet("Nino"))  # Hello, Nino!
print(__name__)  # __main__
```

სატესტო ხაზი აქ არ ჩანს. ის მაშინ გამოჩნდებოდა, `greeting.py` პირდაპირ რომ გაგეშვა.

## სტანდარტული ბიბლიოთეკის მიმოხილვა {#tour}

| მოდული        | რისთვის                                             |
| ------------- | --------------------------------------------------- |
| `math`        | ფესვები, დამრგვალება, ტრიგონომეტრია                 |
| `random`      | შემთხვევითი რიცხვები და არჩევანი                    |
| `datetime`    | თარიღები, დრო და მათ შორის სხვაობა                  |
| `pathlib`     | მისამართები, ფაილების წაკითხვა და ჩაწერა            |
| `json`, `csv` | მონაცემების გავრცელებული ფორმატები                  |
| `collections` | `Counter`, `defaultdict`, `deque`                   |
| `itertools`   | კომბინაციები, ჯაჭვები, ჯგუფები                      |
| `statistics`  | საშუალო, მედიანა, გადახრა                           |
| `re`          | ტექსტში შაბლონით ძებნა                              |

```python title="dates.py" runnable
from datetime import date, timedelta
from statistics import mean, median

start = date(2026, 3, 30)
print(start + timedelta(days=14))  # 2026-04-13
print((date(2026, 12, 31) - start).days)  # 276
print(start.strftime("%d.%m.%Y"))  # 30.03.2026

print(mean([1, 2, 9]), median([1, 2, 9]))  # 4 2
```

სანამ რამე ზოგადს დაწერ, ნახე, ბიბლიოთეკაში უკვე ხომ არ არის. `dir(math)` მოდულის სახელებს ჩამოთვლის, `help(math.ceil)` კი ერთ-ერთს ხსნის.

## სხვების შექმნილი პაკეტები {#pip}

Python Package Index, ანუ PyPI, ასობით ათას პაკეტს გვთავაზობს. შენს კომპიუტერზე მათ `pip` აყენებს. ყოველ პროექტს საკუთარი **ვირტუალური გარემო** შეუქმენი, საქაღალდე საკუთარი პაკეტებით, რომ ორმა პროექტმა სხვადასხვა ვერსიის გამოყენება შეძლოს:

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
python -m pip install requests
python -m pip freeze > requirements.txt
```

ფაილი `requirements.txt` პაკეტებს ვერსიებთან ერთად ჩამოთვლის. სხვა კომპიუტერზე იმავე პაკეტებს `python -m pip install -r requirements.txt` აყენებს. საქაღალდე `.venv` Git-ში არ დაამატო.

დაყენებამდე შეამოწმე სახელის მართლწერა და პროექტის გვერდი. პაკეტი ყველა იმ უფლებით სრულდება, რომელიც შენ გაქვს.

:::note[თუ JavaScript იცი]
- `export` არ არსებობს. ფაილის ზედა დონის ნებისმიერი სახელის იმპორტი შეიძლება. თავში დაწერილი ქვედა ტირე, `_helper`, ნიშნავს "გთხოვ, არ გამოიყენო".
- `import x` მთელ მოდულს ობიექტად იძლევა, როგორც `import * as x`. `from x import a as b` შეესაბამება `import { a as b } from "x"`-ს.
- მოდულის სახელი მისამართი არ არის. ბრჭყალები და ფაილის გაფართოება არ იწერება.
- `pip` და `requirements.txt` `npm`-ისა და `package.json`-ის როლს ასრულებს, `.venv` კი `node_modules`-ისას. უფრო ახალი ხელსაწყოები, მაგალითად `uv` და `poetry`, lock ფაილებსაც ამატებს.
- `if __name__ == "__main__":`-ის შესატყვისია `import.meta.main`.
:::

## რეალურ პროგრამაში {#uses}

```python title="shop" runnable
# file: prices.py
VAT_RATE = 0.18


def with_vat(price):
    return round(price * (1 + VAT_RATE), 2)


# file: receipts.py
from prices import with_vat


def line(product, price):
    return f"{product:<8}{with_vat(price):>8.2f}"


# file: main.py
import receipts

print(receipts.line("bread", 2.5))
print(receipts.line("cheese", 14))
```

ყოველ ფაილს ერთი პასუხისმგებლობა აქვს. `main.py`-მ გადასახადებზე არაფერი იცის, `prices.py`-მ კი ქვითრის გარეგნობაზე.

## ხშირი შეცდომები {#mistakes}

:::mistake[ფაილისთვის მოდულის სახელის დარქმევა]
შენს საქაღალდეში მდებარე `random.py` ან `json.py` ნამდვილ მოდულზე ადრე მოიძებნება. ტიპური ნიშანია `AttributeError` ფუნქციაზე, რომელიც ნამდვილად არსებობს.
:::

:::mistake[ყველაფრის იმპორტი ვარსკვლავით]
`from math import *` პროგრამას სახელებით ავსებს და აღარავის ესმის, საიდან მოდის ისინი. დაასახელე, რაც გჭირდება.
:::

:::mistake[ModuleNotFoundError დაყენების შემდეგ]
პაკეტი სხვა Python-ში დაყენდა. ჯერ გარემო გაააქტიურე და `python -m pip`-ით დააყენე, რომელიც იმავე Python-ს იყენებს, რომელიც შენს პროგრამას უშვებს.
:::

:::mistake[საქმის კეთება მოდულის ზედა დონეზე]
ფუნქციების გარეთ დაწერილი კოდი იმპორტისას სრულდება. ის ფუნქციაში მოათავსე და `if __name__ == "__main__":`-ის ქვეშ გამოიძახე.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-split-module"}

::exercise{slug="py-predict-import"}

::exercise{slug="py-fix-import"}

::exercise{slug="py-fill-imports"}

::exercise{slug="py-days-until"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
