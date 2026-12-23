---
title: Classes and Objects in Python
summary: A class keeps data and the functions that work with it together. You will create classes with attributes and methods, give objects readable output, protect values with properties, and extend a class through inheritance.
objectives:
  - Write a class with __init__, attributes and methods
  - Explain what self is
  - Give objects a readable form with __str__ and __repr__
  - Choose between inheritance and composition
---

## Why data and functions belong together {#why}

A program for a library has books, members and loans. With dictionaries, every function must know which keys a book has, and nothing prevents a book without a title. A **class** describes once what a book consists of and what you can do with it. From this description you create as many books as you need.

:::beginner
A class is a plan, and an **object** is a thing built from it. The method `__init__` runs when an object is created, and stores its data:

```python title="book.py" runnable
class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def is_long(self):
        return self.pages > 300


novel = Book("Data Tutashkhia", 760)
story = Book("Twilight", 24)

print(novel.title)  # Data Tutashkhia
print(novel.is_long())  # True
print(story.is_long())  # False
```

`Book("Twilight", 24)` creates a new object. `title` and `pages` are its **attributes**, `is_long` is a **method**, a function that belongs to the object.

`self` is the object itself. When you write `story.is_long()`, Python passes `story` as `self`. That is why `self` stands first in every method definition but not in the call.

Every object has its own data. Methods can change it:

```python title="counter.py" runnable
class Counter:
    def __init__(self):
        self.value = 0

    def increase(self, step=1):
        self.value += step


a = Counter()
b = Counter()
a.increase()
a.increase(5)

print(a.value, b.value)  # 6 0
```

Class names are written with capital letters at the start of each word: `ShoppingCart`.
:::

:::deep

## How attributes are found {#lookup}

`obj.name` looks in the object first, then in its class, then in the base classes, in the order given by `Class.__mro__`. Assigning to `self.name` always writes into the object. A name defined directly in the class body is a **class attribute**, shared by all objects:

```python runnable
class Dog:
    legs = 4
    tricks = []


rex, bella = Dog(), Dog()
rex.legs = 3
rex.tricks.append("roll")

print(bella.legs)  # 4
print(bella.tricks)  # ['roll']
```

The assignment gave `rex` an attribute of its own. The `append` changed the one list that everybody shares, which is almost never intended. Create lists in `__init__`.

## Special methods {#dunder}

Operators and built-in functions call methods with two underscores on each side: `len(x)` calls `__len__`, `a == b` calls `__eq__`, `a + b` calls `__add__`, and `x[i]` calls `__getitem__`. Your classes can take part in the same protocols:

```python runnable
class Money:
    def __init__(self, amount, currency):
        self.amount = amount
        self.currency = currency

    def __eq__(self, other):
        if not isinstance(other, Money):
            return NotImplemented
        return (self.amount, self.currency) == (other.amount, other.currency)

    def __add__(self, other):
        if self.currency != other.currency:
            raise ValueError("different currencies")
        return Money(self.amount + other.amount, self.currency)

    def __repr__(self):
        return f"Money({self.amount!r}, {self.currency!r})"


print(Money(5, "GEL") + Money(3, "GEL"))  # Money(8, 'GEL')
print(Money(5, "GEL") == Money(5, "GEL"))  # True
```

A class that defines `__eq__` without `__hash__` is no longer hashable, so its objects cannot be keys.

## Bound methods {#bound}

`story.is_long` without parentheses is a bound method: a function that already remembers its `self`. You can store it or pass it on as a callback, and it keeps working, unlike a method taken out of an object in JavaScript.
:::

## Readable output {#repr}

Without help, `print` shows something like `<__main__.Book object at 0x...>`. Two special methods change that:

```python title="repr.py" runnable
class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def __str__(self):
        return f"{self.title}, {self.pages} pages"

    def __repr__(self):
        return f"Book({self.title!r}, {self.pages})"


book = Book("Twilight", 24)
print(book)  # Twilight, 24 pages
print([book])  # [Book('Twilight', 24)]
```

`__str__` is for users, `__repr__` for developers. If you write only one, write `__repr__`, because it is used for both.

## Protecting values {#properties}

Python has no private attributes. A leading underscore says "internal, please do not touch". A **property** looks like an attribute from outside but runs a method. So a value can be calculated or checked:

```python title="property.py" runnable
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError("colder than possible")
        self._celsius = value

    @property
    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32


t = Temperature(20)
print(t.fahrenheit)  # 68.0

try:
    t.celsius = -300
except ValueError as error:
    print(error)  # colder than possible
```

Begin with plain attributes. If you need a check later, a property can replace the attribute without changing any code that uses it.

## Inheritance {#inheritance}

A class can build on another one. It takes over all methods and may add or replace some. `super()` reaches the version of the base class:

```python title="inherit.py" runnable
class Employee:
    def __init__(self, name, salary):
        self.name = name
        self.salary = salary

    def monthly_pay(self):
        return self.salary


class Seller(Employee):
    def __init__(self, name, salary, commission):
        super().__init__(name, salary)
        self.commission = commission

    def monthly_pay(self):
        return super().monthly_pay() + self.commission


staff = [Employee("Nino", 2000), Seller("Luka", 1500, 700)]
for person in staff:
    print(person.name, person.monthly_pay())

print(isinstance(staff[1], Employee))  # True
```

The loop does not need to know which kind of employee it has. Each object brings the right method along.

Use inheritance only if the sentence "a seller **is an** employee" is true. If one thing merely **has** another, such as a car and its engine, store it in an attribute. That is called **composition** and stays easier to change.

:::note[Coming from JavaScript]
- `__init__` corresponds to `constructor`, and `self` to `this`. `self` is an ordinary parameter that you must write, and it never gets lost.
- Objects are created without `new`.
- There are no private `#fields`, only the convention with the underscore.
- `@property` corresponds to `get`, and `@x.setter` to `set`.
- `==` can be defined for your own classes with `__eq__`. Without it, two objects are equal only if they are the same one.
- A class can have several base classes.
:::

## In a real program {#uses}

```python title="cart.py" runnable
class Cart:
    def __init__(self):
        self._items = {}

    def add(self, product, price, quantity=1):
        _, count = self._items.get(product, (price, 0))
        self._items[product] = (price, count + quantity)

    @property
    def total(self):
        return sum(price * count for price, count in self._items.values())

    def __len__(self):
        return sum(count for _, count in self._items.values())


cart = Cart()
cart.add("tea", 3, quantity=2)
cart.add("cake", 7)
cart.add("tea", 3)

print(len(cart))  # 4
print(cart.total)  # 16
```

Code that uses the cart does not know that there is a dictionary inside. You can change that later without touching the rest.

## Common mistakes {#mistakes}

:::mistake[Forgetting self]
Without `self` in the definition, a call fails with "takes 0 positional arguments but 1 was given". The one argument is the object. And `value = 5` in a method creates a local variable, not an attribute.
:::

:::mistake[Lists in the class body]
They are shared by all objects. Create them in `__init__` with `self.items = []`.
:::

:::mistake[Not calling super().__init__]
If a subclass has its own `__init__`, that of the base class does not run by itself, and its attributes are missing.
:::

:::mistake[A class for everything]
A class with only `__init__` and one method is usually a function. If it only holds data, a dataclass is shorter, which a later lesson explains.
:::

## Practice {#practice}

::exercise{slug="py-bank-account"}

::exercise{slug="py-predict-objects"}

::exercise{slug="py-fix-shared-tasks"}

::exercise{slug="py-is-a-or-has-a"}

::exercise{slug="py-shapes"}

## Check your knowledge {#check}

::knowledge-check
