---
title: Modules and the Standard Library
summary: Nobody writes everything alone. You will import ready-made tools from the standard library, split your own program into files, and learn how packages from other people are installed.
objectives:
  - Import a module and use its functions
  - Split a program into several files
  - Explain what the check for __main__ does
  - Install packages in a virtual environment
---

## Why programs are divided {#why}

A file with three thousand lines is hard to read, and two people can hardly work on it at once. Divided into files, each with one topic, the same program becomes manageable. The same mechanism opens up a huge collection of finished code: Python comes with more than two hundred modules.

:::beginner
A **module** is a file with Python code. `import` makes its contents available. After that you write the name of the module, a dot, and what you need from it:

```python title="use-math.py" runnable
import math

print(math.sqrt(49))  # 7.0
print(math.ceil(4.1))  # 5
print(round(math.pi, 2))  # 3.14
```

If you need only one or two things, import them directly:

```python title="use-random.py" runnable
from random import choice, randint

print(randint(1, 6))
print(choice(["heads", "tails"]))
```

Run it several times: the results change, because they are random.

`math` and `random` belong to the **standard library**. It is installed together with Python, so nothing needs to be downloaded. Imports stand at the top of the file.
:::

:::deep

## What import does {#import-system}

`import shapes` first looks in `sys.modules`, a dictionary of everything that is already loaded. Only if the module is missing does Python search the folders in `sys.path`, run the file once from top to bottom, and store the result. A second import anywhere in the program returns the same object, so a module is also a natural place for something that should exist only once.

```python runnable
import sys
import math
import math as m

print(m is math)  # True
print("math" in sys.modules)  # True
```

The folder of the started program comes first in `sys.path`. That is why a file of your own called `random.py` hides the module of the standard library.

## Circular imports {#circular}

If `a` imports `b` and `b` imports `a`, one of them sees the other only half finished, and `from a import x` fails with an `ImportError`. The remedy is usually a third module for what both need.

## Packages {#packages}

A folder of modules is a **package**. A file `__init__.py` in it runs on import and can offer the most important names. Modules in it are addressed with dots: `from shop.prices import with_tax`. Inside the package, `from .prices import with_tax` means "from the same folder".
:::

## Your own modules {#own}

Every file you write can be imported by others. The examples on this page can contain several files. Each begins with a comment that names it, and the program starts in `main.py`:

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

On your computer, these would be two files in the same folder. The name of the module is the name of the file without `.py`.

## Running or importing {#main}

Importing runs the whole file. Test output in a module would therefore appear in every program that imports it. The variable `__name__` tells the two cases apart: it is `"__main__"` in the file that was started, and the name of the module in all others.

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

The test line does not appear here. It would if you started `greeting.py` directly.

## A tour of the standard library {#tour}

| Module        | For                                                 |
| ------------- | --------------------------------------------------- |
| `math`        | roots, rounding, trigonometry                       |
| `random`      | random numbers and choices                          |
| `datetime`    | dates, times and differences between them           |
| `pathlib`     | paths, reading and writing files                    |
| `json`, `csv` | common data formats                                 |
| `collections` | `Counter`, `defaultdict`, `deque`                   |
| `itertools`   | combinations, chains, groups                        |
| `statistics`  | mean, median, deviation                             |
| `re`          | searching text with patterns                        |

```python title="dates.py" runnable
from datetime import date, timedelta
from statistics import mean, median

start = date(2026, 3, 30)
print(start + timedelta(days=14))  # 2026-04-13
print((date(2026, 12, 31) - start).days)  # 276
print(start.strftime("%d.%m.%Y"))  # 30.03.2026

print(mean([1, 2, 9]), median([1, 2, 9]))  # 4 2
```

Before you write something general, look whether the library already has it. `dir(math)` lists the names in a module, and `help(math.ceil)` explains one.

## Packages from other people {#pip}

The Python Package Index, PyPI, offers hundreds of thousands of packages. On your computer, `pip` installs them. Give each project its own **virtual environment**, a folder with its own packages, so that two projects can use different versions:

```bash
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
python -m pip install requests
python -m pip freeze > requirements.txt
```

The file `requirements.txt` lists the packages with their versions. On another computer, `python -m pip install -r requirements.txt` installs the same ones. Do not add the folder `.venv` to Git.

Check the spelling and the project page before installing. A package runs with all the rights you have.

:::note[Coming from JavaScript]
- There is no `export`. Every name at the top level of a file can be imported. A leading underscore, `_helper`, says "please do not use".
- `import x` gives the whole module as an object, like `import * as x`. `from x import a as b` corresponds to `import { a as b } from "x"`.
- Module names are not paths. There are no quotation marks and no file extension.
- `pip` and `requirements.txt` play the role of `npm` and `package.json`, and `.venv` that of `node_modules`. Newer tools such as `uv` and `poetry` add lock files.
- `if __name__ == "__main__":` has its counterpart in `import.meta.main`.
:::

## In a real program {#uses}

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

Each file has one responsibility. `main.py` knows nothing about taxes, and `prices.py` nothing about the layout of a receipt.

## Common mistakes {#mistakes}

:::mistake[Naming a file like a module]
A file called `random.py` or `json.py` in your folder is found before the real module. The typical sign is an `AttributeError` about a function that certainly exists.
:::

:::mistake[Importing everything with a star]
`from math import *` fills your program with names, and nobody sees where they come from. Name what you need.
:::

:::mistake[ModuleNotFoundError after installing]
The package went into another Python installation. Activate the environment first, and install with `python -m pip`, which uses the same Python that runs your program.
:::

:::mistake[Work at the top level of a module]
Code outside functions runs on import. Put it into a function and call it under `if __name__ == "__main__":`.
:::

## Practice {#practice}

::exercise{slug="py-split-module"}

::exercise{slug="py-predict-import"}

::exercise{slug="py-fix-import"}

::exercise{slug="py-fill-imports"}

::exercise{slug="py-days-until"}

## Check your knowledge {#check}

::knowledge-check
