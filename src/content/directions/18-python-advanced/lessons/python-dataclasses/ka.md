---
title: Dataclass-ები და enum-ები
summary: ბევრი კლასი მხოლოდ მონაცემებს ინახავს. Dataclass განმეორებად ნაწილს შენ მაგივრად წერს, enum კი არჩევანის ფიქსირებულ ნაკრებს ნამდვილ სახელებს აძლევს. განსაზღვრავ ორივეს, შექმნი უცვლელ ობიექტებს, შეადარებ და დაახარისხებ მათ.
objectives:
  - ხელით დაწერილი მონაცემთა კლასის @dataclass-ით ჩანაცვლება
  - default_factory-ის გამოყენება სიებისა და dictionary-ებისთვის
  - უცვლელი ობიექტების შექმნა frozen-ით
  - მნიშვნელობების ფიქსირებული ნაკრების აღწერა Enum-ით
---

## რატომ ვწეროთ ნაკლები {#why}

ხუთატრიბუტიან კლასში ყოველ სახელს მხოლოდ `__init__`-ში სამჯერ წერ. შემდეგ მოდის `__repr__` და `__eq__`, ყოველი ახალი ატრიბუტისას კი ყველა მათგანი უნდა შეცვალო. Dataclass-ს თითო ატრიბუტზე თითო ხაზი სჭირდება, დანარჩენი ავტომატურად იქმნება.

:::beginner
კლასის ზემოთ `@dataclass` იწერება, კლასში კი თითო ხაზი თითო ატრიბუტზე, თავისი ტიპით:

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

`__init__`, `__repr__` და `__eq__` შენ არ დაგიწერია, მაგრამ ისინი არსებობს. ნაგულისხმევი მნიშვნელობის მქონე ატრიბუტები ბოლოს დგას, როგორც ფუნქციის პარამეტრებში.

ეს ისევ ჩვეულებრივი კლასია და მეთოდების დამატება შეგიძლია:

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

## რა იქმნება ავტომატურად {#generated}

`@dataclass` კლასის ანოტაციებს კითხულობს და მათგან მეთოდებს ქმნის. ატრიბუტი type hint-ის გარეშე გამოტოვებულია და კლასის ჩვეულებრივ ატრიბუტად რჩება, რაც გავრცელებული ხაფანგია. თავად ტიპები არ მოწმდება. `fields(cls)` ჩამოთვლის, რა იპოვა decorator-მა, `field(repr=False, compare=False)` კი ატრიბუტს გამოსახულებიდან ან შედარებიდან ამოიღებს.

## Hash და ტოლობა {#hash}

ნაგულისხმევად dataclass-ს `__eq__` აქვს, ამიტომ მისი `__hash__` `None` ხდება: ცვალებადი ობიექტი ცუდი გასაღებია. `frozen=True`-ს შემთხვევაში hash ატრიბუტებისგან იქმნება. ის მხოლოდ მაშინ მუშაობს, თუ თავად ატრიბუტებიც hashable-ია.

`frozen` ზედაპირულია. გაყინულ ობიექტში მოთავსებული სიის შეცვლა მაინც შეიძლება, ამიტომ იქ tuple გამოიყენე.

```python runnable
from dataclasses import dataclass


@dataclass(frozen=True, slots=True)
class Point:
    x: int
    y: int


visited = {Point(0, 0), Point(1, 2), Point(0, 0)}
print(len(visited))  # 2
```

`slots=True` ატრიბუტებს dictionary-ს ნაცვლად ფიქსირებულ ადგილებში ინახავს. ეს ბევრი ობიექტის შემთხვევაში მეხსიერებას ზოგავს და არასწორად დაწერილ ატრიბუტს შეცდომად აქცევს.

## რომელი ტიპი ავირჩიოთ {#choosing}

ორი მნიშვნელობისთვის, რომლებიც მაშინვე იშლება, tuple საკმარისია. `NamedTuple` სახელებიანი tuple-ია და მისი დაშლაც შეიძლება. `TypedDict` უხდება მონაცემებს, რომლებიც dictionary-დ უნდა დარჩეს, მაგალითად JSON-ს. ყველაფრისთვის, რასაც წესები ან მეთოდები აქვს, საუკეთესო საწყისი dataclass-ია. თუ გარედან მოსული მონაცემები უნდა შემოწმდეს და გარდაიქმნას, აიღე Pydantic, რომლის მოდელებიც ძალიან ჰგავს.
:::

## სია ნაგულისხმევ მნიშვნელობად {#default-factory}

ნაგულისხმევ მნიშვნელობად დაწერილ სიას ყველა ობიექტი გაიზიარებდა. Dataclass ამაზე შეცდომით ამბობს უარს. `default_factory` ასახელებს ფუნქციას, რომელიც ყოველი ობიექტისთვის ახალ მნიშვნელობას ქმნის:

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

## უცვლელი ობიექტები {#frozen}

`frozen=True`-ს შემთხვევაში ატრიბუტის შეცვლა შექმნის შემდეგ შეუძლებელია. ასეთი ობიექტები უსაფრთხოდ შეგიძლია გააზიარო და dictionary-ს გასაღებად გამოიყენო. შეცვლილ ასლს `replace` ქმნის:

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

## შემოწმება და გამოთვლა {#post-init}

ავტომატურად შექმნილი `__init__` ბოლოს `__post_init__`-ს იძახებს, თუ ის არსებობს. შემოწმებების ადგილი აქ არის:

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

`init=False` ნიშნავს, რომ ატრიბუტი პარამეტრი არ არის.

## დახარისხება {#order}

`order=True` ობიექტებს tuple-ებივით ადარებს, ატრიბუტ-ატრიბუტ, ზემოდან ქვემოთ. თუ ხანდახან სხვანაირად დახარისხება გინდა, `key` უფრო მოქნილია:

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

## არჩევანის ფიქსირებული ნაკრები {#enums}

შეკვეთა ახალია, გადახდილი ან გაგზავნილი, სხვა ვარიანტი არ არსებობს. ჩვეულებრივ ტექსტებში `"payed"`-ის მსგავსი ბეჭდვითი შეცდომა შეუმჩნეველი რჩება. **Enum**-მა კი თავისი წევრები იცის:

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

`Status("sent")` ფაილიდან ან ფორმიდან მოსულ ტექსტს წევრად აქცევს, უცნობი ტექსტი კი `ValueError`-ს იწვევს.

:::note[თუ JavaScript იცი]
- Dataclass ჰგავს კლასს, რომლის კონსტრუქტორიც მხოლოდ პარამეტრებს ანიჭებს, მაგრამ ერთნაირი შიგთავსის ორი ობიექტი `==`-ით ტოლია.
- `replace(price, amount=15)` შეესაბამება `{ ...price, amount: 15 }`-ს.
- `frozen=True` შეესაბამება `Object.freeze`-ს, ერთი განსხვავებით: შეცვლის მცდელობა ყოველთვის შეცდომას იწვევს.
- რასაც Python-ში `Enum` აკეთებს, TypeScript-ში ტექსტების union-ით იწერება. მისი პირდაპირი შესატყვისი `Literal` იქნებოდა.
:::

## რეალურ პროგრამაში {#uses}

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

`asdict` ობიექტს dictionary-დ აქცევს, მაგალითად JSON-ად შესანახად. `StrEnum`-ის წევრები ამავე დროს ტექსტებიცაა, რაც იქ მოსახერხებელია.

## ხშირი შეცდომები {#mistakes}

:::mistake[ატრიბუტი ტიპის გარეშე]
Dataclass-ში `count = 0` ველი არ არის. ის `__init__`-ში არ ჩანს და ყველა ობიექტი იზიარებს. დაწერე `count: int = 0`.
:::

:::mistake[ტიპების შემოწმების მოლოდინი]
`Book(5, "many")` უპრობლემოდ მუშაობს. თუ მნიშვნელოვანია, `__post_init__`-ში შეამოწმე.
:::

:::mistake[ნაგულისხმევი მნიშვნელობა უნაგულისხმევო ველამდე]
ეს კლასის განსაზღვრისას `TypeError`-ს იწვევს. შეცვალე თანმიმდევრობა ან გამოიყენე `kw_only=True`.
:::

:::mistake[Enum-ის მის მნიშვნელობასთან შედარება]
ჩვეულებრივი `Enum`-ისთვის `Status.PAID == "paid"` არის `False`. შეადარე `Status.PAID`-ს ან გამოიყენე `StrEnum`.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-product-dataclass"}

::exercise{slug="py-predict-dataclass"}

::exercise{slug="py-fix-dataclass"}

::exercise{slug="py-choose-dataclass-options"}

::exercise{slug="py-order-workflow"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
