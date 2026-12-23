---
title: Decorators
summary: A decorator adds behaviour to a function without changing its code. You will understand closures, write your own decorators with and without arguments, and use the ready-made ones from the standard library.
objectives:
  - Explain what the @ sign in front of a function does
  - Write a decorator that works with any arguments
  - Write a decorator that takes arguments itself
  - Use cache, wraps and property appropriately
---

## Why decorators exist {#why}

You want to measure how long ten functions take. You could add the same four lines to each of them, and remove them again later. Or you write the measurement once and put one line above each function. This one line is a decorator. Web frameworks, test tools and the standard library use them everywhere.

:::beginner
Functions are values, so a function can receive another one and return a new one. That is all a **decorator** is:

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

`wrapper` calls the original function and changes the result. Afterwards the name `greet` refers to the wrapper.

Python has a short form for the line `greet = loud(greet)`. You write `@loud` above the definition:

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

Both programs do exactly the same.
:::

:::deep

## Closures and late binding {#closures}

The wrapper still sees `function` after `loud` has returned. A function together with the variables of its surroundings is a **closure**. It captures the variable, not the value it had at that moment:

```python runnable
functions = [lambda: n for n in range(3)]
print([f() for f in functions])  # [2, 2, 2]

functions = [lambda n=n: n for n in range(3)]
print([f() for f in functions])  # [0, 1, 2]
```

The default value is evaluated immediately and so keeps the current number. To assign to a variable of the surrounding function, declare it with `nonlocal`.

## When decorators run {#import-time}

The decorator itself runs once, when the `def` is executed, usually on import. Only the wrapper runs at each call. Several decorators are applied from bottom to top: `@a` above `@b` means `f = a(b(f))`.

A decorator does not have to return a wrapper. It can return the function unchanged and only register it, which is how web frameworks collect their routes.

## Classes as decorators, and decorated classes {#class-decorators}

Any callable works. An object with `__call__` can keep state in attributes. And `@decorator` above a class receives the class. `@dataclass` works like this: it adds methods and returns the same class.
:::

## Any arguments, and the right name {#wraps}

A useful decorator must fit every function. `*args` and `**kwargs` accept all arguments and pass them on. The result has to be returned too:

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

`@wraps(function)` copies the name and the description of the original. Without it, every decorated function would be called `wrapper`, which makes tracebacks and documentation useless.

## Decorators with arguments {#arguments}

`@repeat(3)` first calls `repeat(3)`, and the result is the decorator. So one more level is needed:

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

Read the levels from outside to inside: `repeat` receives the settings, `decorator` the function, and `wrapper` the arguments of each call.

## Ready-made decorators {#builtin}

`cache` remembers results. A repeated call with the same arguments does not calculate again:

```python title="cache.py" runnable
from functools import cache


@cache
def fibonacci(n):
    return n if n < 2 else fibonacci(n - 1) + fibonacci(n - 2)


print(fibonacci(90))  # 2880067194370816120
print(fibonacci.cache_info().misses)  # 91
```

Without `@cache`, this call would take longer than a human life. The arguments must be hashable, and the function must always give the same result for them.

In classes you will meet three others. You already know `@property`. `@classmethod` receives the class instead of an object, which suits alternative ways of creating one. `@staticmethod` receives neither:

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

:::note[Coming from JavaScript]
- Decorators in Python have been a fixed part of the language since 2004 and also work on ordinary functions, not only on classes and their members.
- `*args, **kwargs` corresponds to `(...args)`, plus the named arguments.
- To assign to a variable of the outer function, you need `nonlocal`. In JavaScript the assignment alone is enough.
- A closure in a loop sees the last value, as with `var`. There is no counterpart to `let` in a loop.
:::

## In a real program {#uses}

A connection sometimes fails and works on the second attempt. The rule "try again" has nothing to do with what a function does, so it is ideal for a decorator:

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

In a real program, you would also wait a little longer after each attempt.

## Common mistakes {#mistakes}

:::mistake[Forgetting to return the result]
If the wrapper calls the function but has no `return`, every decorated function gives back `None`.
:::

:::mistake[Calling instead of returning]
`return wrapper()` at the end of a decorator runs the function immediately, once, when it is defined. Return `wrapper` without parentheses.
:::

:::mistake[Missing parentheses with arguments]
`@repeat` without `(3)` passes the function as `times`. A decorator with settings must always be called, even with none: `@repeat()`.
:::

:::mistake[Caching something that changes]
A cached function that reads the time or a file keeps giving the first answer. And if it returns a list, all callers receive the same one and can change it.
:::

## Practice {#practice}

::exercise{slug="py-count-calls"}

::exercise{slug="py-predict-decorators"}

::exercise{slug="py-fix-wrapper"}

::exercise{slug="py-order-of-decorators"}

::exercise{slug="py-require-role"}

## Check your knowledge {#check}

::knowledge-check
