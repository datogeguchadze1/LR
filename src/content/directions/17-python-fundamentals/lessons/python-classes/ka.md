---
title: კლასები და ობიექტები Python-ში
summary: კლასი მონაცემებს და მათთან მომუშავე ფუნქციებს ერთად ინახავს. შექმნი კლასებს ატრიბუტებითა და მეთოდებით, ობიექტებს გასაგებ გამოსახულებას მისცემ, მნიშვნელობებს property-ებით დაიცავ და კლასს მემკვიდრეობით გააფართოებ.
objectives:
  - კლასის დაწერა __init__-ით, ატრიბუტებითა და მეთოდებით
  - იმის ახსნა, რა არის self
  - ობიექტისთვის გასაგები ფორმის მიცემა __str__-ითა და __repr__-ით
  - არჩევანი მემკვიდრეობასა და კომპოზიციას შორის
---

## რატომ ეკუთვნის მონაცემები და ფუნქციები ერთმანეთს {#why}

ბიბლიოთეკის პროგრამაში წიგნები, წევრები და გაცემული წიგნებია. Dictionary-ების შემთხვევაში ყველა ფუნქციამ უნდა იცოდეს, რომელი გასაღებები აქვს წიგნს, უსათაურო წიგნს კი ვერაფერი აღკვეთს. **კლასი** ერთხელ აღწერს, რისგან შედგება წიგნი და რისი გაკეთება შეიძლება მასთან. ამ აღწერით იმდენ წიგნს შექმნი, რამდენიც გჭირდება.

:::beginner
კლასი გეგმაა, **ობიექტი** კი ამ გეგმით აგებული საგანი. მეთოდი `__init__` ობიექტის შექმნისას სრულდება და მის მონაცემებს ინახავს:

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

`Book("Twilight", 24)` ახალ ობიექტს ქმნის. `title` და `pages` მისი **ატრიბუტებია**, `is_long` კი **მეთოდი**, ანუ ფუნქცია, რომელიც ობიექტს ეკუთვნის.

`self` თავად ობიექტია. როცა წერ `story.is_long()`, Python `story`-ს `self`-ად გადასცემს. ამიტომ დგას `self` პირველ ადგილზე ყველა მეთოდის განსაზღვრაში, გამოძახებაში კი არა.

ყოველ ობიექტს საკუთარი მონაცემები აქვს. მეთოდებს მათი შეცვლა შეუძლია:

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

კლასის სახელში ყოველი სიტყვა დიდი ასოთი იწყება: `ShoppingCart`.
:::

:::deep

## როგორ იძებნება ატრიბუტი {#lookup}

`obj.name` ჯერ ობიექტში იძებნება, შემდეგ მის კლასში და მერე საბაზო კლასებში, იმ თანმიმდევრობით, რომელსაც `Class.__mro__` განსაზღვრავს. `self.name`-ისთვის მინიჭება ყოველთვის ობიექტში წერს. უშუალოდ კლასის ტანში განსაზღვრული სახელი **კლასის ატრიბუტია**, რომელსაც ყველა ობიექტი იზიარებს:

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

მინიჭებამ `rex`-ს საკუთარი ატრიბუტი მისცა. `append`-მა კი ის ერთადერთი სია შეცვალა, რომელსაც ყველა იზიარებს, რაც თითქმის არასდროს არის განზრახული. სიები `__init__`-ში შექმენი.

## სპეციალური მეთოდები {#dunder}

ოპერატორები და ჩაშენებული ფუნქციები იძახებს მეთოდებს, რომელთა სახელსაც ორივე მხარეს ორ-ორი ქვედა ტირე აქვს: `len(x)` იძახებს `__len__`-ს, `a == b` `__eq__`-ს, `a + b` `__add__`-ს, `x[i]` კი `__getitem__`-ს. შენს კლასებსაც შეუძლია ამ პროტოკოლებში მონაწილეობა:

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

კლასი, რომელიც `__eq__`-ს `__hash__`-ის გარეშე განსაზღვრავს, hashable აღარ არის, ამიტომ მისი ობიექტები გასაღებად ვერ გამოდგება.

## ობიექტზე მიბმული მეთოდი {#bound}

`story.is_long` ფრჩხილების გარეშე bound method-ია: ფუნქცია, რომელსაც თავისი `self` უკვე ახსოვს. შეგიძლია შეინახო ან callback-ად გადასცე და ის ისევ იმუშავებს, განსხვავებით JavaScript-ის ობიექტიდან ამოღებული მეთოდისგან.
:::

## გასაგები გამოსახულება {#repr}

დახმარების გარეშე `print` დაახლოებით ასეთ რამეს აჩვენებს: `<__main__.Book object at 0x...>`. ამას ორი სპეციალური მეთოდი ცვლის:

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

`__str__` მომხმარებლისთვისაა, `__repr__` კი დეველოპერისთვის. თუ მხოლოდ ერთს წერ, `__repr__` დაწერე, რადგან ის ორივე შემთხვევაში გამოიყენება.

## მნიშვნელობების დაცვა {#properties}

Python-ში private ატრიბუტები არ არსებობს. თავში დაწერილი ქვედა ტირე ამბობს: "შიდაა, გთხოვ, ხელი არ ახლო". **Property** გარედან ატრიბუტს ჰგავს, სინამდვილეში კი მეთოდს ასრულებს. ასე მნიშვნელობის გამოთვლა ან შემოწმება შეიძლება:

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

ჩვეულებრივი ატრიბუტებით დაიწყე. თუ მოგვიანებით შემოწმება დაგჭირდება, property ატრიბუტს ისე შეცვლის, რომ მისი გამომყენებელი კოდი უცვლელი დარჩება.

## მემკვიდრეობა {#inheritance}

კლასი შეიძლება სხვა კლასს დაეფუძნოს. ის ყველა მეთოდს იღებს და შეუძლია ზოგი დაამატოს ან შეცვალოს. `super()` საბაზო კლასის ვერსიას სწვდება:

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

ციკლს არ სჭირდება იცოდეს, რომელი სახის თანამშრომელი აქვს. სწორი მეთოდი ყოველ ობიექტს თან მოაქვს.

მემკვიდრეობა მხოლოდ მაშინ გამოიყენე, როცა წინადადება "გამყიდველი თანამშრომელი **არის**" ჭეშმარიტია. თუ ერთს მეორე უბრალოდ **აქვს**, როგორც მანქანას ძრავა, ატრიბუტში შეინახე. ამას **კომპოზიცია** ჰქვია და მისი შეცვლა უფრო ადვილია.

:::note[თუ JavaScript იცი]
- `__init__` შეესაბამება `constructor`-ს, `self` კი `this`-ს. `self` ჩვეულებრივი პარამეტრია, რომელიც უნდა დაწერო, და არასდროს იკარგება.
- ობიექტი `new`-ს გარეშე იქმნება.
- private `#fields` არ არსებობს, მხოლოდ ქვედა ტირის შეთანხმებაა.
- `@property` შეესაბამება `get`-ს, `@x.setter` კი `set`-ს.
- საკუთარი კლასისთვის `==`-ის განსაზღვრა `__eq__`-ით შეიძლება. მის გარეშე ორი ობიექტი მხოლოდ მაშინ არის ტოლი, თუ ერთი და იგივეა.
- კლასს რამდენიმე საბაზო კლასი შეიძლება ჰქონდეს.
:::

## რეალურ პროგრამაში {#uses}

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

კოდმა, რომელიც კალათას იყენებს, არ იცის, რომ შიგნით dictionary-ა. მოგვიანებით შეგიძლია ის ისე შეცვალო, რომ დანარჩენს არ შეეხო.

## ხშირი შეცდომები {#mistakes}

:::mistake[self-ის დავიწყება]
თუ განსაზღვრაში `self` არ არის, გამოძახება ჩერდება შეტყობინებით "takes 0 positional arguments but 1 was given". ეს ერთი არგუმენტი თავად ობიექტია. მეთოდში დაწერილი `value = 5` კი ლოკალურ ცვლადს ქმნის და არა ატრიბუტს.
:::

:::mistake[სიები კლასის ტანში]
მათ ყველა ობიექტი იზიარებს. `__init__`-ში შექმენი: `self.items = []`.
:::

:::mistake[super().__init__-ის გამოტოვება]
თუ ქვეკლასს საკუთარი `__init__` აქვს, საბაზო კლასისა თავისით არ სრულდება და მისი ატრიბუტები აკლია.
:::

:::mistake[კლასი ყველაფრისთვის]
კლასი, რომელსაც მხოლოდ `__init__` და ერთი მეთოდი აქვს, როგორც წესი, ფუნქცია უნდა იყოს. თუ ის მხოლოდ მონაცემებს ინახავს, dataclass უფრო მოკლეა. მას მოგვიანებით ცალკე გაკვეთილი ხსნის.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-bank-account"}

::exercise{slug="py-predict-objects"}

::exercise{slug="py-fix-shared-tasks"}

::exercise{slug="py-is-a-or-has-a"}

::exercise{slug="py-shapes"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
