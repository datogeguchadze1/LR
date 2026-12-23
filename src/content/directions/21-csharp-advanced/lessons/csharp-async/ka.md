---
title: ასინქრონული კოდი async-ითა და await-ით
summary: ლოდინისას ნუ გაჩერდები. დაწერ მეთოდებს, რომლებიც ფაილებს, ქსელსა და მონაცემთა ბაზებს დაბლოკვის გარეშე ელოდება, რამდენიმე საქმეს ერთდროულად დაიწყებ და იმას გააუქმებ, რაც ძალიან დიდხანს გრძელდება.
objectives:
  - ასინქრონული მეთოდების დაწერა async-ით, await-ითა და Task-ით
  - რამდენიმე ამოცანის ერთდროულად გაშვება Task.WhenAll-ით
  - გამონაკლისებისა და დროის ლიმიტების დამუშავება
  - სამუშაოს გაუქმება CancellationToken-ით
---

## რატომ ასინქრონულად {#why}

სხვა სერვერთან მოთხოვნა შეიძლება 200 მილიწამს გაგრძელდეს. პროცესორისთვის ეს მარადისობაა. პროგრამა, რომელიც ამ დროს უბრალოდ დგას, ფანჯარას ყინავს ან ვებგვერდის ყოველი სტუმრისთვის ცალკე ნაკადი სჭირდება. **ასინქრონული** კოდი ლოდინისას მართვას აბრუნებს და აგრძელებს, როცა პასუხი მოვა.

:::beginner
წარმოიდგინე სამზარეულო: წყალს დგამ და სანამ ცხელდება, პურს ჭრი. ქვაბთან არ დგახარ.

`await` ნიშნავს: აქ დაელოდე შედეგს, მაგრამ მანამდე სხვებს მუშაობა აცადე. მეთოდი, რომელიც `await`-ს იყენებს, `async`-ით აღინიშნება და `Task`-ს აბრუნებს:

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

- `Task<string>` დაპირებაა: მოგვიანებით იქნება `string`.
- `Task.Delay(100)` 100 მილიწამს იცდის. მაგალითებში ის ცვლის ყველაფერს, რასაც დრო სჭირდება, მაგალითად მოთხოვნას.
- `await` ამოცანიდან მზა `string`-ს იღებს.

მეთოდი შედეგის გარეშე მხოლოდ `Task`-ს აბრუნებს. შეთანხმებით, სახელები `Async`-ით მთავრდება.
:::

:::deep

## რას აკეთებს აქედან კომპილატორი {#state-machine}

`async` მეთოდი ჩვეულებრივ სრულდება პირველ `await`-მდე, რომელიც დაუმთავრებელს ელოდება. იქ ის გამომძახებელს `Task`-ს უბრუნებს და თავის ადგილსა და ლოკალურ ცვლადებს იმახსოვრებს. როცა მოსალოდნელი ამოცანა მთავრდება, იქიდან აგრძელებს. ამისთვის კომპილატორი პატარა მდგომარეობების მანქანას ქმნის:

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

ანუ ასინქრონული არ ნიშნავს "სხვა ნაკადში". ქსელის ან დისკის ლოდინისას ნაკადი საერთოდ არ არის დაკავებული. ხანგრძლივი **გამოთვლებისთვის** კი არსებობს `Task.Run`, რომელიც მათ სხვა ნაკადში გადაიტანს.

## ასინქრონული ნაკადები {#async-streams}

თუ შედეგები ერთმანეთის მიყოლებით მოდის, მაგალითად გვერდებად, მეთოდს `IAsyncEnumerable<T>`-ის დაბრუნება შეუძლია. მას `await foreach`-ით კითხულობენ:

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

## ერთდროულად გაშვებულების შეზღუდვა {#throttling}

ათასი ერთდროული მოთხოვნა ნებისმიერ სერვერს გადატვირთავს. `SemaphoreSlim` მხოლოდ გარკვეულ რაოდენობას ატარებს:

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

რამდენიმე ნაკადის შემთხვევაში `running++`-საც დაცვა დასჭირდებოდა, მაგალითად `Interlocked.Increment`-ით.
:::

## რიგრიგობით თუ ერთად {#when-all}

ზედიზედ ორი `await` ორჯერ იცდის. თუ ამოცანები ერთმანეთზე დამოკიდებული არ არის, ჯერ ყველა დაიწყე და შემდეგ დაელოდე:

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

ფასი პირველი სრულდება, თუმცა მეორე დაიწყო. მთლიანობაში მხოლოდ იმდენი დრო სჭირდება, რამდენიც ყველაზე ნელ ამოცანას. შედეგები მაინც იმ თანმიმდევრობით მოდის, რომლითაც ამოცანები გადაეცი.

LINQ-ით ასე მთელი სიის ჩატვირთვა შეიძლება:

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

| მეთოდი          | რას ელოდება                                            |
| --------------- | ------------------------------------------------------ |
| `Task.WhenAll`  | სანამ ყველა დასრულდება                                 |
| `Task.WhenAny`  | სანამ პირველი დასრულდება                               |
| `Task.WhenEach` | ერთს მეორის მიყოლებით, დასრულების თანმიმდევრობით        |

## გამონაკლისები {#exceptions}

ასინქრონულ მეთოდში მომხდარი გამონაკლისი ამოცანაში ინახება და `await`-თან ჩნდება. ამიტომ `try` და `catch` ჩვეულებრივ მუშაობს:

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

თუ `await` დაგავიწყდა, გამონაკლისს ვერავინ შეამჩნევს. კომპილატორი ამაზე გაფრთხილებს:

```csharp title="forgotten.cs" runnable
SaveAsync(); // warning: the call is not awaited
Console.WriteLine("everything saved?"); // everything saved?

async Task SaveAsync()
{
    await Task.Delay(10);
    throw new InvalidOperationException("The disk is full");
}
```

## გაუქმება და დროის ლიმიტები {#cancellation}

ვინც რამეს იწყებს, მისი გაჩერებაც უნდა შეეძლოს. ამისთვის `CancellationToken` ყველა მეთოდს გადაეცემა. სიგნალს `CancellationTokenSource` იძლევა, აქ დროის ლიმიტის შემდეგ:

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

`source.Cancel()` სიგნალს ხელით იძლევა, მაგალითად, თუ მომხმარებელი "გაუქმებას" დააჭერს. საკუთარ ციკლში რეგულარულად შეამოწმე `token.ThrowIfCancellationRequested()`-ით.

თუ მხოლოდ ერთი ამოცანის ლოდინის დროის შეზღუდვა გინდა, `WaitAsync` უფრო მოკლეა:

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

:::note[თუ JavaScript იცი]
- `async` და `await` თითქმის ერთნაირად მუშაობს. `Task<T>` შეესაბამება `Promise<T>`-ს, `Task.WhenAll` `Promise.all`-ს, `Task.WhenAny` კი `Promise.race`-ს.
- `Task.Delay(100)` ცვლის კარგად ცნობილ `new Promise(r => setTimeout(r, 100))`-ს.
- .NET პროგრამებს რამდენიმე ნაკადი აქვს. `await`-ის შემდეგ კოდი შეიძლება სხვა ნაკადში გაგრძელდეს და ორმა ამოცანამ მართლა ერთდროულად ითვალოს. მაშინ საზიარო ცვლადებს დაცვა სჭირდება.
- `CancellationToken` შეესაბამება `AbortSignal`-ს.
:::

## რეალურ პროგრამაში {#uses}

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

ლოდინის დრო ყოველ მცდელობასთან იზრდება, რომ გადატვირთულმა სერვერმა მოსულიერება შეძლოს. ბოლო მცდელობის შემდეგ `when` აღარ სრულდება და გამონაკლისი გამომძახებლამდე აღწევს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ლოდინი .Result-ით ან .Wait()-ით]
ორივე ნაკადს ბლოკავს და პროგრამა შეიძლება სამუდამოდ გააჩეროს. გამოიყენე `await` და გამომძახებელი მეთოდიც `async` გახადე, სულ ზემოთ ასვლამდე.
:::

:::mistake[async void]
`async void` მეთოდს ვერავინ დაელოდება და მის გამონაკლისებს ვერავინ დაიჭერს. დააბრუნე `Task`. ერთადერთი გამონაკლისი ამ წესიდან მოვლენების დამმუშავებლებია.
:::

:::mistake[ზედმეტი await ციკლში]
`foreach (var id in ids) { await LoadAsync(id); }` ერთმანეთის მიყოლებით ტვირთავს. თუ თანმიმდევრობას მნიშვნელობა არ აქვს, გამოიყენე `Task.WhenAll`.
:::

:::mistake[token-ის გადაუცემლობა]
თუ მეთოდი `CancellationToken`-ს იღებს და შემდეგს არ გადასცემს, გაუქმებას იქ გავლენა არ აქვს.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-load-together"}

::exercise{slug="cs-predict-async"}

::exercise{slug="cs-fix-async"}

::exercise{slug="cs-choose-async"}

::exercise{slug="cs-fallback-server"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
