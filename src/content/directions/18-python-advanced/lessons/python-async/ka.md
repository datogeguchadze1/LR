---
title: ასინქრონული Python
summary: პროგრამა, რომელიც ოც გვერდს ტვირთავს, დროის უმეტეს ნაწილს ლოდინში ატარებს. asyncio-თი ის ყველას ერთდროულად ელოდება. დაწერ coroutine-ებს, გაუშვებ მათ ერთად, შეზღუდავ მათ რაოდენობას და შეაჩერებ იმას, რაც ზედმეტად დიდხანს გრძელდება.
objectives:
  - Coroutine-ების დაწერა async-ითა და await-ით და მათი გაშვება
  - რამდენიმე ამოცანის ერთდროულად შესრულება TaskGroup-ითა და gather-ით
  - დროის ლიმიტის დაწესება და ერთდროული ამოცანების რაოდენობის შეზღუდვა
  - არჩევანი asyncio-ს, thread-ებსა და პროცესებს შორის
---

## რატომ დაველოდოთ ერთდროულად {#why}

ერთ მოთხოვნას ნახევარი წამი სჭირდება და თითქმის მთელი ეს დრო პასუხის ლოდინია. ოცი მოთხოვნა ერთმანეთის მიყოლებით ათ წამს გრძელდება. არც მზარეული დგას ღუმელთან უქმად, ამასობაში სალათს ამზადებს. ასინქრონული კოდი იმავენაირად მუშაობს: სანამ ერთი ამოცანა ელოდება, მეორე სრულდება.

:::beginner
`async def` **coroutine**-ს განსაზღვრავს. მის შიგნით `await` აღნიშნავს ადგილებს, სადაც ის ელოდება. პროგრამას `asyncio.run` უშვებს:

```python title="hello.py" runnable
import asyncio


async def make_tea():
    print("water on")
    await asyncio.sleep(0.1)
    print("tea ready")
    return "tea"


async def main():
    drink = await make_tea()
    print("drinking", drink)


asyncio.run(main())
```

`asyncio.sleep` აქ ყველაფერს აღნიშნავს, რასაც დრო სჭირდება: მოთხოვნას, მონაცემთა ბაზას, ქსელიდან მიღებულ ფაილს.

ჯერჯერობით არაფერი აჩქარებულა. `gather` რამდენიმე coroutine-ს ერთად უშვებს და ყველას ელოდება:

```python title="together.py" runnable
import asyncio
from time import perf_counter


async def load(name, seconds):
    print("start", name)
    await asyncio.sleep(seconds)
    print("done", name)
    return name.upper()


async def main():
    start = perf_counter()
    results = await asyncio.gather(load("a", 0.2), load("b", 0.1), load("c", 0.15))
    print(results)  # ['A', 'B', 'C']
    print(perf_counter() - start < 0.4)  # True


asyncio.run(main())
```

სამივე მაშინვე იწყება და ლოდინის ხანგრძლივობის მიხედვით მთავრდება. ერთად იმდენ ხანს გრძელდება, რამდენსაც ყველაზე ნელი. შედეგები იმ თანმიმდევრობით მოდის, რომლითაც გამოძახებები დაწერე.
:::

:::deep

## ერთი thread, ერთი ციკლი {#event-loop}

**Event loop** ერთდროულად ზუსტად ერთ ამოცანას ასრულებს. ის მხოლოდ ისეთ `await`-ზე გადაერთვება, რომელსაც ნამდვილად სჭირდება ლოდინი. ორ ასეთ ადგილს შორის სხვა ამოცანა ვერ ჩაერევა, ამიტომ საზიარო მონაცემების ბევრ მარტივ ცვლილებას lock არ სჭირდება. მაგრამ სჭირდება ყველა ცვლილებას, რომლის შუაშიც `await` დგას.

ეს იმასაც ნიშნავს, რომ ორწამიანი გამოთვლა ან `time.sleep(2)` ყველაფერს აჩერებს. ასეთი საქმე `await asyncio.to_thread(function, ...)`-ში უნდა გაიტანო, ან პროცესებში, თუ გამოთვლითი სიმძლავრე სჭირდება.

## Coroutine მხოლოდ გეგმაა {#coroutine-objects}

`load("a", 1)` არაფერს ასრულებს. ის coroutine ობიექტს ქმნის და თუ მას არ გამოიყენებ, Python გაფრთხილებს: `coroutine 'load' was never awaited`. `await` მას მიმდინარე ამოცანის ნაწილად ასრულებს. `asyncio.create_task` კი ცალკე ამოცანად უშვებს, მიმდინარის გვერდით. ასეთი ამოცანა ცვლადში შეინახე: თავად ციკლს მასზე მხოლოდ სუსტი მითითება აქვს და ამოცანა შეიძლება შუა მუშაობისას გაქრეს.

## გაუქმება {#cancellation}

`task.cancel()` ამოცანაში, მის მიმდინარე `await`-თან, `CancelledError`-ს იწვევს. ის `BaseException`-იდან არის წარმოებული, რომ `except Exception`-მა შემთხვევით არ დაიჭიროს. თუ დასუფთავებისთვის იჭერ, ხელახლა გამოიწვიე. ამას ეყრდნობა დროის ლიმიტები და task group-ები.

## შეცდომები ჯგუფში {#exception-groups}

თუ `TaskGroup`-ის ერთ-ერთი ამოცანა ვერ შესრულდა, დანარჩენები უქმდება და ჯგუფი `ExceptionGroup`-ს იწვევს ყველა შეცდომით. მას ტიპის მიხედვით `except*` ამუშავებს:

```python runnable
import asyncio


async def fail(error):
    raise error


async def main():
    try:
        async with asyncio.TaskGroup() as group:
            group.create_task(fail(ValueError("bad number")))
            group.create_task(fail(OSError("no network")))
    except* ValueError as errors:
        print("values:", errors.exceptions[0])  # values: bad number
    except* OSError as errors:
        print("system:", errors.exceptions[0])  # system: no network


asyncio.run(main())
```
:::

## მიყოლებით თუ ერთად {#sequential}

ყოველი გამოძახების წინ დაწერილი `await` მიყოლებით შესრულებას ნიშნავს. ეს სწორია, როცა მეორე ნაბიჯს პირველის შედეგი სჭირდება. სხვა შემთხვევაში დრო იკარგება:

```python title="compare.py" runnable
import asyncio
from time import perf_counter


async def load(name):
    await asyncio.sleep(0.1)
    return name


async def main():
    start = perf_counter()
    for name in ["a", "b", "c"]:
        await load(name)
    print("one by one:", round(perf_counter() - start, 1))  # one by one: 0.3

    start = perf_counter()
    await asyncio.gather(*(load(name) for name in ["a", "b", "c"]))
    print("together:", round(perf_counter() - start, 1))  # together: 0.1


asyncio.run(main())
```

## Task group {#task-groups}

`TaskGroup` უფრო თანამედროვე გზაა. ყველა ამოცანა ბლოკში იწყება და ბლოკი მხოლოდ მაშინ მთავრდება, როცა ყველა დასრულდა. თუ ერთი ვერ შესრულდა, დანარჩენები უქმდება, ამიტომ შეუმჩნევლად არაფერი აგრძელებს მუშაობას:

```python title="group.py" runnable
import asyncio


async def load(name):
    await asyncio.sleep(0.05)
    return len(name)


async def main():
    async with asyncio.TaskGroup() as group:
        tasks = {name: group.create_task(load(name)) for name in ["tea", "coffee"]}
    print({name: task.result() for name, task in tasks.items()})  # {'tea': 3, 'coffee': 6}


asyncio.run(main())
```

თუ ერთი ამოცანის წარუმატებლობის მიუხედავად დანარჩენი შედეგები გინდა, გამოიყენე `gather(..., return_exceptions=True)`. ის exception-ებს შედეგების სიაში ათავსებს.

## დროის ლიმიტი {#timeout}

შენი პროგრამის გარეთ მდებარე რამეს უსასრულოდ არასდროს დაელოდო:

```python title="timeout.py" runnable
import asyncio


async def slow_answer():
    await asyncio.sleep(5)
    return "finally"


async def main():
    try:
        async with asyncio.timeout(0.1):
            print(await slow_answer())
    except TimeoutError:
        print("too slow")  # too slow


asyncio.run(main())
```

## არა ყველა ერთდროულად {#semaphore}

ათასი ერთდროული მოთხოვნა მეორე მხარეს გადატვირთავს. **Semaphore** მხოლოდ ფიქსირებულ რაოდენობას ატარებს:

```python title="semaphore.py" runnable
import asyncio

running = 0
highest = 0


async def load(number, limit):
    global running, highest
    async with limit:
        running += 1
        highest = max(highest, running)
        await asyncio.sleep(0.02)
        running -= 1
    return number


async def main():
    limit = asyncio.Semaphore(3)
    results = await asyncio.gather(*(load(n, limit) for n in range(10)))
    print(len(results), "loaded, at most", highest, "at once")  # 10 loaded, at most 3 at once


asyncio.run(main())
```

## Asyncio, thread-ები თუ პროცესები {#choosing}

| საქმე                                    | შესაფერისი ხელსაწყო                              |
| ---------------------------------------- | ------------------------------------------------ |
| ბევრი მოთხოვნა, კავშირი, ლოდინი          | `asyncio`                                        |
| `async`-ის გარეშე დაწერილი ბიბლიოთეკის რამდენიმე გამოძახება | thread-ები: `asyncio.to_thread`, `ThreadPoolExecutor` |
| მძიმე გამოთვლა რამდენიმე ბირთვზე         | პროცესები: `ProcessPoolExecutor`                 |

Python-ის ჩვეულებრივ ვერსიაში გლობალური lock Python-ის კოდის შესრულების უფლებას ერთდროულად მხოლოდ ერთ thread-ს აძლევს. ამიტომ thread-ები ლოდინისას გვშველის და არა გამოთვლისას. Python 3.14-დან ოფიციალურად არის მხარდაჭერილი ცალკე ვერსია ამ lock-ის გარეშე.

:::note[თუ JavaScript იცი]
- Coroutine გამოძახებისას არ იწყება, განსხვავებით `async` ფუნქციისგან. მას მხოლოდ `await` ან `create_task` ასრულებს.
- Event loop ყოველთვის არ არსებობს. `asyncio.run(main())` მას უშვებს და ბოლოს ხურავს.
- `gather` შეესაბამება `Promise.all`-ს, `gather(..., return_exceptions=True)` კი დაახლოებით `Promise.allSettled`-ს.
- `asyncio.timeout` საქმეს ნამდვილად აუქმებს. Promise, რომელმაც `Promise.race` წააგო, მუშაობას აგრძელებს.
- ბევრი ბიბლიოთეკა სინქრონულია. `requests` ციკლს ბლოკავს. გამოიყენე `httpx` ან `aiohttp`.
:::

## რეალურ პროგრამაში {#uses}

```python title="prices.py" runnable
import asyncio

SHOPS = {"North": (0.05, 12.5), "South": (0.02, 11.9), "East": (9, 10.0)}


async def ask(shop):
    seconds, price = SHOPS[shop]
    async with asyncio.timeout(0.2):
        await asyncio.sleep(seconds)
        return price


async def best_price():
    answers = await asyncio.gather(*(ask(s) for s in SHOPS), return_exceptions=True)
    prices = {s: a for s, a in zip(SHOPS, answers) if not isinstance(a, Exception)}
    shop = min(prices, key=prices.get)
    return shop, prices[shop]


print(asyncio.run(best_price()))  # ('South', 11.9)
```

ერთი მაღაზია დროულად არ პასუხობს. შედეგი მაინც მოდის, არაუგვიანეს 0.2 წამისა.

## ხშირი შეცდომები {#mistakes}

:::mistake[await-ის დავიწყება]
`result = load("a")` coroutine ობიექტს ინახავს და არა შედეგს. ტიპური ნიშნებია `<coroutine object ...>` შედეგში და გაფრთხილება "was never awaited".
:::

:::mistake[ციკლის დაბლოკვა]
`time.sleep(1)` ან ხანგრძლივი გამოთვლა ყველა ამოცანას აჩერებს. გამოიყენე `asyncio.sleep` ან საქმე `asyncio.to_thread`-ით გაიტანე.
:::

:::mistake[await ციკლში, როცა ნაბიჯები დამოუკიდებელია]
მაშინ ამოცანები ერთმანეთის მიყოლებით სრულდება და პროგრამა ისევ ისეთი ნელია. შეაგროვე ისინი და გამოიყენე `gather` ან `TaskGroup`.
:::

:::mistake[ყველაფრის ასინქრონულად დაწერა]
კოდი, რომელიც მხოლოდ ითვლის, ამით არაფერს იგებს. ასინქრონული კოდი მხოლოდ იქ ღირს, სადაც ბევრი ლოდინია.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-load-together"}

::exercise{slug="py-predict-async"}

::exercise{slug="py-fix-await"}

::exercise{slug="py-choose-concurrency"}

::exercise{slug="py-first-answers"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
