---
title: Dictionary-ები და set-ები
summary: Dictionary მნიშვნელობას გასაღებით პოულობს, მაგალითად ფასს პროდუქტის სახელით. ისწავლი dictionary-ის შექმნას, წაკითხვასა და შეცვლას, მისი მეშვეობით დათვლასა და დაჯგუფებას, უნიკალური მნიშვნელობებისთვის კი set-ს გამოიყენებ.
objectives:
  - Dictionary-ის შექმნა და ჩანაწერების წაკითხვა, დამატება, შეცვლა და წაშლა
  - არარსებული გასაღების დამუშავება in-ითა და get-ით
  - გასაღებებსა და მნიშვნელობებზე ციკლით გავლა და dictionary-ით დათვლა
  - Set-ის გამოყენება გამეორებების მოსაშორებლად და ჯგუფების შესადარებლად
---

## რატომ არ არის პოზიცია საკმარისი {#why}

სიაში მნიშვნელობას პოზიციით პოულობ. მაგრამ ვის ახსოვს, რომ ყავის ფასი მე-7 პოზიციაზეა? გინდა, რომ `"coffee"` მოითხოვო და ფასი მიიღო. **Dictionary** ზუსტად ამას აკეთებს: ნამდვილი ლექსიკონის მსგავსად, სიტყვიდან მის ჩანაწერამდე მიჰყავხარ.

:::beginner
Dictionary **გასაღებისა** (key) და **მნიშვნელობის** (value) წყვილებისგან შედგება. ისინი ფიგურულ ფრჩხილებში იწერება, გასაღებსა და მნიშვნელობას შორის კი ორწერტილი დგას:

```python title="prices.py" runnable
prices = {"coffee": 5, "tea": 3}

print(prices["coffee"])  # 5
print(len(prices))  # 2
print("tea" in prices)  # True
```

მნიშვნელობის წასაკითხად მისი გასაღები კვადრატულ ფრჩხილებში ჩაწერე. მინიჭებაც ასე ხდება. ახალი გასაღები ემატება, არსებული კი ახალ მნიშვნელობას იღებს:

```python title="update.py" runnable
prices = {"coffee": 5, "tea": 3}

prices["juice"] = 6
prices["tea"] = 4
del prices["coffee"]

print(prices)  # {'tea': 4, 'juice': 6}
```

ყოველი გასაღები მხოლოდ ერთხელ არსებობს. Dictionary-ით ერთი საგნის რამდენიმე თვისების აღწერაც მოსახერხებელია:

```python runnable
person = {"name": "Nino", "age": 27, "city": "Kutaisi"}

print(f"{person['name']} lives in {person['city']}")  # Nino lives in Kutaisi
```
:::

:::deep

## გასაღებს ჰეში სჭირდება {#hashing}

Dictionary ჰეშ-ცხრილია. Python გასაღებიდან რიცხვს, ანუ ჰეშს ითვლის და ჩანაწერთან თითქმის პირდაპირ მიდის. ამიტომ ძებნას საშუალოდ ერთნაირი დრო სჭირდება ათი და ათი მილიონი ჩანაწერის შემთხვევაშიც, სიაში კი `in` ელემენტებს სათითაოდ ამოწმებს.

გასაღები **hashable** უნდა იყოს. ასეთია რიცხვები, სტრიქონები და მათგან შედგენილი tuple-ები, სია და dictionary კი არა. მნიშვნელობა ნებისმიერი შეიძლება იყოს. ტოლი გასაღებები ერთი და იგივე გასაღებია, ამიტომ `1`, `1.0` და `True` ერთ ჩანაწერს იზიარებს.

```python runnable
grid = {(0, 0): "start", (2, 1): "goal"}
print(grid[(2, 1)])  # goal

print({1: "a", True: "b"})  # {1: 'b'}
grid[[0, 1]] = "wall"  # error
```

## View ყოველთვის მიმდინარე მდგომარეობას აჩვენებს {#views}

`keys()`, `values()` და `items()` view-ებს აბრუნებს და არა ასლებს. ისინი ყოველთვის მიმდინარე მდგომარეობას აჩვენებს. Dictionary-ზე გავლისას გასაღების დამატება ან წაშლა `RuntimeError`-ს იწვევს, ამიტომ წასაშლელად `list(d)`-ზე გაიარე.

## მზა დამხმარეები {#collections}

მოდულ `collections`-ში ხშირი ამოცანებისთვის განკუთვნილი dictionary-ებია. `Counter` ითვლის, `defaultdict` კი არარსებულ მნიშვნელობას შენ მიერ მითითებული ფუნქციის გამოძახებით ქმნის:

```python runnable
from collections import Counter, defaultdict

print(Counter("banana").most_common(2))  # [('a', 3), ('n', 2)]

groups = defaultdict(list)
for name in ["Ana", "Nino", "Avto"]:
    groups[name[0]].append(name)
print(dict(groups))  # {'A': ['Ana', 'Avto'], 'N': ['Nino']}
```
:::

## არარსებული გასაღები {#missing}

არარსებული გასაღების წაკითხვა `KeyError`-ს იწვევს. ჯერ `in`-ით შეამოწმე ან გამოიყენე `get`, რომელიც ამის ნაცვლად `None`-ს ან შენ მიერ არჩეულ მნიშვნელობას აბრუნებს:

```python title="stock.py" runnable
stock = {"apples": 12, "pears": 4}

print(stock.get("apples"))  # 12
print(stock.get("plums"))  # None
print(stock.get("plums", 0))  # 0
```

კვადრატული ფრჩხილები მაშინ გამოიყენე, როცა გასაღები აუცილებლად უნდა არსებობდეს, რადგან მაშინ შეცდომა სწორედ ის არის, რაც გინდა. `get` კი მაშინ, როცა გასაღების არარსებობა ჩვეულებრივი ამბავია.

## ციკლით გავლა {#looping}

Dictionary-ზე ციკლი მის გასაღებებს იძლევა. `items()` წყვილებს იძლევა, რომლებსაც ორ სახელად შლი:

```python title="menu.py" runnable
prices = {"coffee": 5, "tea": 3}

for product, price in prices.items():
    print(f"{product}: {price} GEL")

print(sum(prices.values()))  # 8
print(sorted(prices))  # ['coffee', 'tea']
```

ჩანაწერები იმ თანმიმდევრობით მოდის, რომლითაც დაემატა.

## დათვლა და დაჯგუფება {#counting}

`get` ნაგულისხმევი მნიშვნელობით 0 dictionary-ს მრიცხველად აქცევს:

```python title="votes.py" runnable
votes = ["yes", "no", "yes", "yes"]
result = {}

for vote in votes:
    result[vote] = result.get(vote, 0) + 1

print(result)  # {'yes': 3, 'no': 1}
```

პირველად ჩანაწერი არ არსებობს, ამიტომ `get` 0-ს აბრუნებს. შემდეგ კი უკვე დათვლილ რაოდენობას.

## Set {#sets}

**Set** თითოეულ მნიშვნელობას მაქსიმუმ ერთხელ შეიცავს და თანმიმდევრობა არ აქვს. ის ორი კითხვისთვისაა შექმნილი: არის თუ არა მნიშვნელობა მასში და რა აქვს ორ ჯგუფს საერთო?

```python title="sets.py" runnable
emails = ["a@x.ge", "b@x.ge", "a@x.ge"]
print(len(set(emails)))  # 2

monday = {"Nino", "Ana", "Luka"}
friday = {"Ana", "Luka", "Dato"}

print(sorted(monday & friday))  # ['Ana', 'Luka']
print(sorted(monday | friday))  # ['Ana', 'Dato', 'Luka', 'Nino']
print(sorted(monday - friday))  # ['Nino']
```

`&` იძლევა იმას, რაც ორივეშია, `|` ყველაფერს, `-` კი იმას, რაც მხოლოდ პირველშია. `add` მნიშვნელობას ამატებს, `discard` შლის. მაგალითებში `sorted` იმიტომ გამოიყენება, რომ set-ის დაბეჭდვის თანმიმდევრობა განსაზღვრული არ არის.

:::note[თუ JavaScript იცი]
- `dict` ყველაზე მეტად `Map`-ს ჰგავს: გასაღები რიცხვი ან tuple შეიძლება იყოს და ტიპს ინარჩუნებს. JavaScript-ის ობიექტში `1` `"1"`-ად იქცევა.
- ჩანაწერში გასაღებს ბრჭყალები სჭირდება: `{name: "Nino"}` ცვლადს `name` მოძებნიდა.
- `person.name` dictionary-ზე არ მუშაობს. დაწერე `person["name"]`.
- არარსებული გასაღები `undefined`-ის ნაცვლად `KeyError`-ს იწვევს. `get` `?? fallback`-ის შესატყვისია.
- `{**a, **b}` ან `a | b` ისე აერთიანებს, როგორც `{...a, ...b}`.
:::

## რეალურ პროგრამაში {#uses}

Dictionary-ები და სიები, როგორც წესი, ერთმანეთშია ჩადგმული. ვებსერვისიდან მიღებული მონაცემები ზუსტად ასე გამოიყურება:

```python title="orders.py" runnable
orders = [
    {"customer": "Nino", "total": 40},
    {"customer": "Luka", "total": 15},
    {"customer": "Nino", "total": 25},
]

spent = {}
for order in orders:
    name = order["customer"]
    spent[name] = spent.get(name, 0) + order["total"]

print(spent)  # {'Nino': 65, 'Luka': 15}
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ცარიელი set-ის შექმნა ფიგურული ფრჩხილებით]
`{}` ცარიელი dictionary-ა. ცარიელი set იწერება როგორც `set()`.
:::

:::mistake[Dictionary-ში მნიშვნელობის ძებნა]
`"Nino" in person` მხოლოდ გასაღებებს ამოწმებს. მნიშვნელობებისთვის დაწერე `"Nino" in person.values()`.
:::

:::mistake[წაშლა ციკლის დროს]
გავლისას ჩანაწერების რაოდენობის შეცვლა `RuntimeError`-ს იწვევს. გასაღებების ასლზე გაიარე: `for key in list(prices):`.
:::

:::mistake[Set-ის თანმიმდევრობაზე დაყრდნობა]
თანმიმდევრობა ყოველ გაშვებაზე შეიძლება განსხვავდებოდეს. როცა ის მნიშვნელოვანია, `sorted` გამოიყენე.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-word-count"}

::exercise{slug="py-predict-dict"}

::exercise{slug="py-fix-missing-key"}

::exercise{slug="py-fill-dict-loop"}

::exercise{slug="py-group-by-city"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
