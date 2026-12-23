---
title: Type hint-ები
summary: Type hint ამბობს, რას ელოდება ფუნქცია და რას აბრუნებს. დაამატებ ანოტაციებს ფუნქციებსა და კოლექციებს, აღწერ მნიშვნელობებს, რომლებიც შეიძლება არ არსებობდეს, და გაიგებ, როგორ პოულობს type checker შეცდომებს პროგრამის გაშვებამდე.
objectives:
  - პარამეტრების, დაბრუნებული მნიშვნელობებისა და კოლექციების ანოტაცია
  - ალტერნატივებისა და არარსებული მნიშვნელობების აღწერა |-ით
  - იმის ახსნა, რას აკეთებს Python type hint-ებთან მუშაობისას
  - TypedDict-ის, Protocol-ისა და generic ფუნქციების გამოყენება
---

## რატომ ვამბობთ, რას ველოდებით {#why}

`def send(user, when)`: `user` სახელია, რიცხვი თუ ობიექტი? `when` თარიღია თუ ტექსტი? ტანის წაკითხვის გარეშე ვერავინ გაიგებს. Type hint-ები ამაზე პირველსავე ხაზში პასუხობს. მათ რედაქტორები მინიშნებებისთვის იყენებს, type checker კი პროექტის ყოველ გამოძახებას მათ ადარებს.

:::beginner
პარამეტრის შემდეგ ორწერტილი და ტიპი იწერება, ისრის `->` შემდეგ კი შედეგის ტიპი:

```python title="hints.py" runnable
def area(width: float, height: float) -> float:
    return width * height


def greet(name: str, polite: bool = False) -> str:
    return f"Good morning, {name}" if polite else f"Hi {name}"


print(area(2.5, 4))  # 10.0
print(greet("Nino", polite=True))  # Good morning, Nino
```

ერთი რამ მნიშვნელოვანია: თავად Python hint-ებს **არ ამოწმებს**. არასწორი გამოძახება მაინც სრულდება:

```python title="not-checked.py" runnable
def double(number: int) -> int:
    return number * 2


print(double("ab"))  # abab
```

შემოწმებას ცალკე პროგრამა აკეთებს, **type checker**, მაგალითად mypy ან Pyright. ბევრი რედაქტორი მას ფონურად უშვებს და შეცდომას წერისასვე ხაზს უსვამს. ზემოთ მოცემულ მაგალითზე ის იტყოდა: `Argument 1 to "double" has incompatible type "str"; expected "int"`.
:::

:::deep

## რა ხდება მუშაობისას {#runtime}

Hint-ები ინახება, მაგრამ შესრულებაზე გავლენას არ ახდენს. Python 3.14-დან ისინი მხოლოდ მაშინ ითვლება, როცა ვინმე მოითხოვს, ამიტომ კლასს შეუძლია ქვემოთ განსაზღვრული კლასი ბრჭყალების გარეშე ახსენოს. მათ `typing.get_type_hints` კითხულობს, Pydantic-ისა და FastAPI-ს მსგავსი ბიბლიოთეკები კი ამას მონაცემების ნამდვილი შემოწმებისა და გარდაქმნისთვის იყენებს.

```python runnable
from typing import get_type_hints


def area(width: float, height: float) -> float:
    return width * height


print(get_type_hints(area)["return"])  # <class 'float'>
```

## Protocol {#protocols}

`Protocol` აღწერს, რა უნდა შეეძლოს ობიექტს, საერთო საბაზო კლასის გარეშე. ეს duck typing-ის სტატიკური ფორმაა:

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

## სია ინვარიანტულია {#variance}

`list[int]` არ არის `list[float]`, რადგან მიმღებს შეეძლო `2.5`-ის დამატება. პარამეტრებისთვის, რომლებიც მხოლოდ იკითხება, უკეთესია `Sequence[float]` ან `Iterable[float]` მოდულიდან `collections.abc`. ისინი მეტს იღებს და თან გვპირდება, რომ არაფერი შეიცვლება.

## Any და object {#any}

`Any` შემოწმებას ორივე მიმართულებით თიშავს. `object`-იც ყველა მნიშვნელობას იღებს, მაგრამ მასთან არაფრის გაკეთების უფლებას არ იძლევა, სანამ ტიპს `isinstance`-ით არ დააზუსტებ. როცა არ იცი, რა მოვა, გულწრფელი არჩევანი `object`-ია.
:::

## კოლექციები {#collections}

კოლექციებში ელემენტების ტიპი კვადრატულ ფრჩხილებში იწერება:

```python title="collections.py" runnable
def average(numbers: list[float]) -> float:
    return sum(numbers) / len(numbers)


def longest(words: dict[str, int]) -> tuple[str, int]:
    word = max(words, key=len)
    return word, words[word]


print(average([1, 2, 6]))  # 3.0
print(longest({"tea": 3, "coffee": 5}))  # ('coffee', 5)
```

| Hint                        | მნიშვნელობა                                   |
| --------------------------- | --------------------------------------------- |
| `list[str]`                 | ტექსტების სია                                 |
| `dict[str, int]`            | გასაღებები ტექსტია, მნიშვნელობები მთელი რიცხვი |
| `tuple[str, int]`           | ზუსტად ორი, ამ ტიპების მნიშვნელობა            |
| `tuple[int, ...]`           | ნებისმიერი რაოდენობის მთელი რიცხვი            |
| `Iterable[str]`             | ყველაფერი, რაზეც ციკლით გავლა შეიძლება        |
| `Callable[[int], str]`      | ფუნქცია `int`-იდან `str`-ში                   |

`Iterable` და `Callable` მოდის მოდულიდან `collections.abc`.

## ეს, ის ან არაფერი {#unions}

`int | str` ორივეს უშვებს. `str | None` ამბობს, რომ მნიშვნელობა შეიძლება არ არსებობდეს. Checker მაშინ მოითხოვს, რომ ჯერ `None` დაამუშაო:

```python title="optional.py" runnable
def find_email(users: dict[str, str], name: str) -> str | None:
    return users.get(name)


email = find_email({"Nino": "n@example.ge"}, "Luka")
if email is None:
    print("not found")  # not found
else:
    print(email.upper())
```

`if`-ის გარეშე `email.upper()` შეცდომად აღინიშნებოდა. ასე იძებნება Python-ის პროგრამების ყველაზე ხშირი შეცდომა: `'NoneType' object has no attribute ...`. შემოწმების შემდეგ ხელსაწყომ იცის, რომ `email` არის `str`. ამას **narrowing**, ანუ ტიპის დაზუსტება ჰქვია.

თუ მხოლოდ გარკვეული მნიშვნელობებია დაშვებული, გამოიყენე `Literal["asc", "desc"]` მოდულიდან `typing`.

## ფიქსირებული ფორმის dictionary {#typeddict}

`dict[str, int]` არ ამბობს, რომელი გასაღებები არსებობს. `TypedDict` ამბობს, ობიექტი კი ჩვეულებრივ dictionary-დ რჩება:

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

## ტიპის სახელი და ტიპი პარამეტრად {#generics}

ბრძანება `type` გრძელ hint-ს სახელს აძლევს. კვადრატულ ფრჩხილებში ჩაწერილი ტიპის პარამეტრი შემავალსა და გამომავალს აკავშირებს: რაც სიაშია, ის გამოდის.

```python title="generic.py" runnable
type Prices = dict[str, float]


def cheapest(prices: Prices) -> str:
    return min(prices, key=lambda name: prices[name])


def first[T](items: list[T], default: T) -> T:
    return items[0] if items else default


print(cheapest({"tea": 3, "coffee": 5}))  # tea
print(first([7, 8], 0), first([], "none"))  # 7 none
```

`first([7, 8], 0)`-ისთვის checker-მა იცის, რომ შედეგი `int`-ია.

:::note[თუ JavaScript იცი]
- იდეა იგივეა, რაც TypeScript-ში, მაგრამ კომპილაციის ნაბიჯი არ არსებობს. Python hint-ებს კითხულობს და უგულებელყოფს.
- `str | None` შეესაბამება `string | null`-ს, `list[str]` `string[]`-ს, `dict[str, int]` კი `Record<string, number>`-ს.
- `Protocol` არის `interface`-ის შესატყვისი, `TypedDict` კი ჩვეულებრივი ობიექტის ფორმას აღწერს.
- ჩვეულებრივი კლასები სახელით ედარება ერთმანეთს და არა სტრუქტურით. სტრუქტურული მხოლოდ `Protocol`-ია.
- `def first[T](...)` შეესაბამება `function first<T>(...)`-ს.
:::

## რეალურ პროგრამაში {#uses}

ჯერ საზღვრები აღწერე: საჯარო ფუნქციები და ადგილები, სადაც მონაცემები პროგრამაში შემოდის. ლოკალურ ცვლადებს hint იშვიათად სჭირდება, რადგან checker მათ ტიპს თავად ადგენს. ხელსაწყო რეგულარულად გაუშვი:

```bash
python -m pip install mypy
python -m mypy --strict src
```

არსებულ პროექტში ერთი ფაილით დაიწყე. Hint-ები არასავალდებულოა, ამიტომ ანოტირებული და არაანოტირებული კოდი ერთად მუშაობს.

## ხშირი შეცდომები {#mistakes}

:::mistake[Hint-ის შემოწმებად ჩათვლა]
მომხმარებლის, ფაილის ან ქსელის მონაცემს ნებისმიერი ტიპი შეიძლება ჰქონდეს. Hint-ები მას არ ამოწმებს. შეამოწმე კოდით ან Pydantic-ის მსგავსი ბიბლიოთეკით.
:::

:::mistake[None-ის დამალვა]
`def find(name: str) -> str`, რომელიც ზოგჯერ `None`-ს აბრუნებს, ტყუილს ამბობს. დაწერე `str | None` და checker გამომძახებლებს დაეხმარება.
:::

:::mistake[ნაგულისხმევი მნიშვნელობის არასწორი hint]
`limit: int = None` საკუთარ თავს ეწინააღმდეგება. დაწერე `limit: int | None = None`.
:::

:::mistake[Any ყველგან]
`Any` checker-ს აჩუმებს, შეცდომა კი რჩება. გამოიყენე მხოლოდ იქ, სადაც ტიპის აღწერა ნამდვილად შეუძლებელია.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-annotate-functions"}

::exercise{slug="py-predict-hints"}

::exercise{slug="py-fix-none"}

::exercise{slug="py-choose-hints"}

::exercise{slug="py-check-types"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
