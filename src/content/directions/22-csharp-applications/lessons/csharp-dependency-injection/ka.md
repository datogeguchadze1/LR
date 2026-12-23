---
title: Dependency Injection
summary: კლასმა საჭირო კი არ უნდა მოიტანოს, არამედ მიიღოს. პროგრამის ნაწილებს ერთმანეთისგან გამიჯნავ, გაიგებ, რას აკეთებს კონტეინერი, და ყოველი სერვისისთვის სწორ სიცოცხლის ხანგრძლივობას აირჩევ.
objectives:
  - დამოკიდებულებების გადაცემა კონსტრუქტორით
  - სერვისების რეგისტრაცია და მიღება კონტეინერით
  - singleton-ის, scoped-ისა და transient-ის გარჩევა
  - სიცოცხლის ხანგრძლივობის ტიპური შეცდომების ამოცნობა
---

## რატომ გადავცეთ {#why}

კლასი, რომელიც საკუთარ კავშირს მონაცემთა ბაზასთან, საკუთარ ფოსტის სერვისსა და საკუთარ საათს თავად ქმნის, მათზე მყარად არის მიბმული. მისი ტესტირება მონაცემთა ბაზის გარეშე შეუძლებელია, ფოსტის მომწოდებლის შეცვლა კი ყველა კლასის შეხებას ნიშნავს. **Dependency injection** ამას აბრუნებს: კლასი ამბობს, რა სჭირდება, და სხვა აწვდის.

:::beginner
შეადარე ორი ვერსია. ეს კლასი თავის ხელსაწყოს თავად მოიტანს:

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

ეს კი მას კონსტრუქტორით იღებს. მან მხოლოდ ის იცის, რომ არსებობს რაღაც, რასაც გაგზავნა შეუძლია:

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

`Welcome` ორივე შემთხვევაში ერთი და იგივეა. იცვლება მხოლოდ ის, რასაც გადასცემ: რაღაც კონსოლისთვის, წერილებისთვის ან fake ტესტებისთვის. სულ ეს არის dependency injection. ყველაფერი დანარჩენი მოხერხებულობაა.
:::

:::deep

## კონტეინერი ოც ხაზში {#own-container}

**Reflection**-ით პროგრამას საკუთარი ტიპების დათვალიერება შეუძლია. კონტეინერი ამით კითხულობს, რა პარამეტრები აქვს კონსტრუქტორს, და ჯერ მათ ქმნის:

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

ნამდვილი კონტეინერი იმავეს აკეთებს, ოღონდ უფრო სწრაფად, სიცოცხლის ხანგრძლივობებითა და უკეთესი შეცდომის შეტყობინებებით.

## რამდენიმე იმპლემენტაცია {#several}

თუ ინტერფეისის რამდენიმე იმპლემენტაციას დაარეგისტრირებ, კლასს ყველას მიღება შეუძლია `IEnumerable<IRule>`-ად. თუ კონკრეტული გჭირდება, არსებობს **keyed სერვისები**: `AddKeyedSingleton<ICache, FastCache>("fast")` და კონსტრუქტორში `[FromKeyedServices("fast")] ICache cache`.

## პარამეტრები {#options}

პარამეტრები ასევე გადაეცემა. თვისებებიანი კლასი `appsettings.json`-იდან ივსება და `IOptions<MailSettings>`-ად მიიღება:

```csharp
builder.Services
    .AddOptions<MailSettings>()
    .BindConfiguration("Mail")
    .ValidateDataAnnotations()
    .ValidateOnStart();
```

`ValidateOnStart`-ით პროგრამა საერთოდ არ ეშვება, თუ პარამეტრი აკლია. ეს სჯობს ღამით მომხდარ შეცდომას, როცა პირველი წერილი უნდა გაიგზავნოს.
:::

## კონტეინერი {#container}

დიდ პროგრამაში ასეთი კავშირი ასობითაა. ყველა ხელით რომ არ დაწერო, ერთხელ არეგისტრირებ, რომელი კლასი რომელ ინტერფეისს ეკუთვნის. შემდეგ **კონტეინერი** ყველაფერს აწყობს, დამოკიდებულებების დამოკიდებულებების ჩათვლით:

```csharp
using Microsoft.Extensions.DependencyInjection;

var services = new ServiceCollection();
services.AddSingleton<IClock, SystemClock>();
services.AddTransient<ISender, MailSender>();
services.AddTransient<Reminder>();

using ServiceProvider provider = services.BuildServiceProvider();
provider.GetRequiredService<Reminder>().Remind("water the flowers");
```

ვებ აპლიკაციაში ის უკვე არსებობს. სერვისებს `builder.Services`-ში არეგისტრირებ და framework მათ ყველგან გადასცემს, სადაც პარამეტრი ითხოვს.

თუ რამე დარეგისტრირებული არ არის, მიიღებ შეტყობინებას "Unable to resolve service for type 'IClock'". მაშინ რეგისტრაციაში ერთი ხაზი აკლია.

## რამდენ ხანს ცოცხლობს ობიექტი? {#lifetimes}

| რეგისტრაცია    | ახალი ობიექტი იქმნება                         | ტიპურია                                  |
| -------------- | --------------------------------------------- | ---------------------------------------- |
| `AddSingleton` | ერთხელ მთელი პროგრამისთვის                    | საათი, cache, პარამეტრები                |
| `AddScoped`    | ერთხელ თითო მოთხოვნაზე                        | ბაზის კონტექსტი, მიმდინარე მომხმარებელი  |
| `AddTransient` | ყოველ ჯერზე, როცა ვინმე ითხოვს                | პატარა დამხმარეები მდგომარეობის გარეშე   |

განსხვავება კარგად ჩანს ჩვენს პატარა კონტეინერზე, რომელიც ფუნქციებს იღებს:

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

`Scoped` მათ შორისაა: ერთი მოთხოვნის ფარგლებში ყველა ერთსა და იმავე ობიექტს იღებს, შემდეგი მოთხოვნა კი ახალს. ეს ზუსტად შეეფერება მონაცემთა ბაზის კონტექსტს, რომელიც ერთი მოთხოვნის ცვლილებებს აგროვებს.

ობიექტებს, რომლებიც `IDisposable`-ს ასრულებს, სიცოცხლის ბოლოს კონტეინერი ხურავს. მათთვის `using` არ გჭირდება.

## აწყობა ხელით {#composition}

კონტეინერი სავალდებულო არ არის. პატარა პროგრამაში უფრო ნათელია, თუ ნაწილებს ერთ ადგილას, სულ ზემოთ ააწყობ:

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

კონკრეტული კლასები მხოლოდ ამ ადგილმა იცის. ყველა დანარჩენმა ინტერფეისები იცის.

:::note[თუ JavaScript იცი]
- JavaScript-ში ჩვეულებრივ მოდულიდან მზა ობიექტს აიმპორტებ, ტესტები კი მოდულს ცვლის. C#-ში კონსტრუქტორი ღიად აცხადებს, რა სჭირდება კლასს.
- თუ Angular ან NestJS იცი, ეს კონტეინერიც იცი: `providers` შეესაბამება `builder.Services`-ს.
- React-ის context მსგავს ამოცანას წყვეტს: მნიშვნელობა ზემოთ მიეწოდება და ქვემოთ გამოიყენება ისე, რომ ყველა დონეს არ გადის.
:::

## რეალურ პროგრამაში {#uses}

ტიპურად ასე გამოიყურება ვებ აპლიკაციის დასაწყისი:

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

`OrderService` ყოველი მოთხოვნისთვის იქმნება, თავის `ShopContext`-თან ერთად. ტესტებისთვის რამდენიმე რეგისტრაცია იცვლება, პროგრამის დანარჩენი ნაწილი კი უცვლელი რჩება.

## ხშირი შეცდომები {#mistakes}

:::mistake[Singleton, რომელიც scoped სერვისს იჭერს]
თუ singleton მონაცემთა ბაზის კონტექსტს მიიღებს, მას სამუდამოდ ინახავს, ყველა მოთხოვნის გასწვრივ. დეველოპმენტის დროს ASP.NET Core ამას გაშვებისას გვატყობინებს. გარე სერვისიც scoped გახადე.
:::

:::mistake[მდგომარეობა singleton-ში]
Singleton ყველა მომხმარებლისთვის საერთოა. მასში ისეთი ველი, როგორიცაა `CurrentUser`, ერთ ადამიანს მეორის მონაცემებს აჩვენებს. ასეთი მდგომარეობის ადგილი scoped სერვისშია.
:::

:::mistake[კონტეინერის აქეთ-იქით გადაცემა]
კლასი, რომელიც `IServiceProvider`-ს იღებს და საჭიროს თავად იღებს იქიდან, თავის დამოკიდებულებებს მალავს. კონსტრუქტორში თავად სერვისები მოითხოვე.
:::

:::mistake[ათი პარამეტრი კონსტრუქტორში]
ეს dependency injection-ის პრობლემა არ არის. ის აჩვენებს, რომ კლასი ძალიან ბევრს აკეთებს. დაყავი.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-inject-sender"}

::exercise{slug="cs-predict-lifetimes"}

::exercise{slug="cs-fix-shared-cart"}

::exercise{slug="cs-choose-lifetime"}

::exercise{slug="cs-price-rules"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
