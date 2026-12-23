---
title: Decorator-ები
summary: Decorator ფუნქციას ქცევას უმატებს ისე, რომ მის კოდს არ ცვლის. გაიგებ, რა არის closure, დაწერ საკუთარ decorator-ებს არგუმენტებით და მათ გარეშე და გამოიყენებ სტანდარტული ბიბლიოთეკის მზა decorator-ებს.
objectives:
  - იმის ახსნა, რას აკეთებს ფუნქციის წინ დაწერილი @
  - ნებისმიერ არგუმენტებთან მომუშავე decorator-ის დაწერა
  - ისეთი decorator-ის დაწერა, რომელიც თავად იღებს არგუმენტებს
  - cache-ის, wraps-ისა და property-ის სათანადოდ გამოყენება
---

## რატომ არსებობს decorator {#why}

გინდა გაზომო, რამდენ ხანს სრულდება ათი ფუნქცია. შეგიძლია ყველას ერთი და იგივე ოთხი ხაზი დაუმატო და მერე ისევ წაშალო. ან გაზომვას ერთხელ დაწერ და ყოველი ფუნქციის ზემოთ ერთ ხაზს დაამატებ. ეს ერთი ხაზი decorator-ია. მათ ყველგან იყენებს ვებ ფრეიმვორკები, სატესტო ხელსაწყოები და სტანდარტული ბიბლიოთეკა.

:::beginner
ფუნქცია მნიშვნელობაა, ამიტომ ფუნქციას შეუძლია სხვა ფუნქცია მიიღოს და ახალი დააბრუნოს. **Decorator** სულ ეს არის:

```python title="first.py" runnable
def loud(function):
    def wrapper():
        return function().upper() + "!"

    return wrapper


def greet():
    return "hello"


greet = loud(greet)
print(greet())  # HELLO!
```

`wrapper` თავდაპირველ ფუნქციას იძახებს და შედეგს ცვლის. ამის შემდეგ სახელი `greet` უკვე wrapper-ს მიმართავს.

ხაზისთვის `greet = loud(greet)` Python-ს მოკლე ჩანაწერი აქვს. განსაზღვრის ზემოთ წერ `@loud`-ს:

```python title="at-sign.py" runnable
def loud(function):
    def wrapper():
        return function().upper() + "!"

    return wrapper


@loud
def greet():
    return "hello"


print(greet())  # HELLO!
```

ორივე პროგრამა ზუსტად ერთსა და იმავეს აკეთებს.
:::

:::deep

## Closure და გვიანი მიბმა {#closures}

Wrapper `function`-ს მას შემდეგაც ხედავს, რაც `loud` დასრულდა. ფუნქცია თავისი გარემოს ცვლადებთან ერთად **closure**-ია. ის ცვლადს იმახსოვრებს და არა იმ მომენტის მნიშვნელობას:

```python runnable
functions = [lambda: n for n in range(3)]
print([f() for f in functions])  # [2, 2, 2]

functions = [lambda n=n: n for n in range(3)]
print([f() for f in functions])  # [0, 1, 2]
```

ნაგულისხმევი მნიშვნელობა მაშინვე ითვლება და ამიტომ მიმდინარე რიცხვს ინახავს. გარე ფუნქციის ცვლადისთვის მინიჭება რომ შეძლო, ის `nonlocal`-ით უნდა გამოაცხადო.

## როდის სრულდება decorator {#import-time}

თავად decorator ერთხელ სრულდება, `def`-ის შესრულებისას, ჩვეულებრივ იმპორტის დროს. ყოველ გამოძახებაზე მხოლოდ wrapper მუშაობს. რამდენიმე decorator ქვემოდან ზემოთ გამოიყენება: `@b`-ს ზემოთ დაწერილი `@a` ნიშნავს `f = a(b(f))`.

Decorator-ს wrapper-ის დაბრუნება არ ევალება. შეუძლია ფუნქცია უცვლელად დააბრუნოს და მხოლოდ დაარეგისტრიროს. ვებ ფრეიმვორკები route-ებს სწორედ ასე აგროვებს.

## კლასი როგორც decorator და დეკორირებული კლასი {#class-decorators}

ნებისმიერი გამოძახებადი ობიექტი გამოდგება. ობიექტს `__call__`-ით მდგომარეობის ატრიბუტებში შენახვა შეუძლია. კლასის ზემოთ დაწერილი `@decorator` კი კლასს იღებს. ასე მუშაობს `@dataclass`: ის მეთოდებს ამატებს და იმავე კლასს აბრუნებს.
:::

## ნებისმიერი არგუმენტი და სწორი სახელი {#wraps}

სასარგებლო decorator ყველა ფუნქციას უნდა ერგებოდეს. `*args` და `**kwargs` ყველა არგუმენტს იღებს და გადასცემს. შედეგის დაბრუნებაც აუცილებელია:

```python title="log.py" runnable
from functools import wraps


def log_calls(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        result = function(*args, **kwargs)
        print(f"{function.__name__}{args} returned {result}")
        return result

    return wrapper


@log_calls
def add(a, b):
    """Add two numbers."""
    return a + b


add(2, 3)  # prints the call
print(add.__name__)  # add
print(add.__doc__)  # Add two numbers.
```

`@wraps(function)` ორიგინალის სახელსა და აღწერას აკოპირებს. მის გარეშე ყველა დეკორირებულ ფუნქციას `wrapper` ერქმეოდა და traceback და დოკუმენტაცია გამოუსადეგარი გახდებოდა.

## Decorator არგუმენტებით {#arguments}

`@repeat(3)` ჯერ `repeat(3)`-ს იძახებს და decorator სწორედ მისი შედეგია. ამიტომ კიდევ ერთი დონეა საჭირო:

```python title="repeat.py" runnable
from functools import wraps


def repeat(times):
    def decorator(function):
        @wraps(function)
        def wrapper(*args, **kwargs):
            for _ in range(times):
                result = function(*args, **kwargs)
            return result

        return wrapper

    return decorator


@repeat(3)
def knock():
    print("knock")


knock()
```

დონეები გარედან შიგნით წაიკითხე: `repeat` პარამეტრებს იღებს, `decorator` ფუნქციას, `wrapper` კი ყოველი გამოძახების არგუმენტებს.

## მზა decorator-ები {#builtin}

`cache` შედეგებს იმახსოვრებს. იმავე არგუმენტებით განმეორებითი გამოძახება ხელახლა აღარ ითვლის:

```python title="cache.py" runnable
from functools import cache


@cache
def fibonacci(n):
    return n if n < 2 else fibonacci(n - 1) + fibonacci(n - 2)


print(fibonacci(90))  # 2880067194370816120
print(fibonacci.cache_info().misses)  # 91
```

`@cache`-ის გარეშე ეს გამოძახება ადამიანის სიცოცხლეზე დიდხანს გაგრძელდებოდა. არგუმენტები hashable უნდა იყოს, ფუნქციამ კი მათთვის ყოველთვის ერთი და იგივე შედეგი უნდა დააბრუნოს.

კლასებში კიდევ სამს შეხვდები. `@property` უკვე იცი. `@classmethod` ობიექტის ნაცვლად კლასს იღებს, რაც ობიექტის შექმნის ალტერნატიულ გზებს უხდება. `@staticmethod` არცერთს იღებს:

```python title="classmethod.py" runnable
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    @classmethod
    def from_text(cls, text):
        x, y = text.split(",")
        return cls(int(x), int(y))


print(Point.from_text("3,4").y)  # 4
```

:::note[თუ JavaScript იცი]
- Python-ში decorator ენის მყარი ნაწილია 2004 წლიდან და ჩვეულებრივ ფუნქციებზეც მუშაობს და არა მხოლოდ კლასებსა და მათ წევრებზე.
- `*args, **kwargs` შეესაბამება `(...args)`-ს, სახელიან არგუმენტებთან ერთად.
- გარე ფუნქციის ცვლადისთვის მისანიჭებლად `nonlocal` გჭირდება. JavaScript-ში თავად მინიჭება საკმარისია.
- ციკლში შექმნილი closure ბოლო მნიშვნელობას ხედავს, როგორც `var`-ის შემთხვევაში. ციკლის `let`-ის შესატყვისი არ არსებობს.
:::

## რეალურ პროგრამაში {#uses}

კავშირი ზოგჯერ წყდება და მეორე ცდაზე მუშაობს. წესს "სცადე ხელახლა" საერთო არაფერი აქვს იმასთან, რას აკეთებს ფუნქცია, ამიტომ ის decorator-ისთვის იდეალურია:

```python title="retry.py" runnable
from functools import wraps


def retry(attempts, on):
    def decorator(function):
        @wraps(function)
        def wrapper(*args, **kwargs):
            for attempt in range(1, attempts + 1):
                try:
                    return function(*args, **kwargs)
                except on as error:
                    print(f"attempt {attempt}: {error}")
                    if attempt == attempts:
                        raise

        return wrapper

    return decorator


answers = iter([ConnectionError("no answer"), "42 degrees"])


@retry(attempts=3, on=ConnectionError)
def weather():
    answer = next(answers)
    if isinstance(answer, Exception):
        raise answer
    return answer


print(weather())  # 42 degrees
```

რეალურ პროგრამაში ყოველი ცდის შემდეგ ცოტა უფრო დიდხანს დაიცდიდი კიდეც.

## ხშირი შეცდომები {#mistakes}

:::mistake[შედეგის დაბრუნების დავიწყება]
თუ wrapper ფუნქციას იძახებს, მაგრამ `return` არ აქვს, ყველა დეკორირებული ფუნქცია `None`-ს აბრუნებს.
:::

:::mistake[დაბრუნების ნაცვლად გამოძახება]
Decorator-ის ბოლოს დაწერილი `return wrapper()` ფუნქციას მაშინვე, განსაზღვრისას ასრულებს, ერთხელ. დააბრუნე `wrapper` ფრჩხილების გარეშე.
:::

:::mistake[ფრჩხილების გამოტოვება არგუმენტებიან decorator-ში]
`@repeat` `(3)`-ის გარეშე ფუნქციას `times`-ად გადასცემს. პარამეტრებიანი decorator ყოველთვის უნდა გამოიძახო, უარგუმენტოდაც: `@repeat()`.
:::

:::mistake[ცვალებადი შედეგის დამახსოვრება]
Cache-იანი ფუნქცია, რომელიც დროს ან ფაილს კითხულობს, სულ პირველ პასუხს იძლევა. თუ ის სიას აბრუნებს, ყველა გამომძახებელი ერთსა და იმავე სიას იღებს და მისი შეცვლა შეუძლია.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-count-calls"}

::exercise{slug="py-predict-decorators"}

::exercise{slug="py-fix-wrapper"}

::exercise{slug="py-order-of-decorators"}

::exercise{slug="py-require-role"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
