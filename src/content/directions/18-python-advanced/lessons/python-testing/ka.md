---
title: ტესტირება pytest-ით
summary: ტესტები რამდენიმე წამში გეტყვის, ცვლილებამ რამე ხომ არ გააფუჭა. დაწერ ტესტებს assert-ით, ბევრ შემთხვევას parametrize-ით დაფარავ, მონაცემებს fixture-ებით მოამზადებ და ნელ ან არაპროგნოზირებად ნაწილებს ჩაანაცვლებ.
objectives:
  - გასაგები ტესტების დაწერა assert-ით
  - სასარგებლო შემთხვევების შერჩევა, ზღვრებისა და შეცდომების ჩათვლით
  - pytest-ში fixture-ებისა და parametrize-ის გამოყენება
  - დამოკიდებულებების, მაგალითად საათისა და ქსელის, ჩანაცვლება
---

## რატომ ამოწმებს პროგრამა პროგრამას {#why}

ერთ ხაზს ცვლი და პროგრამას ხელით ცდი: მუშაობს. ერთი კვირის შემდეგ მომხმარებელი გატყობინებს, რომ სხვა ფუნქცია აღარ მუშაობს. ყოველი ცვლილების შემდეგ ყველაფერს ხელით არავინ ცდის. ტესტი კი ცდის, ყოველთვის ერთნაირად, და თან აღწერს, როგორ უნდა იქცეოდეს ფუნქცია.

:::beginner
ტესტი ფუნქციას იძახებს და შედეგს იმას ადარებს, რასაც ელოდები. შედარებისთვის არსებობს `assert`. თუ პირობა ჭეშმარიტია, არაფერი ხდება. წინააღმდეგ შემთხვევაში ტესტს `AssertionError` აჩერებს:

```python title="first-test.py" runnable
def discount(price, percent):
    return price - price * percent / 100


def test_discount():
    assert discount(200, 10) == 180
    assert discount(50, 0) == 50


test_discount()
print("all tests passed")  # all tests passed
```

შეცდომა კი ასე გამოიყურება:

```python title="failing-test.py" runnable
def discount(price, percent):
    return price - percent


def test_discount():
    assert discount(200, 10) == 180, "10 percent off 200"  # error


test_discount()
```

პროექტში ტესტებს თავად არ იძახებ. **pytest** პოულობს ყველა ფაილს სახელით `test_*.py` და მათში ყველა ფუნქციას ასრულებს, რომლის სახელიც `test_`-ით იწყება:

```bash
python -m pip install pytest
python -m pytest
```

როცა ტესტი ვერ გადის, pytest ორივე მხარის მნიშვნელობას აჩვენებს, მაგალითად `assert 190 == 180`.
:::

:::deep

## როგორ ხსნის pytest assert-ს {#rewriting}

ჩვეულებრივმა `assert`-მა მხოლოდ ჭეშმარიტი და მცდარი იცის. pytest სატესტო ფაილების `assert` ბრძანებებს იმპორტისას გადაწერს, რომ შუალედური მნიშვნელობები შეინახოს და აჩვენოს. შენს ჩვეულებრივ კოდში ეს არ ხდება. იქ `assert` ისეთი პირობებისთვისაა, რომლებიც მცდარი ვერ იქნება, თუ პროგრამას შეცდომა არ აქვს. `python -O` ყველა assert-ს შლის, ამიტომ შემავალი მონაცემების შესამოწმებლად ისინი არასდროს გამოიყენო.

## ჩაანაცვლე იქ, სადაც გამოიყენება {#patch-target}

`unittest.mock.patch("shop.orders.send_mail")` სახელს იმ მოდულში ანაცვლებს, რომელიც მას იყენებს. `from mail import send_mail`-ის შემდეგ მოდულ `shop.orders`-ს საკუთარი სახელი აქვს და `mail.send_mail`-ის ჩანაცვლება მასზე არ იმოქმედებდა. `Mock(spec=Mailer)` უარყოფს მეთოდებს, რომლებიც ნამდვილ კლასს არ აქვს. ასე თავს დაიცავ ტესტებისგან, რომლებიც გადის, თუმცა ინტერფეისი შეიცვალა.

## Fixture-ის მოქმედების არეალი {#fixture-scope}

ნაგულისხმევად fixture ყოველი ტესტისთვის თავიდან სრულდება. `scope="session"` ძვირადღირებულ fixture-ს, მაგალითად მონაცემთა ბაზას, ყველა ტესტს უზიარებს. მაშინ ტესტებმა კვალი არ უნდა დატოვოს. რაც fixture-ში `yield`-ის შემდეგ წერია, დასუფთავებაა, როგორც context manager-ებში.

## რას გვეუბნება coverage {#coverage}

`pytest --cov` აჩვენებს, რომელი ხაზები შესრულდა ტესტების დროს. ხაზი, რომელიც არასდროს შესრულებულა, ნამდვილად შეუმოწმებელია. შესრულებული ხაზი კი ავტომატურად შემოწმებული არ არის. Hypothesis-ის მსგავსი ბიბლიოთეკები უფრო შორს მიდის: ისინი ასობით შემავალ მნიშვნელობას ქმნის რომელიმე თვისების შესამოწმებლად, მაგალითად იმის, რომ ორჯერ დახარისხება არაფერს ცვლის.
:::

## მომზადება, მოქმედება, შემოწმება {#structure}

გასაგებ ტესტს სამი ნაწილი აქვს: მოამზადე, შეასრულე, შეამოწმე. სახელი ამბობს, რას ველოდებით:

```python title="structure.py" runnable
class Cart:
    def __init__(self):
        self.items = {}

    def add(self, product, quantity=1):
        self.items[product] = self.items.get(product, 0) + quantity


def test_adding_a_product_twice_increases_its_quantity():
    cart = Cart()

    cart.add("tea")
    cart.add("tea", quantity=2)

    assert cart.items == {"tea": 3}


test_adding_a_product_twice_increases_its_quantity()
print("passed")  # passed
```

ერთი ტესტი ერთ ქცევას ამოწმებს. თუ ვერ გაიარა, მხოლოდ სახელიც გეტყვის, რა არ არის რიგზე.

## რომელი შემთხვევები შევამოწმოთ {#cases}

შეცდომები ზღვრებთან იმალება. წესისთვის "მიწოდება 50-დან უფასოა" მნიშვნელობები 49, 50 და 51 უფრო საინტერესოა, ვიდრე 10 და 500. ყოველი ფუნქციისთვის გაითვალისწინე:

- ჩვეულებრივი შემთხვევა
- ყოველი წესის ზღვრები
- ცარიელი შემავალი მონაცემები: ცარიელი ტექსტი, ცარიელი სია, ნული
- არასწორი მონაცემები, რომლებმაც შეცდომა უნდა გამოიწვიოს

## ბევრი შემთხვევა, ერთი ტესტი {#parametrize}

`parametrize` ტესტს მონაცემების ყოველი ხაზისთვის ერთხელ უშვებს. თითოეული ცალკე ტესტად ითვლება:

```python title="test_delivery.py"
import pytest

from shop import delivery


@pytest.mark.parametrize(
    ("total", "expected"),
    [(0, 5), (49, 5), (50, 0), (51, 0)],
)
def test_delivery_is_free_from_50(total, expected):
    assert delivery(total) == expected


def test_negative_total_is_rejected():
    with pytest.raises(ValueError, match="negative"):
        delivery(-1)
```

`pytest.raises` მხოლოდ მაშინ გადის, თუ შეცდომა ნამდვილად მოხდა. ათწილადებისთვის გამოიყენე `pytest.approx`: `assert 0.1 + 0.2 == pytest.approx(0.3)`.

## მომზადება fixture-ებით {#fixtures}

**Fixture** ამზადებს იმას, რაც რამდენიმე ტესტს სჭირდება. ტესტი მას უბრალოდ პარამეტრად დასახელებით ითხოვს:

```python title="test_cart.py"
import pytest

from shop import Cart


@pytest.fixture
def cart():
    cart = Cart()
    cart.add("tea")
    return cart


def test_total(cart):
    assert cart.total() == 3


def test_saving(cart, tmp_path):
    cart.save(tmp_path / "cart.json")
    assert (tmp_path / "cart.json").exists()
```

ყოველი ტესტი ახალ კალათას იღებს, ამიტომ ტესტები ერთმანეთზე გავლენას არ ახდენს. `tmp_path` მზა fixture-ია ცარიელი საქაღალდით. `capsys` კითხულობს, რა დაიბეჭდა, `monkeypatch` კი რამეს დროებით ცვლის.

## იმის ჩანაცვლება, რასაც ვერ აკონტროლებ {#doubles}

საათი, შემთხვევითობა, ქსელი და სხვისი სერვისები ტესტებს ნელს და არაპროგნოზირებადს ხდის. უმარტივესი გამოსავალი მათი პარამეტრად გადაცემაა:

```python title="clock.py" runnable
from datetime import datetime


def greeting(now=datetime.now):
    return "Good morning" if now().hour < 12 else "Good day"


def test_morning():
    assert greeting(now=lambda: datetime(2026, 5, 1, 8)) == "Good morning"


def test_noon():
    assert greeting(now=lambda: datetime(2026, 5, 1, 12)) == "Good day"


test_morning()
test_noon()
print("passed at any time of day")  # passed at any time of day
```

თუ გინდა იცოდე, გამოიძახეს თუ არა რამე, გამოიყენე `Mock`. ის ნებისმიერ გამოძახებას იღებს და იმახსოვრებს:

```python title="mock.py" runnable
from unittest.mock import Mock


def register(name, send_mail):
    send_mail(to=name, text=f"Welcome, {name}!")


send_mail = Mock()
register("Nino", send_mail)

send_mail.assert_called_once_with(to="Nino", text="Welcome, Nino!")
print(send_mail.call_count)  # 1
```

:::note[თუ JavaScript იცი]
- `expect(...).toBe(...)` არ არსებობს. ჩვეულებრივი `assert` `==`-ით საკმარისია და სიებსა და dictionary-ებს შიგთავსით ადარებს.
- `beforeEach`-ს fixture-ები ცვლის, მაგრამ ყოველი ტესტი თავად ასახელებს, რა სჭირდება.
- `parametrize` შეესაბამება `test.each`-ს, `Mock` კი `vi.fn()`-ს ან `jest.fn()`-ს.
- `describe` ბლოკები არ არსებობს. ტესტები ფაილებად ან კლასებად ჯგუფდება.
- `pytest -k name` ტესტების ნაწილს უშვებს, `pytest -x` კი პირველივე წარუმატებლობაზე ჩერდება.
:::

## რეალურ პროგრამაში {#uses}

მომხმარებელმა შეცდომა იპოვა? მაშინ ჯერ დაწერე ტესტი, რომელიც მას აჩვენებს. ის ვერ გაივლის. ახლა კოდი ასწორე, სანამ არ გაივლის. ასე იცი, რომ პრობლემა გაიგე, და ის შეუმჩნევლად ვეღარასდროს დაბრუნდება:

```python title="regression.py" runnable
def initials(name):
    return "".join(part[0].upper() for part in name.split())


def test_initials():
    assert initials("nino beridze") == "NB"


def test_initials_with_double_spaces():
    # reported by a user: name.split(" ") crashed here
    assert initials("nino  beridze") == "NB"


for test in (test_initials, test_initials_with_double_spaces):
    test()
    print(test.__name__, "passed")
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ტესტი, რომელიც ყოველთვის გადის]
`assert result` თითქმის ყველაფრისთვის ჭეშმარიტია, `assert (a == b, "text")` კი tuple-ია და ყოველთვის ჭეშმარიტია. კოდი ერთხელ განზრახ გააფუჭე და ნახე, შეამჩნევს თუ არა ტესტი.
:::

:::mistake[გამოთვლის გამეორება ტესტში]
`assert discount(200, 10) == 200 - 200 * 10 / 100` იმავე შეცდომას შეიცავს, რასაც ფუნქცია. ჩაწერე მზა მნიშვნელობა: 180.
:::

:::mistake[ერთმანეთზე დამოკიდებული ტესტები]
თუ ტესტს წინა ტესტის დატოვებული მონაცემები სჭირდება, ცალკე გაშვებისას ვერ გაივლის. ყოველმა ტესტმა თავისი მონაცემები თავად უნდა მოამზადოს.
:::

:::mistake[ზედმეტის ჩანაცვლება]
თუ ყველაფერი mock-ია, ტესტი მხოლოდ mock-ებს ამოწმებს. ჩაანაცვლე ის, რაც ნელი ან არაპროგნოზირებადია, დანარჩენი კი ნამდვილად შეასრულე.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-write-tests"}

::exercise{slug="py-choose-cases"}

::exercise{slug="py-fix-weak-test"}

::exercise{slug="py-fill-pytest"}

::exercise{slug="py-test-first"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
