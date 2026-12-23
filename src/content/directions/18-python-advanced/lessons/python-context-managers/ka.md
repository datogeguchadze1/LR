---
title: Context manager-ები
summary: რაც გაიხსნა, უნდა დაიხუროს, მაშინაც კი, თუ შუაში რამე შეფერხდა. ამაზე with ბრძანება ზრუნავს. გამოიყენებ მზა context manager-ებს და დაწერ საკუთარს, კლასითაც და generator-ითაც.
objectives:
  - იმის ახსნა, რის გარანტიას იძლევა with
  - Context manager-ების გამოყენება ფაილებისა და დროებითი ცვლილებებისთვის
  - Context manager-ის დაწერა contextlib-ით
  - კლასის დაწერა __enter__-ითა და __exit__-ით
---

## რატომ იმსახურებს დასუფთავება საკუთარ ბრძანებას {#why}

ფაილები, კავშირები და lock-ები უკან უნდა დააბრუნო. დამხურავი ხაზი ადვილად გვავიწყდება და თუნდაც ეწეროს, მანამდე მომხდარი შეცდომის გამო შეიძლება არც შესრულდეს. `with` დასასრულს დასაწყისზე აბამს: ვინც ერთს წერს, მეორეს ავტომატურად იღებს.

:::beginner
`with` რაღაცას ხსნის, `as`-ით სახელს აძლევს და ხურავს, როგორც კი შეწეული ბლოკი მთავრდება:

```python title="file.py" runnable
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("milk\nbread\n")

print(file.closed)  # True

with open("notes.txt", encoding="utf-8") as file:
    for line in file:
        print(line.strip())
```

ფაილი ბოლო შეწეული ხაზის შემდეგ იხურება, როგორც არ უნდა დამთავრდეს ბლოკი. `with`-ის გარეშე ამის დაწერა თავად მოგიწევდა:

```python title="without-with.py" runnable
file = open("notes.txt", "w", encoding="utf-8")
try:
    file.write("milk\n")
finally:
    file.close()

print(file.closed)  # True
```

ობიექტებს, რომლებიც `with`-თან მუშაობს, **context manager** ჰქვია.
:::

:::deep

## რას აკეთებს სინამდვილეში with {#protocol}

`with manager as name:` იძახებს `manager.__enter__()`-ს და შედეგს `name`-ს აბამს. ბოლოს იძახებს `manager.__exit__(kind, error, traceback)`-ს. თუ exception არ მომხდარა, სამივე `None`-ია. თუ `__exit__` ჭეშმარიტ მნიშვნელობას აბრუნებს, exception დამუშავებულად ითვლება და ზემოთ აღარ გადადის. `None` მას ატარებს, რაც თითქმის ყოველთვის სწორია.

`__exit__` მხოლოდ მაშინ სრულდება, თუ `__enter__` წარმატებით დასრულდა. თუ გახსნა ვერ მოხერხდა, დასახურიც არაფერია.

## ხელახალი გამოყენება {#reusable}

`@contextmanager`-ით შექმნილ context manager-ში შესვლა მხოლოდ ერთხელ შეიძლება, რადგან მის უკან generator დგას. ფუნქციის decorator-ად ის მრავალჯერ მუშაობს, რადგან ყოველ გამოძახებაზე ახალი იქმნება. `threading.Lock` კი იმდენ `with`-ში შეგიძლია გამოიყენო, რამდენშიც გინდა.

## რამდენიმე რესურსი {#several}

`with a() as x, b() as y:` მარცხნიდან მარჯვნივ შედის და საპირისპირო თანმიმდევრობით გამოდის. თუ `b()` ვერ შესრულდა, `a` მაინც იხურება. როცა რაოდენობა მხოლოდ მუშაობისას ხდება ცნობილი, მათ `contextlib.ExitStack` აგროვებს:

```python runnable
from contextlib import ExitStack

with ExitStack() as stack:
    for name in ["database", "cache", "log"]:
        print("open", name)
        stack.callback(print, "close", name)
    print("work")
```

ასინქრონული რესურსებისთვის არსებობს `async with`, `__aenter__` და `__aexit__`.
:::

## შეცდომის შემთხვევაშიც {#errors}

ბლოკიდან exception-ით გამოვდივართ და დასუფთავება მაინც ხდება. თავად exception კი გზას აგრძელებს:

```python title="error.py" runnable
try:
    with open("data.txt", "w", encoding="utf-8") as file:
        file.write("first line\n")
        int("oops")
except ValueError:
    print("closed:", file.closed)  # closed: True

print(open("data.txt", encoding="utf-8").read().strip())  # first line
```

## საკუთარი context manager generator-ით {#contextmanager}

უმოკლესი გზაა `@contextmanager`. `yield`-მდე დაწერილი ყველაფერი შესვლისას სრულდება, მის შემდეგ დაწერილი კი გამოსვლისას:

```python title="section.py" runnable
from contextlib import contextmanager


@contextmanager
def section(title):
    print(f"--- {title}")
    try:
        yield
    finally:
        print("--- end")


with section("Report"):
    print("everything is fine")
```

`try` და `finally` მნიშვნელოვანია: ბლოკში მომხდარი exception `yield`-თან მოდის. `finally`-ის გარეშე დასუფთავება სწორედ იმ შემთხვევაში გამოიტოვებოდა, რომლისთვისაც არის განკუთვნილი.

`yield`-ის შემდეგ დაწერილი მნიშვნელობა `as`-ის შემდეგ მდგომ სახელს ეძლევა:

```python title="timer.py" runnable
from contextlib import contextmanager
from time import perf_counter


@contextmanager
def timer():
    result = {}
    start = perf_counter()
    try:
        yield result
    finally:
        result["seconds"] = perf_counter() - start


with timer() as t:
    sum(range(100_000))

print(t["seconds"] > 0)  # True
```

## საკუთარი context manager კლასით {#class}

კლასს ორი მეთოდი სჭირდება. მეტი საწერია, მაგრამ სასარგებლოა, თუ ობიექტს სხვა მეთოდებიც აქვს:

```python title="class.py" runnable
class Connection:
    def __init__(self, name):
        self.name = name

    def __enter__(self):
        print("connect to", self.name)
        return self

    def send(self, text):
        print("send:", text)

    def __exit__(self, kind, error, traceback):
        print("disconnect")


with Connection("printer") as printer:
    printer.send("page 1")
```

`__enter__` აბრუნებს იმას, რაც `as`-ის შემდეგ დგას, ჩვეულებრივ თავად ობიექტს.

## მზა დამხმარეები {#helpers}

```python title="contextlib.py" runnable
from contextlib import redirect_stdout, suppress
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

with suppress(FileNotFoundError):
    Path("missing.txt").unlink()

text = StringIO()
with redirect_stdout(text):
    print("captured")
print(text.getvalue().strip().upper())  # CAPTURED

with TemporaryDirectory() as folder:
    (Path(folder) / "a.txt").write_text("hi", encoding="utf-8")
    print(Path(folder).exists())  # True
print(Path(folder).exists())  # False
```

`suppress` ზუსტად იმ exception-ებს უგულებელყოფს, რომლებსაც დაასახელებ. `TemporaryDirectory` საქაღალდეს მთელი შიგთავსით შლის.

:::note[თუ JavaScript იცი]
- `with` ცვლის `try`-სა და `finally`-ს, რომლებსაც რესურსის გარშემო წერ. JavaScript-მა მსგავსი ხელსაწყო ახლახან მიიღო: `using` და `Symbol.dispose`.
- JavaScript-ის ძველ `with` ბრძანებასთან მას საერთო არაფერი აქვს.
- `with` ბლოკი საკუთარ scope-ს არ ქმნის. მასში შექმნილი სახელები შემდეგაც არსებობს.
:::

## რეალურ პროგრამაში {#uses}

ფაილის შენახვა სახიფათოა: თუ პროგრამა შუაში შეწყდა, ძველი ვერსია აღარ არის, ახალი კი არასრულია. ეს context manager ჯერ მეორე ფაილში წერს და მათ მხოლოდ მაშინ ცვლის, თუ ყველაფერი კარგად დასრულდა:

```python title="safe-write.py" runnable
from contextlib import contextmanager
from pathlib import Path


@contextmanager
def safe_write(path):
    path = Path(path)
    temporary = path.with_suffix(".tmp")
    try:
        with open(temporary, "w", encoding="utf-8") as file:
            yield file
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


Path("settings.txt").write_text("old", encoding="utf-8")
try:
    with safe_write("settings.txt") as file:
        file.write("half of the n")
        raise RuntimeError("power failure")
except RuntimeError:
    print(Path("settings.txt").read_text(encoding="utf-8"))  # old
```

## ხშირი შეცდომები {#mistakes}

:::mistake[რესურსის გამოყენება ბლოკის შემდეგ]
`with`-ის შემდეგ დაწერილი `file.read()` იწვევს `ValueError`-ს დახურული ფაილის შესახებ. რაც გჭირდება, ბლოკის მუშაობისას შეინახე.
:::

:::mistake[yield try-ისა და finally-ის გარეშე]
მაშინ `yield`-ის შემდეგ დაწერილი კოდი აღარ სრულდება, თუ ბლოკში შეცდომა მოხდა. ეს მხოლოდ შეცდომის დროს ჩანს, ამიტომ ადვილად გამოგვრჩება.
:::

:::mistake[__exit__-იდან True-ს შემთხვევით დაბრუნება]
ყველა exception ჩუმად ქრება, ბეჭდვითი შეცდომებიც კი. არაფერი დააბრუნო, თუ შეცდომის გადაყლაპვა ნამდვილად არ გინდა.
:::

:::mistake[return self-ის დავიწყება]
მის გარეშე `__enter__` `None`-ს აბრუნებს და `as`-ის შემდეგ მდგომი სახელიც `None`-ია.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-temporary-setting"}

::exercise{slug="py-predict-with"}

::exercise{slug="py-fix-cleanup"}

::exercise{slug="py-fill-context-class"}

::exercise{slug="py-transaction"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
