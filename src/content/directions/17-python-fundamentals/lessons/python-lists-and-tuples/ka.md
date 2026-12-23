---
title: სიები და tuple-ები
summary: სია ბევრ მნიშვნელობას თანმიმდევრობით, ერთი სახელით ინახავს. ისწავლი ელემენტების დამატებას, წაშლასა და დახარისხებას, slice-ებს, მნიშვნელობების სახელებად დაშლას და იმას, როდის სჯობს tuple.
objectives:
  - სიის შექმნა, მისი ელემენტების წაკითხვა, შეცვლა, დამატება და წაშლა
  - სიის დახარისხება და sort-სა და sorted-ს შორის განსხვავების ახსნა
  - სიის ან tuple-ის რამდენიმე სახელად დაშლა (unpacking)
  - სიის კოპირება და იმის ახსნა, როდის იზიარებს ორი სახელი ერთ სიას
---

## რატომ ერთი სახელი ბევრი მნიშვნელობისთვის {#why}

ოცი ნივთის საყიდლების სიას ოცი ცვლადი არ უნდა სჭირდებოდეს. წინასწარ ისიც არ იცი, რამდენი ნივთი იქნება. **სია** (list) ნებისმიერი რაოდენობის მნიშვნელობას ინახავს განსაზღვრული თანმიმდევრობით, ციკლს კი ყველა მათგანის გავლა შეუძლია.

:::beginner
ელემენტები კვადრატულ ფრჩხილებში, მძიმეებით გამოყოფილი ჩაწერე. ინდექსები და slice-ები ისევე მუშაობს, როგორც სტრიქონებში:

```python title="shopping.py" runnable
items = ["bread", "milk", "cheese"]

print(items[0])  # bread
print(items[-1])  # cheese
print(len(items))  # 3
print("milk" in items)  # True
```

სტრიქონისგან განსხვავებით, სიის შეცვლა შეიძლება:

```python title="change.py" runnable
items = ["bread", "milk"]

items.append("eggs")
items[0] = "rolls"
print(items)  # ['rolls', 'milk', 'eggs']

items.remove("milk")
print(items)  # ['rolls', 'eggs']
```

`append` ერთ ელემენტს ბოლოში ამატებს. `remove` შლის პირველ ელემენტს, რომელსაც ეს მნიშვნელობა აქვს.

შედეგების შესაგროვებლად ცარიელი სიით დაიწყე და ციკლში დაამატე:

```python runnable
prices = [10, 25, 8, 40]
expensive = []

for price in prices:
    if price > 20:
        expensive.append(price)

print(expensive)  # [25, 40]
```
:::

:::deep

## სახელები სიას იზიარებენ {#sharing}

მინიჭება იმავე სიას მეორე სახელს უკავშირებს. ახალ სიას ქმნის სრული slice, `list(a)` ან `a.copy()`. სამივე **ზედაპირული** (shallow) ასლია: სიის შიგნით მოთავსებული სიები ისევ საერთოა. `copy.deepcopy` ყველა დონეს აკოპირებს.

```python runnable
a = [1, [2, 3]]
b = a
c = a.copy()

a.append(4)
a[1].append(99)
print(b)  # [1, [2, 3, 99], 4]
print(c)  # [1, [2, 3, 99]]
```

იგივე მიზეზი ხსნის ცნობილ მოულოდნელობას: `[[0] * 3] * 2` ერთსა და იმავე შიდა სიას ორჯერ შეიცავს, ამიტომ ერთი მწკრივის შეცვლა ორივეს ცვლის.

## რა ჯდება ოპერაცია {#cost}

სია მიმართვების მასივია. ინდექსით წაკითხვასა და `append`-ს საშუალოდ მუდმივი დრო სჭირდება. `insert(0, x)`, `pop(0)` და `x in items` ელემენტებს სათითაოდ ეხება, ამიტომ სიის ზრდასთან ერთად ნელდება. რიგისთვის `collections.deque` გამოიყენე, ხოლო თუ ბევრჯერ ამოწმებ, არის თუ არა ელემენტი შიგნით, `set`.

## Tuple გასაღებიც შეიძლება იყოს {#hashable}

თუ tuple-ის ყველა ელემენტი immutable-ია, მას ჰეში აქვს, ამიტომ dictionary-ის გასაღები ან set-ის წევრი შეიძლება იყოს. სია ამას ვერ შეძლებს. Tuple მხოლოდ საკუთარ დონეზეა უცვლელი: მის შიგნით მოთავსებული სია მაინც შეიძლება შეიცვალოს და ასეთ tuple-ს ჰეში არ აქვს.
:::

## ყველაზე მნიშვნელოვანი მეთოდები {#methods}

| გამოძახება         | შედეგი                                              |
| ------------------ | --------------------------------------------------- |
| `append(x)`        | `x`-ს ბოლოში ამატებს                                |
| `extend(other)`    | სხვა სიის ყველა ელემენტს ამატებს                    |
| `insert(i, x)`     | `x`-ს `i` პოზიციის წინ სვამს                        |
| `pop()`            | ბოლო ელემენტს შლის და აბრუნებს                      |
| `remove(x)`        | პირველ `x`-ს შლის ან `ValueError`-ს იწვევს          |
| `index(x)`         | პირველი `x`-ის პოზიცია                              |
| `count(x)`         | რამდენჯერ გვხვდება `x`                              |

`sum`, `min`, `max` და `len` ფუნქციებია, რომლებიც სიას არგუმენტად იღებს:

```python runnable
temperatures = [18, 24, 21]

print(sum(temperatures))  # 63
print(max(temperatures))  # 24
print(sum(temperatures) / len(temperatures))  # 21.0
```

## დახარისხება {#sorting}

`sorted` ახალ, დახარისხებულ სიას აბრუნებს. მეთოდი `sort` კი თავად სიას ცვლის და `None`-ს აბრუნებს.

```python title="sorting.py" runnable
names = ["Giorgi", "Ana", "Nino"]

print(sorted(names))  # ['Ana', 'Giorgi', 'Nino']
print(names)  # ['Giorgi', 'Ana', 'Nino']

names.sort(reverse=True)
print(names)  # ['Nino', 'Giorgi', 'Ana']
print(sorted(names, key=len))  # ['Ana', 'Nino', 'Giorgi']
```

`key` ფუნქციას იღებს, რომელიც თითოეული ელემენტისთვის გამოიძახება. Python შემდეგ მიღებული შედეგებით ახარისხებს, აქ სახელის სიგრძით.

## Tuple და unpacking {#tuples}

**Tuple** მიმდევრობაა, რომლის შეცვლაც შეუძლებელია. ის გამოდგება მნიშვნელობებისთვის, რომლებიც ერთად ქმნის ერთ მთლიანს, მაგალითად წერტილის ორი კოორდინატისთვის. ჩვეულებრივ მრგვალ ფრჩხილებს წერენ, მაგრამ tuple-ს მძიმეები ქმნის:

```python title="point.py" runnable
point = (3, 7)
x, y = point

print(x)  # 3
print(y)  # 7
```

მეორე ხაზი tuple-ს **შლის** (unpacking): თითოეული სახელი თითო ელემენტს იღებს. ასე ორი მნიშვნელობის გაცვლაც შეიძლება დამხმარე ცვლადის გარეშე, ვარსკვლავი კი დარჩენილ ელემენტებს აგროვებს:

```python runnable
a, b = 1, 2
a, b = b, a
print(a, b)  # 2 1

first, *rest = [10, 20, 30]
print(first)  # 10
print(rest)  # [20, 30]
```

Unpacking განსაკუთრებით ციკლებშია სასარგებლო. `zip` ორ სიას აწყვილებს:

```python runnable
products = ["tea", "coffee"]
prices = [3, 5]

for product, price in zip(products, prices):
    print(f"{product}: {price}")
```

სია გამოიყენე ერთნაირი სახის ბევრი ნივთისთვის, რომელთა რაოდენობაც შეიძლება შეიცვალოს. Tuple კი პატარა, ფიქსირებული ჯგუფისთვის, რომელშიც თითოეულ პოზიციას საკუთარი მნიშვნელობა აქვს.

:::note[თუ JavaScript იცი]
- `append`, `pop()` და `len(items)` შეესაბამება `push`-ს, `pop()`-სა და `items.length`-ს.
- `sorted` რიცხვებს რიცხვებად ადარებს. JavaScript-ის `sort` ნაგულისხმევად მათ ტექსტად ადარებს.
- `==` ორი სიის შიგთავსს ადარებს. იმის გასაგებად, ერთი და იგივე ობიექტია თუ არა, `is` გამოიყენე.
- სიის გარეთ წაკითხვა `IndexError`-ს იწვევს, სიის გარეთ მინიჭება კი სიას არ აგრძელებს.
- Unpacking-ისას სახელებისა და მნიშვნელობების რაოდენობა უნდა ემთხვეოდეს, თორემ `ValueError` ჩნდება.
:::

## რეალურ პროგრამაში {#uses}

```python title="ranking.py" runnable
results = [("Nino", 82), ("Giorgi", 95), ("Ana", 78)]

ranking = []
for name, points in results:
    ranking.append((points, name))
ranking.sort(reverse=True)

for place, (points, name) in enumerate(ranking, start=1):
    print(f"{place}. {name}: {points}")
```

Tuple-ები მარცხნიდან მარჯვნივ შედარდება. რადგან ქულა პირველ ადგილზეა, რეიტინგი ქულებით ხარისხდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[sort-ის შედეგის შენახვა]
`items = items.sort()` `items`-ს `None`-ს ანიჭებს. დაწერე მხოლოდ `items.sort()` ან გამოიყენე `items = sorted(items)`.
:::

:::mistake[კოპირება =-ით]
`backup = items` მეორე სახელია და არა ასლი. დაწერე `backup = items.copy()`.
:::

:::mistake[append extend-ის ნაცვლად]
`[1, 2].append([3, 4])` იძლევა `[1, 2, [3, 4]]`-ს. ელემენტების ცალ-ცალკე დასამატებლად `extend` გამოიყენე.
:::

:::mistake[ერთელემენტიანი tuple]
`(5)` უბრალოდ რიცხვი 5-ია. Tuple-ს მძიმე ქმნის: `(5,)`.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-top-scores"}

::exercise{slug="py-predict-shared-list"}

::exercise{slug="py-fix-sort-none"}

::exercise{slug="py-list-or-tuple"}

::exercise{slug="py-moving-average"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
