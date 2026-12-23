---
title: Dependency Injection
summary: Classes should not fetch what they need, but receive it. You will separate the parts of a program, understand what a container does, and choose the right lifetime for every service.
objectives:
  - Hand over dependencies through the constructor
  - Register and resolve services with a container
  - Tell singleton, scoped and transient apart
  - Recognise typical mistakes with lifetimes
---

## Why hand things over {#why}

A class that creates its own database connection, its own e-mail service and its own clock is firmly wired to them. It cannot be tested without a database, and changing the e-mail provider means touching every class. **Dependency injection** turns this round: the class says what it needs, and somebody else provides it.

:::beginner
Compare the two versions. This class fetches its tool itself:

```csharp title="fixed.cs" runnable
new Welcome().Greet("Nino"); // the text always goes to the console

class Welcome
{
    private readonly ConsoleSender _sender = new();

    public void Greet(string name) => _sender.Send($"Hello, {name}!");
}

class ConsoleSender
{
    public void Send(string text) => Console.WriteLine(text);
}
```

This one receives it through the constructor. It only knows that there is something that can send:

```csharp title="injected.cs" runnable
var welcome = new Welcome(new ConsoleSender());
welcome.Greet("Nino");

var loud = new Welcome(new LoudSender());
loud.Greet("Luka");

interface ISender
{
    void Send(string text);
}

class ConsoleSender : ISender
{
    public void Send(string text) => Console.WriteLine(text);
}

class LoudSender : ISender
{
    public void Send(string text) => Console.WriteLine(text.ToUpper());
}

class Welcome(ISender sender)
{
    public void Greet(string name) => sender.Send($"Hello, {name}!");
}
```

`Welcome` is the same in both cases. What changes is only what you hand over: something for the console, for e-mails, or a fake for tests. That is all there is to dependency injection. Everything else is convenience.
:::

:::deep

## A container in twenty lines {#own-container}

With **reflection**, a program can look at its own types. A container uses this to read which parameters a constructor has, and creates them first:

```csharp runnable
var container = new Container();
container.Add<IClock, FixedClock>();
container.Add<ISender, ConsoleSender>();
container.Add<Reminder, Reminder>();

container.Get<Reminder>().Remind("water the flowers"); // 08:00 water the flowers

interface IClock
{
    string Now { get; }
}

class FixedClock : IClock
{
    public string Now => "08:00";
}

interface ISender
{
    void Send(string text);
}

class ConsoleSender : ISender
{
    public void Send(string text) => Console.WriteLine(text);
}

class Reminder(IClock clock, ISender sender)
{
    public void Remind(string text) => sender.Send($"{clock.Now} {text}");
}

class Container
{
    private readonly Dictionary<Type, Type> _types = [];

    public void Add<TService, TImplementation>() where TImplementation : TService =>
        _types[typeof(TService)] = typeof(TImplementation);

    public T Get<T>() => (T)Get(typeof(T));

    private object Get(Type service)
    {
        if (!_types.TryGetValue(service, out Type? type))
        {
            throw new InvalidOperationException($"{service.Name} is not registered");
        }
        var constructor = type.GetConstructors()[0];
        object[] arguments = [.. constructor.GetParameters().Select(p => Get(p.ParameterType))];
        return constructor.Invoke(arguments);
    }
}
```

The real container does the same, only faster, with lifetimes and with better error messages.

## Several implementations {#several}

If you register several implementations of an interface, a class can receive all of them as `IEnumerable<IRule>`. If you need a particular one, there are **keyed services**: `AddKeyedSingleton<ICache, FastCache>("fast")` and, in the constructor, `[FromKeyedServices("fast")] ICache cache`.

## Settings {#options}

Settings are handed over in the same way. A class with properties is filled from `appsettings.json` and received as `IOptions<MailSettings>`:

```csharp
builder.Services
    .AddOptions<MailSettings>()
    .BindConfiguration("Mail")
    .ValidateDataAnnotations()
    .ValidateOnStart();
```

With `ValidateOnStart`, the program does not start at all if a setting is missing. That is better than an error at night when the first e-mail is to be sent.
:::

## The container {#container}

In a large program, there are hundreds of such connections. To avoid writing them all by hand, you register once which class belongs to which interface. The **container** then builds everything, including the dependencies of the dependencies:

```csharp
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddSingleton<IClock, SystemClock>();
services.AddTransient<ISender, MailSender>();
services.AddTransient<Reminder>();

using ServiceProvider provider = services.BuildServiceProvider();
provider.GetRequiredService<Reminder>().Remind("water the flowers");
```

In a web application, it is already there. You register at `builder.Services`, and the framework hands the services over wherever a parameter asks for them.

If something is not registered, you get the message "Unable to resolve service for type 'IClock'". Then a line is missing in the registration.

## How long does an object live? {#lifetimes}

| Registration   | A new object is created                       | Typical for                              |
| -------------- | --------------------------------------------- | ---------------------------------------- |
| `AddSingleton` | once for the whole program                    | clock, cache, settings                   |
| `AddScoped`    | once per request                              | database context, current user           |
| `AddTransient` | each time somebody asks for it                | small helpers without a state            |

The difference is easy to see with a small container of our own that receives functions:

```csharp title="lifetimes.cs" runnable
var services = new Services();
int created = 0;
services.AddSingleton(_ => new Cache(++created));
services.AddTransient(_ => new Basket(++created));

Console.WriteLine(services.Get<Cache>().Number); // 1
Console.WriteLine(services.Get<Cache>().Number); // 1
Console.WriteLine(services.Get<Basket>().Number); // 2
Console.WriteLine(services.Get<Basket>().Number); // 3

record Cache(int Number);

record Basket(int Number);

class Services
{
    private readonly Dictionary<Type, Func<Services, object>> _create = [];

    public void AddTransient<T>(Func<Services, T> create) where T : class => _create[typeof(T)] = create;

    public void AddSingleton<T>(Func<Services, T> create) where T : class
    {
        T? instance = null;
        _create[typeof(T)] = services => instance ??= create(services);
    }

    public T Get<T>() where T : class => (T)_create[typeof(T)](this);
}
```

`Scoped` lies in between: within one request, everybody receives the same object, and the next request gets a new one. This is exactly right for a database context, which collects the changes of one request.

Objects that implement `IDisposable` are closed by the container at the end of their lifetime. You do not need `using` for them.

## Composing by hand {#composition}

A container is not compulsory. In a small program, it is clearer to put the parts together at one place, at the very top:

```csharp title="composition.cs" runnable
var log = new MemoryLog();
var shop = new Shop(new FixedPrices(), log);

Console.WriteLine(shop.Buy("tea", 3)); // 10.50
Console.WriteLine(log.Lines[0]); // 3 x tea

interface IPrices
{
    decimal For(string product);
}

interface ILog
{
    void Write(string line);
}

class FixedPrices : IPrices
{
    public decimal For(string product) => product == "tea" ? 3.50m : 5m;
}

class MemoryLog : ILog
{
    public List<string> Lines { get; } = [];

    public void Write(string line) => Lines.Add(line);
}

class Shop(IPrices prices, ILog log)
{
    public decimal Buy(string product, int count)
    {
        log.Write($"{count} x {product}");
        return prices.For(product) * count;
    }
}
```

Only this place knows the actual classes. All others know interfaces.

:::note[Coming from JavaScript]
- In JavaScript, you usually import a ready-made object from a module, and tests replace the module. In C#, the constructor states openly what a class needs.
- If you know Angular or NestJS, you know this container: `providers` corresponds to `builder.Services`.
- React's context solves a similar task: a value is provided at the top and used further down without passing through every level.
:::

## In a real program {#uses}

This is what the start of a web application typically looks like:

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddDbContext<ShopContext>();
builder.Services.AddScoped<OrderService>();
builder.Services.AddHttpClient<WeatherClient>();

var app = builder.Build();

app.MapPost("/orders", (NewOrder order, OrderService service) => service.PlaceAsync(order));

app.Run();
```

`OrderService` is created for each request, together with its `ShopContext`. For the tests, a few registrations are replaced, and the rest of the program remains as it is.

## Common mistakes {#mistakes}

:::mistake[A singleton that holds on to a scoped service]
If a singleton receives a database context, it keeps it for ever, across all requests. During development, ASP.NET Core reports this at the start. Make the outer service scoped as well.
:::

:::mistake[State in a singleton]
All users share a singleton. A field such as `CurrentUser` in it shows one person the data of another. Such state belongs in a scoped service.
:::

:::mistake[Passing the container around]
A class that receives `IServiceProvider` and fetches what it needs hides its dependencies. Ask for the services themselves in the constructor.
:::

:::mistake[Ten parameters in the constructor]
This is not a problem of dependency injection. It shows that the class does too much. Divide it.
:::

## Practice {#practice}

::exercise{slug="cs-inject-sender"}

::exercise{slug="cs-predict-lifetimes"}

::exercise{slug="cs-fix-shared-cart"}

::exercise{slug="cs-choose-lifetime"}

::exercise{slug="cs-price-rules"}

## Check your knowledge {#check}

::knowledge-check
