---
title: Iterator-ები და generator-ები
summary: Generator მნიშვნელობებს სათითაოდ ქმნის, ზუსტად მაშინ, როცა საჭიროა. გაიგებ, რას აკეთებს სინამდვილეში for ციკლი, დაწერ ფუნქციებს yield-ით და დიდ ან უსასრულო მონაცემებს მეხსიერების გადავსების გარეშე დაამუშავებ.
objectives:
  - იმის ახსნა, რას აკეთებს iter, next და StopIteration
  - Generator ფუნქციების დაწერა yield-ით
  - Generator-ების დამუშავების ჯაჭვად შეერთება
  - itertools-ის ყველაზე მნიშვნელოვანი ხელსაწყოების გამოყენება
---

## რატომ ვქმნით მნიშვნელობებს სათითაოდ {#why}

ათგიგაბაიტიანი log ფაილი მეხსიერებაში არ ეტევა. მაგრამ მთლიანად ერთდროულად არც გჭირდება: საკმარისია ხაზი ხაზის მიყოლებით. Generator-ებით ასე მუშაობა ბუნებრივი ხდება. ციკლს ჩვეულებრივად წერ, მონაცემები კი მასში ნაწილ-ნაწილ გაედინება.

:::beginner
ჩვეულებრივი ფუნქცია ყველაფერს ითვლის და შედეგს ერთხელ აბრუნებს. **Generator ფუნქცია** `yield`-ს შეიცავს. ის ერთ მნიშვნელობას გასცემს, ჩერდება და იმავე ადგილიდან აგრძელებს, როცა მომდევნო მნიშვნელობას სთხოვენ:

```python title="countdown.py" runnable
def countdown(start):
    while start > 0:
        yield start
        start -= 1


for number in countdown(3):
    print(number)

print(list(countdown(5)))  # [5, 4, 3, 2, 1]
```

პაუზა კარგად ჩანს, როცა ორივე მხარე შეტყობინებებს ბეჭდავს:

```python title="pause.py" runnable
def two_values():
    print("first part")
    yield 1
    print("second part")
    yield 2


for value in two_values():
    print("received", value)
```

დააკვირდი შედეგის თანმიმდევრობას: ფუნქცია და ციკლი რიგრიგობით მუშაობს. ორ მნიშვნელობას შორის ფუნქციას სძინავს და ყველა თავისი ცვლადი ახსოვს.
:::

:::deep

## Generator როგორც coroutine {#send}

`yield` გამოსახულებაა და მნიშვნელობის მიღებაც შეუძლია: `gen.send(x)` generator-ს აგრძელებს და `yield`-ის მნიშვნელობა `x` ხდება. `gen.throw(error)` გაჩერების ადგილას exception-ს იწვევს, `gen.close()` კი იქ `GeneratorExit`-ს, რომ `finally` ბლოკები შესრულდეს. ასინქრონული Python სწორედ ამ მექანიზმიდან განვითარდა.

```python runnable
def running_average():
    total = count = 0
    average = None
    while True:
        value = yield average
        total += value
        count += 1
        average = total / count


avg = running_average()
next(avg)
print(avg.send(10))  # 10.0
print(avg.send(20))  # 15.0
```

პირველი `next` generator-ს პირველ `yield`-მდე მიიყვანს, სადაც მას უკვე შეუძლია რაიმეს მიღება.

## return-ის მნიშვნელობა {#return-value}

Generator-ში `return value` მას ამთავრებს, მნიშვნელობა კი `StopIteration.value`-ში ინახება. `yield from` საქმეს სხვა generator-ს გადასცემს და სწორედ ამ მნიშვნელობას იძლევა. ასე რეკურსიული generator-ები მოკლე გამოდის:

```python runnable
def walk(tree):
    for item in tree:
        if isinstance(item, list):
            yield from walk(item)
        else:
            yield item


print(list(walk([1, [2, [3, 4]], 5])))  # [1, 2, 3, 4, 5]
```

## StopIteration generator-ის შიგნით {#pep479}

`StopIteration`, რომელიც generator-ის ტანიდან გარეთ გამოდის, `RuntimeError`-ად იქცევა. ამიტომ generator-ში უბრალოდ დაწერილი `next(it)` შეცდომაა, რომელიც თავის დროს ელოდება. მიეცი ნაგულისხმევი მნიშვნელობა, `next(it, None)`, ან დაიჭირე exception.
:::

## რას აკეთებს for ციკლი {#protocol}

ყველაფერი, რაზეც ციკლით გავლა შეიძლება, **iterable**-ია. `iter()` მისგან **iterator**-ს იღებს, `next()` კი iterator-ს მომდევნო მნიშვნელობას სთხოვს. როცა მნიშვნელობები აღარ რჩება, ის `StopIteration`-ს იწვევს და ციკლი მთავრდება:

```python title="protocol.py" runnable
letters = iter(["a", "b"])

print(next(letters))  # a
print(next(letters))  # b
print(next(letters, "nothing left"))  # nothing left
next(letters)  # error
```

სიაზე ციკლით რამდენჯერაც გინდა, იმდენჯერ გაივლი, რადგან ყოველი ციკლი ახალ iterator-ს იღებს. Generator თავად არის საკუთარი iterator და მხოლოდ ერთხელ გამოიყენება.

შენი კლასები iterable `__iter__`-ით ხდება. ყველაზე მარტივია მისი generator-ად დაწერა:

```python title="playlist.py" runnable
class Playlist:
    def __init__(self, *songs):
        self.songs = songs

    def __iter__(self):
        for song in self.songs:
            yield song.title()


mix = Playlist("suliko", "tbiliso")
print(list(mix))  # ['Suliko', 'Tbiliso']
print(list(mix))  # ['Suliko', 'Tbiliso']
```

## უსასრულო მიმდევრობები {#endless}

რადგან მხოლოდ მოთხოვნილი მნიშვნელობები იქმნება, generator შეიძლება უსასრულო იყოს. მის ნაწილს `islice` იღებს:

```python title="endless.py" runnable
from itertools import islice


def fibonacci():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b


print(list(islice(fibonacci(), 8)))  # [0, 1, 1, 2, 3, 5, 8, 13]
print(next(n for n in fibonacci() if n > 100))  # 144
```

## დამუშავების ჯაჭვი {#pipelines}

Generator-ების ერთმანეთის უკან დალაგება შეიძლება. ყოველი საფეხური ერთ საქმეს აკეთებს და ყველა მათგანში ერთდროულად მხოლოდ ერთი ხაზი გადის:

```python title="pipeline.py" runnable
def read_lines(text):
    for line in text.splitlines():
        yield line.strip()


def only_errors(lines):
    for line in lines:
        if line.startswith("ERROR"):
            yield line


def messages(lines):
    for line in lines:
        yield line.split(": ", 1)[1]


log = """INFO: start
ERROR: disk full
INFO: retry
ERROR: network down"""

for message in messages(only_errors(read_lines(log))):
    print(message)
```

`text.splitlines()` გახსნილი ფაილით შეცვალე და იგივე პროგრამა ნებისმიერი ზომის ფაილზე იმუშავებს.

## itertools-ის ხელსაწყოები {#itertools}

```python title="itertools.py" runnable
from itertools import batched, chain, combinations, count, pairwise

print(list(chain([1, 2], [3])))  # [1, 2, 3]
print(list(pairwise([1, 4, 9])))  # [(1, 4), (4, 9)]
print(list(batched("abcde", 2)))  # [('a', 'b'), ('c', 'd'), ('e',)]
print(list(combinations(["A", "B", "C"], 2)))  # [('A', 'B'), ('A', 'C'), ('B', 'C')]

for number, name in zip(count(1), ["Nino", "Luka"]):
    print(number, name)
```

:::note[თუ JavaScript იცი]
- `yield`-იანი `def` შეესაბამება `function*`-ს. ვარსკვლავი არ იწერება: ფუნქციას generator-ად მხოლოდ `yield` აქცევს.
- `next(it)` თავად მნიშვნელობას აბრუნებს და არა ობიექტს `value`-თი და `done`-ით. დასასრული exception-ია.
- `yield from` შეესაბამება `yield*`-ს.
- `__iter__` ასრულებს `[Symbol.iterator]`-ის როლს.
- Python-ში ეს სტილი ყოველდღიურია: `range`, `zip`, `enumerate`, `map` და გახსნილი ფაილები ყველა ზარმაცია, ანუ მნიშვნელობებს მოთხოვნისას იძლევა.
:::

## რეალურ პროგრამაში {#uses}

ბევრი სერვისი შედეგებს გვერდებად იძლევა. Generator ამას დანარჩენ პროგრამას უმალავს:

```python title="pages.py" runnable
DATA = [f"user{n}" for n in range(1, 8)]


def fetch_page(page, size=3):
    print(f"loading page {page}")
    return DATA[page * size : (page + 1) * size]


def all_users():
    page = 0
    while users := fetch_page(page):
        yield from users
        page += 1


for user in all_users():
    print(user)
    if user == "user4":
        break
```

მხოლოდ ორი გვერდი იტვირთება, რადგან მესამეს არავინ ითხოვს.

## ხშირი შეცდომები {#mistakes}

:::mistake[Generator-ის მეორედ გამოყენება]
პირველი ციკლის შემდეგ ის ცარიელია და მეორე ციკლი არაფერს აკეთებს, თანაც შეცდომის გარეშე. ფუნქცია ხელახლა გამოიძახე ან მნიშვნელობები სიაში შეინახე.
:::

:::mistake[იმის მოლოდინი, რომ კოდი გამოძახებისას შესრულდება]
`countdown(3)` ტანის არცერთ ხაზს არ ასრულებს. არგუმენტების შემოწმებაც მხოლოდ პირველ `next`-ზე ხდება. თუ ის მაშინვე გჭირდება, ჩვეულებრივ ფუნქციაში ჩაწერე, რომელიც generator-ს აბრუნებს.
:::

:::mistake[len generator-ზე]
Generator-მა არ იცის, რამდენი მნიშვნელობა მოჰყვება. დათვალე `sum(1 for _ in gen)`-ით, მაგრამ გახსოვდეს, რომ ეს მას ამოწურავს.
:::

:::mistake[list უსასრულო generator-ზე]
`list(fibonacci())` არასდროს მთავრდება. შეზღუდე `islice`-ით ან `takewhile`-ით.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-batches"}

::exercise{slug="py-predict-generator"}

::exercise{slug="py-fix-exhausted"}

::exercise{slug="py-fill-yield"}

::exercise{slug="py-running-total"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
