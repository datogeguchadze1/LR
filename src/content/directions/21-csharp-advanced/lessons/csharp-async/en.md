---
title: Asynchronous Code with async and await
summary: Do not stand still while waiting. You will write methods that wait for files, networks and databases without blocking, start several things at the same time, and cancel what takes too long.
objectives:
  - Write asynchronous methods with async, await and Task
  - Let several tasks run at the same time with Task.WhenAll
  - Handle exceptions and time limits
  - Cancel work with a CancellationToken
---

## Why asynchronous {#why}

A request to another server takes perhaps 200 milliseconds. For a processor, that is an eternity. A program that simply stands still during this time freezes its window, or needs a separate thread for each visitor of a web page. **Asynchronous** code hands back control while it is waiting and continues when the answer is there.

:::beginner
Think of a kitchen: you put the water on, and while it heats up, you cut the bread. You do not stand in front of the pot.

`await` means: wait here for the result, but let others work in the meantime. A method that uses `await` is marked with `async` and returns a `Task`:

```csharp title="first.cs" runnable
Console.WriteLine("start");
string tea = await MakeTeaAsync();
Console.WriteLine(tea); // tea is ready

async Task<string> MakeTeaAsync()
{
    await Task.Delay(100);
    return "tea is ready";
}
```

- `Task<string>` is a promise: there will be a `string` later.
- `Task.Delay(100)` waits for 100 milliseconds. In the examples, it stands for everything that takes time, such as a request.
- `await` takes the finished `string` out of the task.

A method without a result returns only `Task`. By convention, the names end in `Async`.
:::

:::deep

## What the compiler makes of it {#state-machine}

An `async` method runs normally up to the first `await` on something unfinished. There, it returns a `Task` to the caller and remembers its position and its local variables. Once the awaited task is finished, it continues from there. For this, the compiler creates a small state machine:

```csharp runnable
Task work = WorkAsync();
Console.WriteLine("back in the main program");
await work;

async Task WorkAsync()
{
    Console.WriteLine("starts immediately");
    await Task.Delay(20);
    Console.WriteLine("continues later");
}
```

So asynchronous does not mean "on another thread". While waiting for a network or a disk, no thread is occupied at all. For long **calculations**, on the other hand, there is `Task.Run`, which moves them to another thread.

## Asynchronous streams {#async-streams}

If results arrive one after the other, for example page by page, a method can return `IAsyncEnumerable<T>`. It is read with `await foreach`:

```csharp runnable
await foreach (string page in LoadPagesAsync(3))
{
    Console.WriteLine(page);
}

async IAsyncEnumerable<string> LoadPagesAsync(int count)
{
    for (int i = 1; i <= count; i++)
    {
        await Task.Delay(10);
        yield return $"page {i}";
    }
}
```

## Limiting how many run at once {#throttling}

A thousand requests at the same time overload any server. A `SemaphoreSlim` lets only a certain number through:

```csharp runnable
using var gate = new SemaphoreSlim(2);
int running = 0;
int most = 0;

await Task.WhenAll(Enumerable.Range(1, 6).Select(LoadAsync));
Console.WriteLine($"at most {most} at once"); // at most 2 at once

async Task LoadAsync(int id)
{
    await gate.WaitAsync();
    try
    {
        running++;
        most = Math.Max(most, running);
        await Task.Delay(10);
        running--;
    }
    finally
    {
        gate.Release();
    }
}
```

On several threads, `running++` would have to be protected as well, for example with `Interlocked.Increment`.
:::

## One after the other or together {#when-all}

Two `await` in a row wait twice. If the tasks do not depend on each other, start them all first and wait afterwards:

```csharp title="together.cs" runnable
Task<int> stock = LoadAsync("stock", 60, 12);
Task<int> price = LoadAsync("price", 30, 5);

Console.WriteLine("both are running");
int[] results = await Task.WhenAll(stock, price);
Console.WriteLine($"worth {results[0] * results[1]}"); // worth 60

async Task<int> LoadAsync(string name, int delay, int value)
{
    Console.WriteLine($"{name}: start");
    await Task.Delay(delay);
    Console.WriteLine($"{name}: finished");
    return value;
}
```

The price is finished first, although it was started second. Altogether it takes only as long as the slowest task. The results still come in the order in which you handed over the tasks.

With LINQ, a whole list can be loaded in this way:

```csharp title="many.cs" runnable
string[] cities = ["Tbilisi", "Batumi", "Kutaisi"];

string[] reports = await Task.WhenAll(cities.Select(GetWeatherAsync));
Console.WriteLine(string.Join(" | ", reports)); // Tbilisi: 7 | Batumi: 6 | Kutaisi: 7

async Task<string> GetWeatherAsync(string city)
{
    await Task.Delay(20);
    return $"{city}: {city.Length}";
}
```

| Method          | Waits                                                  |
| --------------- | ------------------------------------------------------ |
| `Task.WhenAll`  | until all are finished                                 |
| `Task.WhenAny`  | until the first one is finished                        |
| `Task.WhenEach` | for one after the other, in the order in which they finish |

## Exceptions {#exceptions}

An exception in an asynchronous method is stored in the task and raised at the `await`. So `try` and `catch` work as usual:

```csharp title="exceptions.cs" runnable
try
{
    await LoadAsync(-1);
}
catch (ArgumentException exception)
{
    Console.WriteLine(exception.Message); // id must be positive
}

async Task LoadAsync(int id)
{
    await Task.Delay(10);
    if (id < 0)
    {
        throw new ArgumentException("id must be positive");
    }
}
```

If you forget the `await`, nobody notices the exception. The compiler warns you about it:

```csharp title="forgotten.cs" runnable
SaveAsync(); // warning: the call is not awaited
Console.WriteLine("everything saved?"); // everything saved?

async Task SaveAsync()
{
    await Task.Delay(10);
    throw new InvalidOperationException("The disk is full");
}
```

## Cancelling and time limits {#cancellation}

Whoever starts something should be able to stop it. For this, a `CancellationToken` is passed through all methods. The `CancellationTokenSource` gives the signal, here after a time limit:

```csharp title="cancel.cs" runnable
using var source = new CancellationTokenSource(TimeSpan.FromMilliseconds(50));

try
{
    await DownloadAsync(source.Token);
}
catch (OperationCanceledException)
{
    Console.WriteLine("took too long"); // took too long
}

async Task DownloadAsync(CancellationToken token)
{
    await Task.Delay(5000, token);
    Console.WriteLine("never reached");
}
```

`source.Cancel()` gives the signal by hand, for instance if the user presses "Cancel". In a loop of your own, check regularly with `token.ThrowIfCancellationRequested()`.

If you only want to limit the waiting time for a single task, `WaitAsync` is shorter:

```csharp title="timeout.cs" runnable
try
{
    await Task.Delay(5000).WaitAsync(TimeSpan.FromMilliseconds(30));
}
catch (TimeoutException)
{
    Console.WriteLine("no answer"); // no answer
}
```

:::note[Coming from JavaScript]
- `async` and `await` work almost in the same way. A `Task<T>` corresponds to a `Promise<T>`, `Task.WhenAll` to `Promise.all`, and `Task.WhenAny` to `Promise.race`.
- `Task.Delay(100)` replaces the well-known `new Promise(r => setTimeout(r, 100))`.
- .NET programs have several threads. After an `await`, the code may continue on another one, and two tasks may really calculate at the same time. Shared variables then need protection.
- A `CancellationToken` corresponds to an `AbortSignal`.
:::

## In a real program {#uses}

```csharp title="retry.cs" runnable
int attempts = 0;
string data = await RetryAsync(LoadAsync, times: 3);
Console.WriteLine($"{data} after {attempts} attempts"); // prices after 3 attempts

async Task<string> LoadAsync()
{
    attempts++;
    await Task.Delay(5);
    return attempts < 3 ? throw new IOException("connection lost") : "prices";
}

async Task<T> RetryAsync<T>(Func<Task<T>> action, int times)
{
    for (int attempt = 1; ; attempt++)
    {
        try
        {
            return await action();
        }
        catch (IOException exception) when (attempt < times)
        {
            Console.WriteLine($"attempt {attempt}: {exception.Message}");
            await Task.Delay(10 * attempt);
        }
    }
}
```

The waiting time grows with each attempt, so that an overloaded server can recover. After the last attempt, `when` no longer applies and the exception reaches the caller.

## Common mistakes {#mistakes}

:::mistake[Waiting with .Result or .Wait()]
Both block the thread and can bring the program to a standstill for ever. Use `await` and make the calling method `async` as well, right up to the top.
:::

:::mistake[async void]
Nobody can wait for a method with `async void`, and its exceptions cannot be caught. Return `Task`. The only exception to this rule is event handlers.
:::

:::mistake[await inside a loop without need]
`foreach (var id in ids) { await LoadAsync(id); }` loads one after the other. If the order does not matter, use `Task.WhenAll`.
:::

:::mistake[Not passing on the token]
If a method receives a `CancellationToken` and does not hand it to the next one, cancelling has no effect there.
:::

## Practice {#practice}

::exercise{slug="cs-load-together"}

::exercise{slug="cs-predict-async"}

::exercise{slug="cs-fix-async"}

::exercise{slug="cs-choose-async"}

::exercise{slug="cs-fallback-server"}

## Check your knowledge {#check}

::knowledge-check
