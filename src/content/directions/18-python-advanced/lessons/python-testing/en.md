---
title: Testing with pytest
summary: Tests tell you within seconds whether a change broke something. You will write tests with assert, cover many cases with parametrize, prepare data with fixtures, and replace slow or unpredictable parts.
objectives:
  - Write readable tests with assert
  - Choose useful cases, including borders and errors
  - Use fixtures and parametrize in pytest
  - Replace dependencies such as the clock or the network
---

## Why programs test programs {#why}

You change one line and try the program by hand: it works. A week later, a customer reports that another function no longer does. Nobody tries everything by hand after every change. A test does, always in the same way, and it also documents how a function is meant to behave.

:::beginner
A test calls a function and compares the result with what you expect. For the comparison there is `assert`. If the condition is true, nothing happens. Otherwise an `AssertionError` stops the test:

```python title="first-test.py" runnable
def discount(price, percent):
    return price - price * percent / 100


def test_discount():
    assert discount(200, 10) == 180
    assert discount(50, 0) == 50


test_discount()
print("all tests passed")  # all tests passed
```

And this is what a mistake looks like:

```python title="failing-test.py" runnable
def discount(price, percent):
    return price - percent


def test_discount():
    assert discount(200, 10) == 180, "10 percent off 200"  # error


test_discount()
```

In a project, you do not call the tests yourself. **pytest** finds all files called `test_*.py` and runs all functions in them whose names begin with `test_`:

```bash
python -m pip install pytest
python -m pytest
```

When a test fails, pytest shows the values on both sides, for example `assert 190 == 180`.
:::

:::deep

## How pytest explains assert {#rewriting}

A plain `assert` only knows true or false. pytest rewrites the `assert` statements of the test files on import, so that intermediate values are kept and shown. In your ordinary code, that does not happen. There, `assert` is meant for conditions that can never be false unless the program has a bug. With `python -O` all asserts are removed, so never use them to check input.

## Replacing where it is used {#patch-target}

`unittest.mock.patch("shop.orders.send_mail")` replaces the name in the module that uses it. After `from mail import send_mail`, the module `shop.orders` has a name of its own, and a patch of `mail.send_mail` would have no effect there. `Mock(spec=Mailer)` rejects methods that the real class does not have, which protects against tests that pass although the interface has changed.

## Fixtures with a scope {#fixture-scope}

A fixture runs anew for each test by default. `scope="session"` shares an expensive one, such as a database, between all tests. Then the tests must not leave traces behind. What stands after `yield` in a fixture is the cleaning up, as with context managers.

## What coverage tells you {#coverage}

`pytest --cov` shows which lines were executed by tests. A line that was never executed is certainly untested. An executed line is not automatically checked. Libraries such as Hypothesis go further: they generate hundreds of inputs for a property, for example that sorting twice changes nothing.
:::

## Arrange, act, assert {#structure}

A readable test has three parts: prepare, carry out, check. Its name says what is expected:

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

One test checks one behaviour. If it fails, the name alone tells you what is wrong.

## Which cases to test {#cases}

Mistakes sit at the borders. For a rule such as "free delivery from 50", the values 49, 50 and 51 are more interesting than 10 and 500. Consider for each function:

- a normal case
- the borders of each rule
- empty input: an empty text, an empty list, zero
- invalid input that should raise an error

## Many cases, one test {#parametrize}

`parametrize` runs a test once for each line of data. Each counts as a test of its own:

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

`pytest.raises` passes only if the error really occurs. For decimal numbers use `pytest.approx`: `assert 0.1 + 0.2 == pytest.approx(0.3)`.

## Preparing with fixtures {#fixtures}

A **fixture** prepares something that several tests need. A test asks for it simply by naming it as a parameter:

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

Each test gets a new cart, so the tests do not influence each other. `tmp_path` is a ready-made fixture with an empty folder. `capsys` reads what was printed, and `monkeypatch` changes something temporarily.

## Replacing what you cannot control {#doubles}

The clock, chance, the network and other people's services make tests slow and unpredictable. The simplest solution is to pass them in as parameters:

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

If you want to know whether something was called, use a `Mock`. It accepts every call and remembers it:

```python title="mock.py" runnable
from unittest.mock import Mock


def register(name, send_mail):
    send_mail(to=name, text=f"Welcome, {name}!")


send_mail = Mock()
register("Nino", send_mail)

send_mail.assert_called_once_with(to="Nino", text="Welcome, Nino!")
print(send_mail.call_count)  # 1
```

:::note[Coming from JavaScript]
- There is no `expect(...).toBe(...)`. An ordinary `assert` with `==` is enough, and it compares lists and dictionaries by content.
- Fixtures replace `beforeEach`, but each test names what it needs.
- `parametrize` corresponds to `test.each`, and `Mock` to `vi.fn()` or `jest.fn()`.
- `describe` blocks do not exist. Tests are grouped by files or by classes.
- `pytest -k name` runs a selection, and `pytest -x` stops at the first failure.
:::

## In a real program {#uses}

Has a user found a mistake? Then first write a test that shows it. It fails. Now correct the code until it passes. That way you know that you have understood the problem, and it can never return unnoticed:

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

## Common mistakes {#mistakes}

:::mistake[A test that cannot fail]
`assert result` is true for almost everything, and `assert (a == b, "text")` is a tuple and always true. Break the code on purpose once and see whether the test notices.
:::

:::mistake[Repeating the calculation in the test]
`assert discount(200, 10) == 200 - 200 * 10 / 100` contains the same mistake as the function. Write down the finished value: 180.
:::

:::mistake[Tests that depend on each other]
If a test needs what an earlier one left behind, it fails when run alone. Let every test prepare its own data.
:::

:::mistake[Replacing too much]
If everything is a mock, the test only checks the mocks. Replace what is slow or unpredictable, and let the rest really run.
:::

## Practice {#practice}

::exercise{slug="py-write-tests"}

::exercise{slug="py-choose-cases"}

::exercise{slug="py-fix-weak-test"}

::exercise{slug="py-fill-pytest"}

::exercise{slug="py-test-first"}

## Check your knowledge {#check}

::knowledge-check
