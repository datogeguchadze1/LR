---
title: Context Managers
summary: What was opened must be closed, even if something goes wrong in between. The with statement takes care of that. You will use ready-made context managers and write your own, as a class and as a generator.
objectives:
  - Explain what with guarantees
  - Use context managers for files and temporary changes
  - Write a context manager with contextlib
  - Write a class with __enter__ and __exit__
---

## Why cleaning up deserves its own statement {#why}

Files, connections and locks have to be given back. The line that closes them is easily forgotten, and even if it is there, an error before it means that it never runs. The `with` statement ties the end to the beginning: whoever writes one automatically gets the other.

:::beginner
`with` opens something, gives it a name with `as`, and closes it as soon as the indented block ends:

```python title="file.py" runnable
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("milk\nbread\n")

print(file.closed)  # True

with open("notes.txt", encoding="utf-8") as file:
    for line in file:
        print(line.strip())
```

The file is closed after the last indented line, no matter how the block is left. Without `with`, you would have to write this yourself:

```python title="without-with.py" runnable
file = open("notes.txt", "w", encoding="utf-8")
try:
    file.write("milk\n")
finally:
    file.close()

print(file.closed)  # True
```

Objects that work with `with` are called **context managers**.
:::

:::deep

## What with really does {#protocol}

`with manager as name:` calls `manager.__enter__()` and binds the result to `name`. At the end, it calls `manager.__exit__(kind, error, traceback)`. Without an exception, all three are `None`. If `__exit__` returns a true value, the exception is considered dealt with and is not passed on. `None` lets it through, which is almost always right.

`__exit__` runs only if `__enter__` succeeded. If opening fails, there is nothing to close.

## Reuse {#reusable}

A context manager made with `@contextmanager` can be entered only once, because there is a generator behind it. As a decorator on a function it works repeatedly, since a new one is created at each call. A `threading.Lock` can be used in as many `with` statements as you like.

## Several resources {#several}

`with a() as x, b() as y:` enters from left to right and leaves in the opposite order. If `b()` fails, `a` is still closed. When the number is known only at run time, `contextlib.ExitStack` collects them:

```python runnable
from contextlib import ExitStack

with ExitStack() as stack:
    for name in ["database", "cache", "log"]:
        print("open", name)
        stack.callback(print, "close", name)
    print("work")
```

For asynchronous resources there are `async with`, `__aenter__` and `__aexit__`.
:::

## Also when an error occurs {#errors}

The block is left through an exception, and the cleaning up still happens. The exception itself goes on:

```python title="error.py" runnable
try:
    with open("data.txt", "w", encoding="utf-8") as file:
        file.write("first line\n")
        int("oops")
except ValueError:
    print("closed:", file.closed)  # closed: True

print(open("data.txt", encoding="utf-8").read().strip())  # first line
```

## Your own with a generator {#contextmanager}

The shortest way is `@contextmanager`. Everything before `yield` happens on entering, everything after it on leaving:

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

The `try` and `finally` matter: an exception in the block arrives at the `yield`. Without `finally`, the cleaning up would be skipped in exactly the situation it is meant for.

A value after `yield` becomes the name behind `as`:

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

## Your own as a class {#class}

A class needs two methods. That is more to write but useful if the object has other methods as well:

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

`__enter__` returns what stands behind `as`, usually the object itself.

## Ready-made helpers {#helpers}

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

`suppress` ignores exactly the exceptions you name. `TemporaryDirectory` deletes the folder with everything in it.

:::note[Coming from JavaScript]
- `with` replaces the `try` and `finally` you write around a resource. JavaScript has recently received a similar tool: `using` with `Symbol.dispose`.
- The old `with` statement of JavaScript has nothing to do with it.
- A `with` block creates no scope of its own. Names from it exist afterwards too.
:::

## In a real program {#uses}

Saving a file is dangerous: if the program breaks off in the middle, the old version is gone and the new one is incomplete. This context manager first writes to a second file and swaps them only if all went well:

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

## Common mistakes {#mistakes}

:::mistake[Using the resource after the block]
`file.read()` after the `with` raises a `ValueError` about a closed file. Store what you need while the block is running.
:::

:::mistake[yield without try and finally]
Then the code after `yield` does not run if the block fails. This only shows in the case of an error, so it is easily overlooked.
:::

:::mistake[Returning True from __exit__ by accident]
All exceptions disappear silently, even typing mistakes. Return nothing unless you really want to swallow an error.
:::

:::mistake[Forgetting return self]
Without it, `__enter__` gives back `None`, and the name behind `as` is `None`.
:::

## Practice {#practice}

::exercise{slug="py-temporary-setting"}

::exercise{slug="py-predict-with"}

::exercise{slug="py-fix-cleanup"}

::exercise{slug="py-fill-context-class"}

::exercise{slug="py-transaction"}

## Check your knowledge {#check}

::knowledge-check
