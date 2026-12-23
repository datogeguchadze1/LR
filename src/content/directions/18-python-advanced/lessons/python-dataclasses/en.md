---
title: Dataclasses and Enums
summary: Many classes only hold data. A dataclass writes the repetitive part for you, and an enum gives a fixed set of choices proper names. You will define both, make objects unchangeable, and compare and sort them.
objectives:
  - Replace a hand-written data class with @dataclass
  - Use default_factory for lists and dictionaries
  - Create unchangeable objects with frozen
  - Describe a fixed set of values with Enum
---

## Why write less {#why}

For a class with five attributes, you write each name three times in `__init__` alone. Then come `__repr__` and `__eq__`, and with each new attribute all of them must be changed. A dataclass needs one line per attribute, and the rest is generated.

:::beginner
Above the class stands `@dataclass`, and in the class one line per attribute with its type:

```python title="book.py" runnable
from dataclasses import dataclass


@dataclass
class Book:
    title: str
    pages: int
    read: bool = False


book = Book("Twilight", 24)
print(book)  # Book(title='Twilight', pages=24, read=False)
print(book.pages)  # 24

book.read = True
print(book == Book("Twilight", 24, True))  # True
```

You did not write `__init__`, `__repr__` and `__eq__`, yet they are there. Attributes with a default come last, as with function parameters.

It is still an ordinary class, and you can add methods:

```python title="methods.py" runnable
from dataclasses import dataclass


@dataclass
class Item:
    name: str
    price: float
    quantity: int = 1

    def total(self) -> float:
        return self.price * self.quantity


print(Item("tea", 3, quantity=4).total())  # 12
```
:::

:::deep

## What is generated {#generated}

`@dataclass` reads the annotations of the class and creates methods from them. An attribute without a type hint is ignored and stays an ordinary class attribute, which is a common trap. The types themselves are not checked. `fields(cls)` lists what the decorator found, and `field(repr=False, compare=False)` leaves an attribute out of the output or the comparison.

## Hash and equality {#hash}

By default a dataclass has `__eq__`, so its `__hash__` is set to `None`: changeable objects make bad keys. With `frozen=True`, a hash is generated from the attributes. It works only if they are hashable themselves.

`frozen` is shallow. A list in a frozen object can still be changed, so use a tuple there.

```python runnable
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Point:
    x: int
    y: int


visited = {Point(0, 0), Point(1, 2), Point(0, 0)}
print(len(visited))  # 2
```

`slots=True` stores the attributes in fixed places instead of a dictionary. This saves memory with many objects and turns a misspelled attribute into an error.

## Choosing a container {#choosing}

A tuple is enough for two values that are unpacked immediately. `NamedTuple` is a tuple with names and stays unpackable. `TypedDict` fits data that has to remain a dictionary, for example JSON. For everything with rules or methods, a dataclass is the best starting point. If data from outside must be checked and converted, take Pydantic, whose models look very similar.
:::

## Lists as defaults {#default-factory}

A list as a default would be shared by all objects. A dataclass refuses it with an error. `default_factory` names a function that creates a new value for each object:

```python title="factory.py" runnable
from dataclasses import dataclass, field


@dataclass
class Order:
    customer: str
    items: list[str] = field(default_factory=list)


a = Order("Nino")
b = Order("Luka")
a.items.append("tea")

print(a.items, b.items)  # ['tea'] []
```

## Unchangeable objects {#frozen}

With `frozen=True`, attributes cannot be changed after creation. Such objects can be shared without worry and used as dictionary keys. `replace` creates a changed copy:

```python title="frozen.py" runnable
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Money:
    amount: int
    currency: str = "GEL"


price = Money(20)
print(replace(price, amount=15))  # Money(amount=15, currency='GEL')
print({price: "old price"}[Money(20)])  # old price
price.amount = 10  # error
```

## Checking and calculating {#post-init}

The generated `__init__` calls `__post_init__` at the end, if it exists. That is the place for checks:

```python title="post-init.py" runnable
from dataclasses import dataclass, field


@dataclass
class Period:
    start: int
    end: int
    length: int = field(init=False)

    def __post_init__(self):
        if self.end < self.start:
            raise ValueError("the end is before the start")
        self.length = self.end - self.start


print(Period(9, 17).length)  # 8
```

`init=False` means that the attribute is not a parameter.

## Sorting {#order}

`order=True` compares objects like tuples, attribute by attribute from top to bottom. If you want to sort differently from time to time, a `key` is more flexible:

```python title="order.py" runnable
from dataclasses import dataclass


@dataclass(order=True)
class Version:
    major: int
    minor: int


versions = [Version(3, 14), Version(2, 7), Version(3, 9)]
print(max(versions))  # Version(major=3, minor=14)
print(sorted(versions, key=lambda v: v.minor)[0])  # Version(major=2, minor=7)
```

## A fixed set of choices {#enums}

An order is new, paid or sent, and nothing else. With plain texts, a typing mistake such as `"payed"` goes unnoticed. An **enum** knows its members:

```python title="enum.py" runnable
from enum import Enum


class Status(Enum):
    NEW = "new"
    PAID = "paid"
    SENT = "sent"


status = Status.PAID
print(status.name, status.value)  # PAID paid
print(status is Status.PAID)  # True
print(Status("sent"))  # Status.SENT
print([s.value for s in Status])  # ['new', 'paid', 'sent']

Status("payed")  # error
```

`Status("sent")` turns a text from a file or a form into a member, and an unknown one raises a `ValueError`.

:::note[Coming from JavaScript]
- A dataclass resembles a class whose constructor only assigns parameters, but two objects with the same content are equal with `==`.
- `replace(price, amount=15)` corresponds to `{ ...price, amount: 15 }`.
- `frozen=True` corresponds to `Object.freeze`, with one difference: an attempt to change something always raises an error.
- TypeScript uses unions of texts for what `Enum` does in Python. The counterpart to that would be `Literal`.
:::

## In a real program {#uses}

```python title="orders.py" runnable
from dataclasses import asdict, dataclass, field
from enum import StrEnum


class Status(StrEnum):
    NEW = "new"
    PAID = "paid"


@dataclass
class Order:
    number: int
    items: dict[str, float] = field(default_factory=dict)
    status: Status = Status.NEW

    @property
    def total(self) -> float:
        return sum(self.items.values())


order = Order(17, {"tea": 3, "cake": 7})
order.status = Status.PAID

print(order.total)  # 10
print(asdict(order)["items"])  # {'tea': 3, 'cake': 7}
print(f"order is {order.status}")  # order is paid
```

`asdict` turns an object into a dictionary, for example to save it as JSON. The members of a `StrEnum` are also texts, which is practical there.

## Common mistakes {#mistakes}

:::mistake[An attribute without a type]
`count = 0` in a dataclass is not a field. It does not appear in `__init__` and is shared by all objects. Write `count: int = 0`.
:::

:::mistake[Expecting types to be checked]
`Book(5, "many")` works without complaint. Check in `__post_init__` if it matters.
:::

:::mistake[A default before a field without one]
This gives a `TypeError` when the class is defined. Change the order, or use `kw_only=True`.
:::

:::mistake[Comparing an enum with its value]
`Status.PAID == "paid"` is `False` for an ordinary `Enum`. Compare with `Status.PAID`, or use `StrEnum`.
:::

## Practice {#practice}

::exercise{slug="py-product-dataclass"}

::exercise{slug="py-predict-dataclass"}

::exercise{slug="py-fix-dataclass"}

::exercise{slug="py-choose-dataclass-options"}

::exercise{slug="py-order-workflow"}

## Check your knowledge {#check}

::knowledge-check
