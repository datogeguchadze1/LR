---
title: Asynchronous Python
summary: A program that loads twenty pages spends most of its time waiting. With asyncio it does the waiting for all of them at once. You will write coroutines, run them together, limit them, and stop those that take too long.
objectives:
  - Write coroutines with async and await and start them
  - Run several tasks at the same time with TaskGroup and gather
  - Set time limits and restrict the number of simultaneous tasks
  - Decide between asyncio, threads and processes
---

## Why wait at the same time {#why}

One request takes half a second, and nearly all of that is waiting for the answer. Twenty requests one after another take ten seconds. A cook does not stand in front of the oven either, but prepares the salad in the meantime. Asynchronous code works in the same way: while one task waits, another one runs.

:::beginner
`async def` defines a **coroutine**. Within it, `await` marks the places where it waits. `asyncio.run` starts the program:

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

`asyncio.sleep` stands here for anything that takes time: a request, a database, a file from the network.

Up to now nothing is faster. `gather` starts several coroutines together and waits for all of them:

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

All three start immediately and finish in the order of their waiting times. Together they take as long as the slowest one. The results come in the order in which you wrote the calls.
:::

:::deep

## One thread, one loop {#event-loop}

An **event loop** runs exactly one task at a time. It switches only at an `await` that really has to wait. Between two of them, no other task can interfere, so many simple changes to shared data need no lock. But every change with an `await` in the middle does.

It also means that a calculation of two seconds, or a `time.sleep(2)`, stops everything. Such work belongs in `await asyncio.to_thread(function, ...)`, or in processes if it needs computing power.

## A coroutine is only a plan {#coroutine-objects}

`load("a", 1)` runs nothing. It creates a coroutine object, and Python warns `coroutine 'load' was never awaited` if it is thrown away. `await` runs it as part of the current task. `asyncio.create_task` starts it as a task of its own, next to the current one. Keep a reference to such a task: the loop itself only holds a weak one, and the task could disappear in the middle of its work.

## Cancelling {#cancellation}

`task.cancel()` raises `CancelledError` in the task at its current `await`. It is derived from `BaseException`, so that `except Exception` does not catch it by accident. If you catch it for cleaning up, raise it again. Timeouts and task groups rely on that.

## Errors in groups {#exception-groups}

If a task in a `TaskGroup` fails, the others are cancelled, and the group raises an `ExceptionGroup` with all the errors. `except*` handles it by type:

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

## One after another or together {#sequential}

An `await` in front of every call means one after another. That is right when the second step needs the result of the first. Otherwise it wastes time:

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

## Task groups {#task-groups}

`TaskGroup` is the more modern way. All tasks begin in the block, and the block ends only when all are finished. If one fails, the others are cancelled, so nothing keeps running unnoticed:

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

If you want the other results even though one task failed, use `gather(..., return_exceptions=True)`. It puts the exceptions into the list of results.

## Time limits {#timeout}

Never wait forever for something outside your program:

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

## Not too many at once {#semaphore}

A thousand simultaneous requests overload the other side. A **semaphore** lets only a fixed number through:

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

## Asyncio, threads or processes {#choosing}

| Work                                     | Suitable tool                                    |
| ---------------------------------------- | ------------------------------------------------ |
| many requests, connections, waiting      | `asyncio`                                        |
| a few calls to a library without `async` | threads: `asyncio.to_thread`, `ThreadPoolExecutor` |
| heavy calculation on several cores       | processes: `ProcessPoolExecutor`                 |

In the usual version of Python, a global lock lets only one thread run Python code at a time. That is why threads help with waiting but not with calculating. Since Python 3.14, a separate build without this lock is officially supported.

:::note[Coming from JavaScript]
- A coroutine does not start when it is called, unlike an `async` function. Only `await` or `create_task` runs it.
- The event loop is not always there. `asyncio.run(main())` starts it and closes it again.
- `gather` corresponds to `Promise.all`, and `gather(..., return_exceptions=True)` roughly to `Promise.allSettled`.
- `asyncio.timeout` cancels the work for real. A promise that lost a `Promise.race` keeps running.
- Many libraries are synchronous. `requests` blocks the loop. Use `httpx` or `aiohttp`.
:::

## In a real program {#uses}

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

One shop does not answer in time. The result arrives anyway, after 0.2 seconds at the latest.

## Common mistakes {#mistakes}

:::mistake[Forgetting await]
`result = load("a")` stores a coroutine object, not the result. Typical signs are `<coroutine object ...>` in the output and the warning "was never awaited".
:::

:::mistake[Blocking the loop]
`time.sleep(1)` or a long calculation stops all tasks. Use `asyncio.sleep`, or move the work with `asyncio.to_thread`.
:::

:::mistake[await in a loop although the steps are independent]
The tasks then run one after another, and the program is as slow as before. Collect them and use `gather` or a `TaskGroup`.
:::

:::mistake[Making everything async]
Code that only calculates gains nothing from it. Asynchronous code is worth the effort only where there is much waiting.
:::

## Practice {#practice}

::exercise{slug="py-load-together"}

::exercise{slug="py-predict-async"}

::exercise{slug="py-fix-await"}

::exercise{slug="py-choose-concurrency"}

::exercise{slug="py-first-answers"}

## Check your knowledge {#check}

::knowledge-check
