---
title: ფუნქციები Python-ში
summary: ფუნქცია საქმეს სახელს არქმევს, რომ ის ნებისმიერ ადგილას გამოიყენო. დაწერ ფუნქციებს პარამეტრებით, ნაგულისხმევი და დაბრუნებული მნიშვნელობებით და გაიგებ, რომელ სახელებს ხედავს ფუნქცია.
objectives:
  - ფუნქციის განსაზღვრა და გამოძახება პარამეტრებითა და ნაგულისხმევი მნიშვნელობებით
  - მნიშვნელობის დაბრუნებასა და დაბეჭდვას შორის განსხვავების ახსნა
  - პოზიციური და სახელიანი არგუმენტების, *args-ისა და **kwargs-ის გამოყენება
  - იმის განსაზღვრა, რომელ ცვლადს მიმართავს სახელი ფუნქციის შიგნით
---

## რატომ არის ფუნქცია მნიშვნელოვანი {#why}

წარმოიდგინე, რომ გადასახადიანი ფასი ხუთ ადგილას ითვლება. როცა განაკვეთი შეიცვლება, ხუთივე უნდა იპოვო. ფუნქცია წესს ერთ ადგილას ინახავს და სახელს არქმევს. დანარჩენი პროგრამა მხოლოდ იმას ამბობს, რა სჭირდება.

:::beginner
ფუნქციას `def` განსაზღვრავს. მას მოჰყვება სახელი, ფრჩხილებში **პარამეტრები**, ორწერტილი და შემდეგ შეწეული ხაზები, რომლებიც საქმეს აკეთებს:

```python title="area.py" runnable
def area(width, height):
    return width * height


print(area(4, 3))  # 12
print(area(10, 2))  # 20
```

აქ ორი ცალკე მომენტია. `def`-იანი ხაზები საქმეს მხოლოდ აღწერს. ის მაშინ სრულდება, როცა ფუნქციას **იძახებ**: `area(4, 3)`. მნიშვნელობები `4` და `3` **არგუმენტებია**, რომლებსაც პარამეტრები `width` და `height` იღებს.

`return` შედეგს გამოძახების ადგილას აბრუნებს. შეგიძლია შეინახო ან მასთან იანგარიშო:

```python runnable
def with_tax(price):
    return price * 1.2


total = with_tax(10) + with_tax(20)
print(total)  # 36.0
```

დაბეჭდვა სხვა რამეა. `print` მნიშვნელობას ადამიანს აჩვენებს, `return` კი პროგრამას აძლევს. ფუნქცია `return`-ის გარეშე `None`-ს აბრუნებს:

```python runnable
def show(price):
    print(price)


result = show(5)
print(result)  # None
```
:::

:::deep

## ნაგულისხმევი მნიშვნელობა ერთხელ იქმნება {#mutable-defaults}

Python ნაგულისხმევ მნიშვნელობას `def`-ის ხაზის შესრულებისას ითვლის და არა ყოველ გამოძახებაზე. ამიტომ ნაგულისხმევ მნიშვნელობად დაწერილ სიას ყველა გამოძახება იზიარებს. გამოიყენე `None` და სია შიგნით შექმენი:

```python runnable
def add_bad(item, items=[]):
    items.append(item)
    return items


def add(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items


print(add_bad(1), add_bad(2))  # [1, 2] [1, 2]
print(add(1), add(2))  # [1] [2]
```

## სახელის ძებნა: LEGB {#legb}

სახელს Python ჯერ ლოკალურ (**L**ocal) scope-ში ეძებს, შემდეგ გარე (**E**nclosing) ფუნქციებში, მერე მოდულის გლობალურ (**G**lobal) scope-ში და ბოლოს ჩაშენებულ (**B**uilt-in) სახელებში. ლოკალურია თუ არა სახელი, ფუნქციის კომპილაციისას წყდება: ტანში ერთი მინიჭებაც კი სახელს მთელ ფუნქციაში ლოკალურად აქცევს. ამიტომ ეს კოდი მინიჭებამდევე ჩერდება:

```python runnable
count = 0


def increase():
    count += 1  # error


increase()
```

წესს ცვლის `global count`, გარე ფუნქციის შემთხვევაში კი `nonlocal count`. თითქმის ყოველთვის უკეთესია პარამეტრი და დაბრუნებული მნიშვნელობა.

## არგუმენტი მინიჭებით გადაეცემა {#passing}

პარამეტრი გადაცემული ობიექტის ახალი სახელია. პარამეტრისთვის მინიჭება გამომძახებელზე არ მოქმედებს, სიის შეცვლა კი მისი მეშვეობით მოქმედებს.

## არგუმენტების გადაცემის კონტროლი {#markers}

`/`-მდე მდგომი პარამეტრების გადაცემა მხოლოდ პოზიციით შეიძლება, `*`-ის შემდეგ მდგომის კი მხოლოდ სახელით: `def resize(image, /, *, width)`. სახელიანი არგუმენტები გამოძახებას გასაგებს ხდის და პარამეტრების მოგვიანებით გადალაგების საშუალებას გაძლევს.
:::

## ნაგულისხმევი მნიშვნელობები და სახელიანი არგუმენტები {#defaults}

პარამეტრის გამოტოვება შეიძლება, თუ მას `=` აქვს. გამოძახებისას პარამეტრების დასახელებაც შეგიძლია, რაც გრძელ გამოძახებას უფრო გასაგებს ხდის:

```python title="greet.py" runnable
def greet(name, greeting="Hello", mark="!"):
    return f"{greeting}, {name}{mark}"


print(greet("Nino"))  # Hello, Nino!
print(greet("Nino", "Good morning"))  # Good morning, Nino!
print(greet("Nino", mark="."))  # Hello, Nino.
```

ნაგულისხმევი მნიშვნელობის მქონე პარამეტრები დანარჩენების შემდეგ იწერება, გამოძახებაში კი სახელიანი არგუმენტები ბოლოს დგას.

## ადრე დაბრუნება და რამდენიმე მნიშვნელობა {#return}

`return` ფუნქციას მაშინვე ამთავრებს. თუ განსაკუთრებულ შემთხვევებს თავიდანვე დაამუშავებ, ძირითადი ნაწილი მარტივი დარჩება:

```python title="average.py" runnable
def average(numbers):
    if not numbers:
        return None
    return sum(numbers) / len(numbers)


print(average([4, 8]))  # 6.0
print(average([]))  # None
```

მძიმეებით გამოყოფილი რამდენიმე მნიშვნელობა tuple-ად ბრუნდება, გამომძახებელს კი მისი დაშლა შეუძლია:

```python runnable
def split_time(minutes):
    return minutes // 60, minutes % 60


hours, rest = split_time(135)
print(hours, rest)  # 2 15
```

## ნებისმიერი რაოდენობის არგუმენტი {#args}

ერთვარსკვლავიანი პარამეტრი ყველა ზედმეტ პოზიციურ არგუმენტს tuple-ში აგროვებს. ორვარსკვლავიანი კი სახელიანებს dictionary-ში:

```python title="args.py" runnable
def total(*numbers):
    return sum(numbers)


def describe(name, **details):
    return f"{name}: {details}"


print(total(1, 2, 3))  # 6
print(describe("Nino", city="Batumi"))  # Nino: {'city': 'Batumi'}

values = [4, 5]
print(total(*values))  # 9
```

გამოძახებაში ვარსკვლავი პირიქით მოქმედებს: სიას ცალკეულ არგუმენტებად შლის.

## ლოკალური და გლობალური სახელები {#scope}

ფუნქციაში შექმნილი ცვლადი მხოლოდ იქ არსებობს და ფუნქციის დამთავრებისას ქრება. ფუნქციას გარშემო მდებარე ფაილის ცვლადების წაკითხვა შეუძლია, მინიჭება კი ახალ ლოკალურ ცვლადს ქმნის:

```python title="scope.py" runnable
city = "Tbilisi"


def move():
    city = "Batumi"
    return city


print(move())  # Batumi
print(city)  # Tbilisi
```

## ფუნქცია მნიშვნელობაა {#values}

ფუნქცია ფრჩხილების გარეშე ჩვეულებრივი მნიშვნელობაა და სხვა ფუნქციას შეგიძლია გადასცე. `lambda` პატარა უსახელო ფუნქციას წერს:

```python title="sort-key.py" runnable
people = [("Nino", 27), ("Ana", 19), ("Luka", 34)]


def age(person):
    return person[1]


print(sorted(people, key=age))  # [('Ana', 19), ('Nino', 27), ('Luka', 34)]
print(max(people, key=lambda p: p[1]))  # ('Luka', 34)
```

## ფუნქციის აღწერა {#docstrings}

ტანის პირველ ხაზში მდგომ ტექსტს **docstring** ჰქვია. მას რედაქტორები აჩვენებს, `help(function)` კი ბეჭდავს:

```python runnable
def with_tax(price, rate=0.18):
    """Return the price including tax."""
    return price * (1 + rate)


print(with_tax.__doc__)  # Return the price including tax.
```

:::note[თუ JavaScript იცი]
- არგუმენტების ნაკლები ან მეტი რაოდენობა `TypeError`-ს იწვევს. არაფერი ხდება `undefined`.
- პარამეტრების ობიექტს სახელიანი არგუმენტები ცვლის: `resize(image, width=200)`.
- ნაგულისხმევი მნიშვნელობა ერთხელ ითვლება და არა ყოველ გამოძახებაზე, როგორც JavaScript-ში.
- `lambda` მხოლოდ ერთ გამოსახულებას შეიცავს. დანარჩენი ყველაფრისთვის `def` გამოიყენე.
- `def` hoisting-ს არ განიცდის. ფუნქცია იმ ხაზიდან არსებობს, რომელიც მას განსაზღვრავს.
:::

## რეალურ პროგრამაში {#uses}

```python title="order.py" runnable
def subtotal(items):
    return sum(price * quantity for price, quantity in items)


def delivery(amount, free_from=50):
    return 0 if amount >= free_from else 5


def order_total(items):
    amount = subtotal(items)
    return amount + delivery(amount)


print(order_total([(12, 2), (8, 1)]))  # 37
print(order_total([(30, 2)]))  # 60
```

ყოველ წესს საკუთარი პატარა ფუნქცია აქვს. თუ მიწოდება სხვა თანხიდან გახდება უფასო, ერთი ხაზი შეიცვლება. `sum`-ის შიგნით მდგომი გამოსახულება მოკლე ჩანაწერია, რომელსაც comprehension-ების გაკვეთილი ხსნის.

## ხშირი შეცდომები {#mistakes}

:::mistake[დაბეჭდვა დაბრუნების ნაცვლად]
`total = show(5) + 1` `TypeError`-ით ჩერდება, რომელიც `NoneType`-ს ახსენებს, რადგან `show` მხოლოდ ბეჭდავს. დააბრუნე მნიშვნელობა და იქ დაბეჭდე, სადაც ფუნქციას იძახებ.
:::

:::mistake[ფრჩხილების დავიწყება]
`average` თავად ფუნქციაა, `average([4, 8])` კი მას იძახებს. თუ შედეგში `<function average at 0x...>` წერია, ფრჩხილები აკლია.
:::

:::mistake[სია ან dictionary ნაგულისხმევ მნიშვნელობად]
მას ყველა გამოძახება იზიარებს. დაწერე `items=None` და სია ფუნქციის შიგნით შექმენი.
:::

:::mistake[return ციკლის შიგნით]
ერთი დონით ზედმეტად შეწეული `return` ფუნქციას პირველივე გავლაზე ამთავრებს.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-delivery-cost"}

::exercise{slug="py-predict-scope"}

::exercise{slug="py-fix-shared-default"}

::exercise{slug="py-valid-calls"}

::exercise{slug="py-apply-discounts"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
