---
title: შეცდომები და exception-ები
summary: ფაილი არ არსებობს, მომხმარებელი რიცხვის ველში ასოებს კრეფს, კავშირი წყდება. ისწავლი შეცდომის შეტყობინების წაკითხვას, იმ შეცდომების დაჭერას, რომლებთან გამკლავებაც შეგიძლია, საკუთარი შეცდომების გამოწვევასა და დასუფთავებას ნებისმიერ შემთხვევაში.
objectives:
  - Traceback-ის წაკითხვა და შეცდომის გამომწვევი ხაზის პოვნა
  - კონკრეტული exception-ის დაჭერა try-ითა და except-ით
  - else-ისა და finally-ის დანიშნულებისამებრ გამოყენება
  - Exception-ის გამოწვევა და საკუთარი ტიპის განსაზღვრა
---

## რატომ არის შეცდომა სასარგებლო {#why}

შეცდომის შეტყობინება მარცხს ჰგავს, მაგრამ სინამდვილეში ინფორმაციაა: რა მოხდა და სად. პროგრამა, რომელიც არასწორი მონაცემებით აგრძელებს მუშაობას, ბევრად უარესია იმაზე, რომელიც ჩერდება. მთავარია, შეტყობინების წაკითხვა იცოდე და ზუსტად ის პრობლემები დაამუშაო, რომლებსაც ელოდები.

:::beginner
როცა Python ხაზს ვერ ასრულებს, ის **exception**-ს იწვევს და ჩერდება. გაუშვი ეს პროგრამა და წაიკითხე შედეგი:

```python title="crash.py" runnable
def price_per_person(total, people):
    return total / people  # error


print(price_per_person(100, 0))
```

ამ შედეგს **traceback** ჰქვია. ქვემოდან წაიკითხე:

- ბოლო ხაზი შეცდომის სახეობას ასახელებს და ხსნის: `ZeroDivisionError: division by zero`.
- მის ზემოთ წერია ხაზი, სადაც ეს მოხდა, უფრო ზემოთ კი ხაზი, რომელმაც ფუნქცია გამოიძახა.

თუ პრობლემას ელოდები, სარისკო ხაზები `try`-ში ჩაწერე, პასუხი კი `except`-ში:

```python title="catch.py" runnable
text = "abc"

try:
    number = int(text)
    print(number * 2)
except ValueError:
    print("Please type a number")  # Please type a number

print("The program goes on")  # The program goes on
```

როგორც კი `try`-ში რომელიმე ხაზი ვერ შესრულდება, Python შესაბამის `except`-ზე გადადის. `try` ბლოკის დარჩენილი ნაწილი გამოტოვებულია. თუ შეცდომა არ მოხდა, პირიქით, `except` გამოიტოვება.
:::

:::deep

## Exception კლასია {#hierarchy}

Exception-ები კლასების ხეს ქმნის და `except` იჭერს ყველაფერს, რაც დასახელებული კლასიდან არის წარმოებული. `KeyError` და `IndexError` ორივე `LookupError`-ია, `FileNotFoundError` `OSError`-ია და თითქმის ყველა `Exception`-ია. `KeyboardInterrupt` და `SystemExit` განზრახ არის `Exception`-ის გარეთ, რომ პროგრამის გაჩერება ყოველთვის შესაძლებელი იყოს. ცარიელი `except:` მათაც იჭერს.

```python runnable
print(issubclass(KeyError, LookupError))  # True
print(issubclass(KeyboardInterrupt, Exception))  # False
```

## მიზეზის შენარჩუნება {#chaining}

როცა ერთ exception-ს მეორედ აქცევ, `raise ... from error` თავდაპირველს `__cause__`-ში ინახავს და traceback ორივეს აჩვენებს. ასე გასაგები შეტყობინება ტექნიკურ მიზეზს არ მალავს.

```python runnable
class ConfigError(Exception):
    """The configuration cannot be used."""


def read_port(config):
    try:
        return int(config["port"])
    except (KeyError, ValueError) as error:
        raise ConfigError("port is missing or not a number") from error


try:
    read_port({"port": "abc"})
except ConfigError as error:
    print(error)  # port is missing or not a number
    print(type(error.__cause__).__name__)  # ValueError
```

`error.add_note("...")` ზემოთ გადაცემულ exception-ს ინფორმაციას უმატებს.

## ჯერ ცადე, მერე გამოასწორე {#eafp}

Python-ის კოდი ხშირად წინასწარი შემოწმების ნაცვლად ოპერაციას ცდის და წარუმატებლობას ამუშავებს. ამ მიდგომას EAFP ჰქვია, "easier to ask forgiveness than permission". ის შემოწმებასა და მოქმედებას შორის ნაპრალს აქრობს: ფაილი შეიძლება მას შემდეგ გაქრეს, რაც `exists()`-მა დადებითად გვიპასუხა. როცა წარუმატებლობა ხშირია, `dict.get`-ის მსგავსი შემოწმება უფრო გასაგები და სწრაფია.
:::

## შეცდომების გავრცელებული სახეები {#kinds}

| Exception           | ტიპური მიზეზი                                      |
| ------------------- | -------------------------------------------------- |
| `SyntaxError`       | ტექსტი Python-ის სწორი კოდი არ არის, არაფერი სრულდება |
| `NameError`         | სახელი არ არსებობს, ხშირად ბეჭდვითი შეცდომაა       |
| `TypeError`         | ოპერაცია არასწორ ტიპზე, `"a" + 1`                  |
| `ValueError`        | ტიპი სწორია, მნიშვნელობა კი გამოუსადეგარი, `int("x")` |
| `KeyError`          | dictionary-ში გასაღები არ არის                     |
| `IndexError`        | პოზიცია სიის გარეთაა                               |
| `AttributeError`    | მნიშვნელობას ასეთი მეთოდი ან ატრიბუტი არ აქვს      |
| `FileNotFoundError` | ფაილი არ არსებობს                                  |

## სწორი შეცდომის დაჭერა {#specific}

დაასახელე ის exception-ები, რომლებსაც ელოდები. რამდენიმეს ერთი პასუხი შეიძლება ჰქონდეს, `as` კი თავად exception-ს გაძლევს:

```python title="lookup.py" runnable
prices = {"tea": "3", "coffee": "five"}


def price(product):
    try:
        return int(prices[product])
    except KeyError:
        return "unknown product"
    except ValueError as error:
        return f"bad price: {error}"


print(price("tea"))  # 3
print(price("cake"))  # unknown product
print(price("coffee"))  # bad price: invalid literal for int() with base 10: 'five'
```

შეცდომა, რომელიც არ დაგისახელებია, ზემოთ მიდის, გამომძახებელთან და ბოლოს traceback-მდე. ეს კარგია: ასე გაიგებ პრობლემებს, რომლებზეც არ გიფიქრია.

## else და finally {#else-finally}

`else` მაშინ სრულდება, როცა შეცდომა არ მომხდარა. `finally` ყოველთვის სრულდება, შეცდომითაც და მის გარეშეც, და დასუფთავებისთვისაა განკუთვნილი:

```python title="finally.py" runnable
def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("cannot divide")
    else:
        print("result", result)
    finally:
        print("done")


divide(6, 3)
divide(6, 0)
```

`try` რაც შეიძლება მოკლე დატოვე, დანარჩენი კი `else`-ში გადაიტანე. მაშინ მხოლოდ იმ ხაზის შეცდომებს დაიჭერ, რომელიც მხედველობაში გქონდა.

## შეცდომის გამოწვევა {#raise}

ფუნქციამ, რომელიც შეუძლებელ მნიშვნელობას იღებს, ეს მაშინვე უნდა თქვას. `raise` exception-ს იწვევს:

```python title="raise.py" runnable
def set_age(age):
    if age < 0:
        raise ValueError(f"age must not be negative, got {age}")
    return age


try:
    set_age(-5)
except ValueError as error:
    print(error)  # age must not be negative, got -5
```

შეცდომებისთვის, რომლებსაც შენს პროგრამაში საკუთარი მნიშვნელობა აქვს, საკუთარი კლასი განსაზღვრე. სახელი და ფრჩხილებში `Exception` საკმარისია:

```python runnable
class NotEnoughMoney(Exception):
    """The account has less money than requested."""


def withdraw(balance, amount):
    if amount > balance:
        raise NotEnoughMoney(f"{amount - balance} GEL missing")
    return balance - amount


try:
    withdraw(50, 80)
except NotEnoughMoney as error:
    print(error)  # 30 GEL missing
```

:::note[თუ JavaScript იცი]
- `except` შეესაბამება `catch`-ს, `raise` კი `throw`-ს. გამოწვევა მხოლოდ exception-ის შეიძლება და არა ნებისმიერი მნიშვნელობის.
- `except ValueError` ტიპის მიხედვით ირჩევს. JavaScript-ში ერთ `catch`-ში `instanceof`-ით ამოწმებ.
- `try`-ს აქვს `else` ბლოკი, რომელიც JavaScript-ში არ არის.
- Python შეცდომას იწვევს იქ, სადაც JavaScript დუმს: არარსებული გასაღები, არასწორი რიცხვი, არგუმენტების სხვა რაოდენობა.
- `except` ბლოკის შემდეგ `as error`-ის სახელი აღარ არსებობს.
:::

## რეალურ პროგრამაში {#uses}

```python title="import.py" runnable
lines = ["tea;3", "coffee;5", "cake", "juice;six"]

prices = {}
problems = []
for number, line in enumerate(lines, start=1):
    try:
        product, price = line.split(";")
        prices[product] = int(price)
    except ValueError as error:
        problems.append(f"line {number}: {error}")

print(prices)  # {'tea': 3, 'coffee': 5}
print(len(problems))  # 2
```

ერთი არასწორი ხაზი იმპორტს არ აჩერებს და არც არაფერი იკარგება ჩუმად. ყოველი პრობლემა თავისი ხაზის ნომრით არის ჩაწერილი.

## ხშირი შეცდომები {#mistakes}

:::mistake[ყველაფრის დაჭერა]
`except:` ან `except Exception:` შენი კოდის ბეჭდვით შეცდომებსაც მალავს. დაასახელე ის exception-ები, რომლებსაც ელოდები.
:::

:::mistake[შეცდომის გადაყლაპვა]
`except ValueError: pass` პრობლემას უხილავს ხდის. ჩაწერე მაინც ან კომენტარში ახსენი, რატომ არ არის მნიშვნელოვანი.
:::

:::mistake[ზედმეტად გრძელი try]
როცა `try`-ში ოცი ხაზია, აღარ იცი, რომელი ვერ შესრულდა. იქ მხოლოდ სარისკო ხაზის ადგილია.
:::

:::mistake[Traceback-ის ზემოდან კითხვა]
ყველაზე მნიშვნელოვანი ინფორმაცია ბოლო ხაზშია. ამის შემდეგ მოძებნე ბოლო ხაზი, რომელიც შენი ფაილიდან არის.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-parse-amount"}

::exercise{slug="py-predict-finally"}

::exercise{slug="py-fix-broad-except"}

::exercise{slug="py-match-errors"}

::exercise{slug="py-bank-transfer"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
