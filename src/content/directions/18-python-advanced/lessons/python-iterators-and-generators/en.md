---
title: Iterators and Generators
summary: A generator produces values one at a time, exactly when they are needed. You will learn what a for loop really does, write functions with yield, and process large or endless data without filling the memory.
objectives:
  - Explain what iter, next and StopIteration do
  - Write generator functions with yield
  - Connect generators to a processing pipeline
  - Use the most important tools from itertools
---

## Why produce values one at a time {#why}

A log file of ten gigabytes does not fit into memory. But you do not need all of it at once: one line after the other is enough. Generators make this way of working natural. You write a loop as usual, and the data flows through it piece by piece.

:::beginner
A normal function computes everything and then returns once. A **generator function** contains `yield`. It hands out one value, pauses, and goes on from the same place when the next value is requested:

```python title="countdown.py" runnable
def countdown(start):
    while start > 0:
        yield start
        start -= 1


for number in countdown(3):
    print(number)

print(list(countdown(5)))  # [5, 4, 3, 2, 1]
```

The pause is visible when messages are printed on both sides:

```python title="pause.py" runnable
def two_values():
    print("first part")
    yield 1
    print("second part")
    yield 2


for value in two_values():
    print("received", value)
```

Look at the order of the output: the function and the loop take turns. Between two values, the function sleeps and keeps all its variables.
:::

:::deep

## Generators as coroutines {#send}

`yield` is an expression and can receive a value: `gen.send(x)` resumes the generator, and `yield` evaluates to `x`. `gen.throw(error)` raises an exception at the paused place, and `gen.close()` raises `GeneratorExit` there, so that `finally` blocks run. Asynchronous Python grew out of exactly this mechanism.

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

The first `next` moves the generator to its first `yield`, where it can receive something.

## The value of return {#return-value}

A `return value` in a generator ends it, and the value travels in `StopIteration.value`. `yield from` delegates to another generator and evaluates to that value, which makes recursive generators short:

```python runnable
def walk(tree):
    for item in tree:
        if isinstance(item, list):
            yield from walk(item)
        else:
            yield item


print(list(walk([1, [2, [3, 4]], 5])))  # [1, 2, 3, 4, 5]
```

## StopIteration inside a generator {#pep479}

A `StopIteration` that escapes from the body of a generator is turned into a `RuntimeError`. So a bare `next(it)` in a generator is a mistake waiting to happen. Give it a default, `next(it, None)`, or catch the exception.
:::

## What a for loop does {#protocol}

Everything you can loop over is an **iterable**. `iter()` obtains an **iterator** from it, and `next()` asks that for the next value. When there are none left, it raises `StopIteration`, and the loop ends:

```python title="protocol.py" runnable
letters = iter(["a", "b"])

print(next(letters))  # a
print(next(letters))  # b
print(next(letters, "nothing left"))  # nothing left
next(letters)  # error
```

A list can be looped over again and again, because every loop gets a new iterator. A generator is its own iterator and can be used only once.

Your own classes become iterable with `__iter__`. The easiest way is to write it as a generator:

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

## Endless sequences {#endless}

Because only requested values are produced, a generator may be infinite. `islice` takes a part of it:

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

## Pipelines {#pipelines}

Generators can be put one behind the other. Each stage does one thing, and only one line at a time travels through all of them:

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

Replace `text.splitlines()` by an open file, and the same program works for a file of any size.

## Tools from itertools {#itertools}

```python title="itertools.py" runnable
from itertools import batched, chain, combinations, count, pairwise

print(list(chain([1, 2], [3])))  # [1, 2, 3]
print(list(pairwise([1, 4, 9])))  # [(1, 4), (4, 9)]
print(list(batched("abcde", 2)))  # [('a', 'b'), ('c', 'd'), ('e',)]
print(list(combinations(["A", "B", "C"], 2)))  # [('A', 'B'), ('A', 'C'), ('B', 'C')]

for number, name in zip(count(1), ["Nino", "Luka"]):
    print(number, name)
```

:::note[Coming from JavaScript]
- `def` with `yield` corresponds to `function*`. There is no asterisk: the `yield` alone makes it a generator.
- `next(it)` returns the value itself, not an object with `value` and `done`. The end is an exception.
- `yield from` corresponds to `yield*`.
- `__iter__` plays the role of `[Symbol.iterator]`.
- In Python this style is part of everyday work: `range`, `zip`, `enumerate`, `map` and open files are all lazy.
:::

## In a real program {#uses}

Many services deliver results in pages. A generator hides that from the rest of the program:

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

Only two pages are loaded, because nobody asks for the third.

## Common mistakes {#mistakes}

:::mistake[Using a generator a second time]
After the first loop it is empty, and the second loop does nothing, without any error. Call the function again, or store the values in a list.
:::

:::mistake[Expecting the code to run at the call]
`countdown(3)` runs no line of the body. Checks of the arguments also happen only at the first `next`. If they must happen at once, put them into a normal function that returns the generator.
:::

:::mistake[Calling len on a generator]
A generator does not know how many values will follow. Count with `sum(1 for _ in gen)`, but remember that this uses it up.
:::

:::mistake[list around an endless generator]
`list(fibonacci())` never finishes. Limit it with `islice` or `takewhile`.
:::

## Practice {#practice}

::exercise{slug="py-batches"}

::exercise{slug="py-predict-generator"}

::exercise{slug="py-fix-exhausted"}

::exercise{slug="py-fill-yield"}

::exercise{slug="py-running-total"}

## Check your knowledge {#check}

::knowledge-check
