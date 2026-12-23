---
title: Type Hints
summary: Type hints say what a function expects and what it returns. You will annotate functions and collections, describe values that may be missing, and learn how a type checker finds mistakes before the program runs.
objectives:
  - Annotate parameters, return values and collections
  - Describe alternatives and missing values with |
  - Explain what Python does with type hints at run time
  - Use TypedDict, Protocol and generic functions
---

## Why say what is expected {#why}

`def send(user, when)`: is `user` a name, a number or an object? Is `when` a date or a text? Without looking at the body, nobody knows. Type hints answer this in the first line. Editors use them for suggestions, and a type checker compares every call in the project with them.

:::beginner
After a parameter stands a colon and the type, and after the arrow `->` the type of the result:

```python title="hints.py" runnable
def area(width: float, height: float) -> float:
    return width * height


def greet(name: str, polite: bool = False) -> str:
    return f"Good morning, {name}" if polite else f"Hi {name}"


print(area(2.5, 4))  # 10.0
print(greet("Nino", polite=True))  # Good morning, Nino
```

One thing is important: Python itself **does not check** the hints. A wrong call still runs:

```python title="not-checked.py" runnable
def double(number: int) -> int:
    return number * 2


print(double("ab"))  # abab
```

The check is done by a separate program, a **type checker** such as mypy or Pyright. Many editors run one in the background and underline the mistake while you type. It would report for the example above: `Argument 1 to "double" has incompatible type "str"; expected "int"`.
:::

:::deep

## What happens at run time {#runtime}

Hints are stored but have no effect on execution. Since Python 3.14 they are evaluated only when somebody asks for them, so a class may refer to one that is defined further down, without quotation marks. `typing.get_type_hints` reads them, and libraries such as Pydantic and FastAPI use that to check and convert data for real.

```python runnable
from typing import get_type_hints


def area(width: float, height: float) -> float:
    return width * height


print(get_type_hints(area)["return"])  # <class 'float'>
```

## Protocols {#protocols}

A `Protocol` describes what an object must be able to do, without a common base class. That is the static form of duck typing:

```python runnable
from typing import Protocol


class Priced(Protocol):
    price: float


class Book:
    def __init__(self, price: float) -> None:
        self.price = price


class Ticket:
    def __init__(self, price: float) -> None:
        self.price = price


def total(items: list[Priced]) -> float:
    return sum(item.price for item in items)


print(total([Book(20), Ticket(5)]))  # 25
```

## Lists are invariant {#variance}

A `list[int]` is not a `list[float]`, because the receiver could append a `2.5`. For parameters that are only read, `Sequence[float]` or `Iterable[float]` from `collections.abc` is better. They accept more and also promise not to change anything.

## Any and object {#any}

`Any` switches the check off in both directions. `object` accepts every value too, but allows nothing with it until you narrow the type with `isinstance`. For "I do not know what comes", `object` is the honest choice.
:::

## Collections {#collections}

For collections, the type of the elements stands in square brackets:

```python title="collections.py" runnable
def average(numbers: list[float]) -> float:
    return sum(numbers) / len(numbers)


def longest(words: dict[str, int]) -> tuple[str, int]:
    word = max(words, key=len)
    return word, words[word]


print(average([1, 2, 6]))  # 3.0
print(longest({"tea": 3, "coffee": 5}))  # ('coffee', 5)
```

| Hint                        | Meaning                                       |
| --------------------------- | --------------------------------------------- |
| `list[str]`                 | a list of texts                               |
| `dict[str, int]`            | texts as keys, whole numbers as values        |
| `tuple[str, int]`           | exactly two values of these types             |
| `tuple[int, ...]`           | any number of whole numbers                   |
| `Iterable[str]`             | anything a loop can go through                |
| `Callable[[int], str]`      | a function from `int` to `str`                |

`Iterable` and `Callable` come from `collections.abc`.

## This or that, or nothing {#unions}

`int | str` allows both. `str | None` says that the value may be missing. A checker then insists that you deal with `None` first:

```python title="optional.py" runnable
def find_email(users: dict[str, str], name: str) -> str | None:
    return users.get(name)


email = find_email({"Nino": "n@example.ge"}, "Luka")
if email is None:
    print("not found")  # not found
else:
    print(email.upper())
```

Without the `if`, `email.upper()` would be reported as a mistake. This finds the most frequent error in Python programs: `'NoneType' object has no attribute ...`. After the check, the tool knows that `email` is a `str`. This is called **narrowing**.

If only certain values are allowed, use `Literal["asc", "desc"]` from `typing`.

## Dictionaries with a fixed form {#typeddict}

`dict[str, int]` does not say which keys there are. `TypedDict` does, and the object stays an ordinary dictionary:

```python title="typeddict.py" runnable
from typing import NotRequired, TypedDict


class Product(TypedDict):
    name: str
    price: float
    note: NotRequired[str]


def label(product: Product) -> str:
    return f"{product['name']}: {product['price']:.2f}"


print(label({"name": "tea", "price": 3}))  # tea: 3.00
```

## Names for types, and types as parameters {#generics}

The statement `type` gives a long hint a name. A type parameter in square brackets connects input and output: whatever is in the list comes out.

```python title="generic.py" runnable
type Prices = dict[str, float]


def cheapest(prices: Prices) -> str:
    return min(prices, key=lambda name: prices[name])


def first[T](items: list[T], default: T) -> T:
    return items[0] if items else default


print(cheapest({"tea": 3, "coffee": 5}))  # tea
print(first([7, 8], 0), first([], "none"))  # 7 none
```

For `first([7, 8], 0)`, a checker knows that the result is an `int`.

:::note[Coming from JavaScript]
- The idea is the same as in TypeScript, but there is no compile step. Python reads the hints and ignores them.
- `str | None` corresponds to `string | null`, `list[str]` to `string[]`, `dict[str, int]` to `Record<string, number>`.
- `Protocol` is the counterpart to an `interface`, and `TypedDict` describes the form of a plain object.
- Ordinary classes are compared by name, not by structure. Only a `Protocol` is structural.
- `def first[T](...)` corresponds to `function first<T>(...)`.
:::

## In a real program {#uses}

Annotate the borders first: public functions, and the places where data enters your program. Local variables rarely need hints, because the checker works out their types. Run the tool regularly:

```bash
python -m pip install mypy
python -m mypy --strict src
```

In existing projects, begin with a single file. Hints are optional, so annotated and unannotated code work side by side.

## Common mistakes {#mistakes}

:::mistake[Relying on hints as a check]
Data from users, files or the network can have any type. Hints do not test it. Check it with code, or with a library such as Pydantic.
:::

:::mistake[Hiding None]
`def find(name: str) -> str` that sometimes returns `None` tells a lie. Write `str | None`, and the checker helps the callers.
:::

:::mistake[A wrong hint for a default]
`limit: int = None` contradicts itself. Write `limit: int | None = None`.
:::

:::mistake[Any everywhere]
`Any` silences the checker, but the mistake stays. Use it only where the type cannot really be described.
:::

## Practice {#practice}

::exercise{slug="py-annotate-functions"}

::exercise{slug="py-predict-hints"}

::exercise{slug="py-fix-none"}

::exercise{slug="py-choose-hints"}

::exercise{slug="py-check-types"}

## Check your knowledge {#check}

::knowledge-check
