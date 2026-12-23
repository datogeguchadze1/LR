---
title: Comprehension-ები
summary: ბევრი ციკლი მხოლოდ იმისთვის იწერება, რომ ძველი სიიდან ახალი ააწყოს. Comprehension ამას ერთი გასაგები ხაზით ამბობს. ისწავლი სიების გარდაქმნასა და გაფილტვრას, dictionary-ებისა და set-ების აწყობას და იმას, როდის სჯობს ჩვეულებრივი ციკლი.
objectives:
  - სიის ამწყობი ციკლის list comprehension-ად გადაქცევა
  - ელემენტების პირობით გაფილტვრა
  - Dictionary-ებისა და set-ების აწყობა comprehension-ით
  - იმის გადაწყვეტა, როდის იკითხება ჩვეულებრივი ციკლი უფრო ადვილად
---

## რატომ არსებობს მოკლე ფორმა {#why}

შექმენი ცარიელი სია, გაიარე ციკლით, დაამატე append-ით: ეს ხერხი უკვე ბევრჯერ დაგიწერია. სამი ხაზი იმას ამბობს, როგორ იქმნება სია, მკითხველს კი მხოლოდ ის აინტერესებს, რა არის მასში. Comprehension-ში აღწერა პირველ ადგილზე დგას.

:::beginner
აი, ერთი და იგივე შედეგი ორჯერ, ჯერ ციკლით და შემდეგ **list comprehension**-ით:

```python title="squares.py" runnable
numbers = [1, 2, 3, 4]

squares = []
for n in numbers:
    squares.append(n * n)
print(squares)  # [1, 4, 9, 16]

squares = [n * n for n in numbers]
print(squares)  # [1, 4, 9, 16]
```

მოკლე ფორმა შუიდან წაიკითხე: "`numbers`-ის ყოველი `n`-ისთვის აიღე `n * n`". კვადრატული ფრჩხილები ამბობს, რომ შედეგი სიაა.

ბოლოში მდგომი `if` მხოლოდ ზოგიერთ ელემენტს ტოვებს:

```python title="filter.py" runnable
prices = [10, 25, 8, 40]

expensive = [p for p in prices if p > 20]
print(expensive)  # [25, 40]

labels = [f"{p} GEL" for p in prices if p < 20]
print(labels)  # ['10 GEL', '8 GEL']
```

თანმიმდევრობა ყოველთვის ერთნაირია: რა ავიღოთ, საიდან და რა პირობით.
:::

:::deep

## Generator expression {#generators}

კვადრატული ფრჩხილების ნაცვლად მრგვალი **generator expression**-ს იძლევა. ის ელემენტებს სათითაოდ ქმნის და არცერთს ინახავს, ამიტომ მონაცემების მოცულობას მნიშვნელობა არ აქვს. როცა ის ფუნქციის ერთადერთი არგუმენტია, დამატებითი ფრჩხილები არ სჭირდება:

```python runnable
import sys

print(sum(n * n for n in range(1_000_000)))  # 333332833333500000
print(sys.getsizeof([n for n in range(10_000)]) > 30_000)  # True
print(sys.getsizeof(n for n in range(10_000)) < 1_000)  # True
```

Generator-ის გამოყენება მხოლოდ ერთხელ შეიძლება. `any` და `all` პირველივე ელემენტზე ჩერდება, რომელიც შედეგს წყვეტს.

## საკუთარი scope {#scope}

Comprehension-ის ციკლის ცვლადი მის გარეთ არ არსებობს და იმავე სახელის ცვლადს არ ცვლის. გარე scope-ში მხოლოდ `:=` წერს, რომელიც გამოსახულების შიგნით ანიჭებს. ის ერთი და იმავე მნიშვნელობის ორჯერ გამოთვლას გვარიდებს:

```python runnable
texts = ["12", " 7 ", "", "30"]

numbers = [int(clean) for t in texts if (clean := t.strip())]
print(numbers)  # [12, 7, 30]
```

## სიჩქარე {#speed}

List comprehension `append`-იან ციკლზე ოდნავ სწრაფია, რადგან მეთოდს ყოველ ჯერზე არ ეძებს და არ იძახებს. აირჩიე იმიტომ, რომ უფრო გასაგებია, და არა სიჩქარისთვის.
:::

## არჩევანი ორ მნიშვნელობას შორის {#conditional}

წყაროს შემდეგ მდგომი `if` ფილტრავს. `for`-ის **წინ** მდგომი `if` `else`-ით კი მნიშვნელობას ირჩევს და ყველა ელემენტს ტოვებს:

```python title="signs.py" runnable
temperatures = [4, -2, 7, -5]

print([t for t in temperatures if t > 0])  # [4, 7]
print([t if t > 0 else 0 for t in temperatures])  # [4, 0, 7, 0]
```

## Dictionary და set {#dicts}

ფიგურული ფრჩხილები `key: value`-თი dictionary-ს აწყობს, ერთი მნიშვნელობით კი set-ს:

```python title="dicts.py" runnable
names = ["Nino", "Ana", "Luka"]

lengths = {name: len(name) for name in names}
print(lengths)  # {'Nino': 4, 'Ana': 3, 'Luka': 4}

print(sorted({len(name) for name in names}))  # [3, 4]

prices = {"tea": 3, "coffee": 5}
doubled = {product: price * 2 for product, price in prices.items()}
print(doubled)  # {'tea': 6, 'coffee': 10}
```

## ჩადგმული მონაცემები {#nested}

ორი `for` ისე მუშაობს, როგორც ორი ჩადგმული ციკლი, ჯერ გარე იწერება. ასე სიების სიიდან ერთი ბრტყელი სია მიიღება:

```python title="flat.py" runnable
rows = [[1, 2], [3], [4, 5]]

flat = [value for row in rows for value in row]
print(flat)  # [1, 2, 3, 4, 5]
```

ორზე მეტი `for` ძნელად იკითხება. ამის ნაცვლად ციკლები დაწერე.

## any და all {#any-all}

ამ ფუნქციებთან ერთად კვადრატული ფრჩხილების გარეშე დაწერილი comprehension მთელ სიაზე დასმულ კითხვას პასუხობს:

```python runnable
ages = [27, 19, 34]

print(all(age >= 18 for age in ages))  # True
print(any(age > 60 for age in ages))  # False
print(sum(1 for age in ages if age > 20))  # 2
```

:::note[თუ JavaScript იცი]
- `[f(x) for x in items if test(x)]` ერთი ნაბიჯით აკეთებს იმას, რასაც `items.filter(test).map(f)`.
- `map` და `filter` Python-შიც არსებობს ფუნქციების სახით, მაგრამ comprehension უფრო მიღებულია.
- `any` და `all` შეესაბამება `some`-სა და `every`-ს.
- `Object.fromEntries(items.map(...))`-ის ნაცვლად იწერება `{x.id: x for x in items}`.
- მეთოდი `reduce` არ არსებობს. უმეტესად `sum`, `max` ან ციკლი უფრო გასაგებია. არის `functools.reduce`-იც.
:::

## რეალურ პროგრამაში {#uses}

```python title="report.py" runnable
orders = [
    {"customer": "Nino", "total": 40, "paid": True},
    {"customer": "Luka", "total": 15, "paid": False},
    {"customer": "Ana", "total": 25, "paid": True},
]

income = sum(order["total"] for order in orders if order["paid"])
debtors = [order["customer"] for order in orders if not order["paid"]]

print(income)  # 65
print(debtors)  # ['Luka']
```

## ხშირი შეცდომები {#mistakes}

:::mistake[Comprehension მხოლოდ მოქმედებისთვის]
`[print(x) for x in items]` `None`-ების უსარგებლო სიას აწყობს. თუ სია არ გჭირდება, ციკლი დაწერე.
:::

:::mistake[else ბოლოში]
`[x for x in items if x > 0 else 0]` `SyntaxError`-ია. `else`-იანი არჩევანი `for`-ის წინ იწერება.
:::

:::mistake[ერთ ხაზში ზედმეტის ჩატენვა]
თუ ხაზის ორჯერ წაკითხვა გჭირდება, ნაწილებს სახელები დაარქვი ან ციკლი გამოიყენე. ხშირად პირობის ფუნქციად გატანაც შველის: `[u for u in users if is_active(u)]`.
:::

:::mistake[Generator-ის ორჯერ გამოყენება]
`g = (n for n in items)`-ის შემდეგ მეორე `sum(g)` 0-ს იძლევა, რადგან generator უკვე ამოიწურა. თუ მნიშვნელობები ისევ გჭირდება, სია ააწყვე.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-clean-names"}

::exercise{slug="py-predict-comprehension"}

::exercise{slug="py-refactor-loop"}

::exercise{slug="py-fill-dict-comprehension"}

::exercise{slug="py-invert-tags"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
