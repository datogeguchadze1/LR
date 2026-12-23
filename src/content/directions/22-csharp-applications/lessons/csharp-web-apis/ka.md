---
title: ვებ API-ები ASP.NET Core-ით
summary: შენი პროგრამა ქსელით ხელმისაწვდომი გახადე. endpoint-ებს აღწერ, მნიშვნელობებს მისამართიდან და ტანიდან წაიკითხავ, სწორი სტატუს კოდებით უპასუხებ და ყველაფერს შეამოწმებ, რაც გარედან მოდის.
objectives:
  - Endpoint-ების შექმნა minimal API-ებით
  - route-ის, query-სა და JSON-ის მნიშვნელობების წაკითხვა
  - შესაფერისი სტატუს კოდებით პასუხი
  - შეყვანილი მონაცემების შემოწმება და API-ის ტესტირება
---

## რატომ ვებ API {#why}

ტელეფონის აპს, ვებგვერდსა და მაღაზიის სალაროს ერთი და იგივე პროდუქტები და შეკვეთები სჭირდება. არცერთი არ უნდა მიმართავდეს მონაცემთა ბაზას პირდაპირ. ამის ნაცვლად ისინი **ვებ API-ს** ეკითხებიან: პროგრამას, რომელიც მოთხოვნებს ელოდება, ამოწმებს და JSON-ით პასუხობს. .NET-ში ამისთვის არსებობს framework **ASP.NET Core**.

:::beginner
მოთხოვნა შედგება **მეთოდისა** და **გზისგან**, მაგალითად `GET /products/7`. პასუხი შეიცავს **სტატუს კოდს** და, ჩვეულებრივ, JSON-ს.

ეს სრული სერვერია:

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/", () => "Hello!");
app.MapGet("/products/{id}", (int id) => new Product(id, "tea", 3.50m));

app.Run();

record Product(int Id, string Name, decimal Price);
```

ასე ქმნი და უშვებ:

```bash
dotnet new web -n Shop
cd Shop
dotnet run
```

- `MapGet` ამბობს: თუ ამ გზისთვის `GET` მოთხოვნა მოვა, ეს ფუნქცია გამოიძახე.
- `{id}` ადგილმჭერია. მისი მნიშვნელობა პარამეტრში `id` ხვდება, უკვე `int`-ად გარდაქმნილი.
- დაბრუნებული ობიექტი ავტომატურად JSON-ად იქცევა.

ანუ endpoint ჩვეულებრივი ფუნქციაა. მისი გამოცდა სერვერის გარეშეც შეგიძლია:

```csharp title="handler.cs" runnable
using System.Text.Json;

Func<int, Product> getProduct = id => new Product(id, "tea", 3.50m);

string json = JsonSerializer.Serialize(getProduct(7), JsonSerializerOptions.Web);
Console.WriteLine(json); // {"id":7,"name":"tea","price":3.50}

record Product(int Id, string Name, decimal Price);
```

ამ გაკვეთილის გასაშვებ მაგალითებში ფუნქციებს სწორედ ასე, პირდაპირ ვიძახებთ.
:::

:::deep

## Middleware {#middleware}

ყოველი მოთხოვნა endpoint-მდე ფუნქციების ჯაჭვს გადის: ჟურნალი, გამონაკლისების დამუშავება, ავტორიზაცია. ყოველ რგოლს შეუძლია რაღაც მანამდე და მერე გააკეთოს ან თავად უპასუხოს და ჯაჭვი დაასრულოს:

```csharp runnable
Func<string, string> endpoint = path => $"content of {path}";

Func<string, string> withSignIn = Protect(endpoint);
Func<string, string> app = Log(withSignIn);

Console.WriteLine(app("/public"));
Console.WriteLine(app("/admin"));

Func<string, string> Protect(Func<string, string> next) =>
    path => path.StartsWith("/admin") ? "401" : next(path);

Func<string, string> Log(Func<string, string> next) => path =>
{
    string answer = next(path);
    Console.WriteLine($"{path}: {answer.Length} characters");
    return answer;
};
```

ASP.NET Core-ში იგივე ასე იწერება: `app.Use(async (context, next) => { ... await next(context); ... })`. რეგისტრაციის თანმიმდევრობა ის თანმიმდევრობაა, რომლითაც მოთხოვნა გადის.

## ერთგვაროვანი შეცდომები {#problem-details}

შეცდომის შეტყობინებებისთვის არსებობს სტანდარტი სახელად **Problem Details**. თუ მას ყველა endpoint იყენებს, კლიენტებს შეცდომების ერთ ადგილას დამუშავება შეუძლიათ:

```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();

return TypedResults.Problem("The warehouse is not answering", statusCode: 503);
```

გამონაკლისის ტექსტი გარეთ არასდროს გააგზავნო. მან შეიძლება ბილიკები, SQL ან სერვერების სახელები გაამჟღავნოს. ამის ნაცვლად ჟურნალში ჩაწერე.

## ჯგუფები და ფაილები {#groups}

ორმოცდაათი endpoint-ით ერთი ფაილი დამაბნეველი ხდება. `MapGroup` რამდენიმე endpoint-ს საერთო დასაწყისს აძლევს, extension მეთოდს კი ისინი საკუთარ ფაილში გადააქვს:

```csharp
app.MapGroup("/products").MapProducts();

static class ProductEndpoints
{
    public static void MapProducts(this RouteGroupBuilder group)
    {
        group.MapGet("/", GetAll);
        group.MapGet("/{id}", GetById);
        group.MapPost("/", Create).RequireAuthorization();
    }
}
```
:::

## ჩვეულებრივი მეთოდები {#methods}

| მოთხოვნა                | მნიშვნელობა                | წარმატება                    |
| ----------------------- | -------------------------- | ---------------------------- |
| `GET /products`         | ყველას წაკითხვა            | 200 სიით                     |
| `GET /products/7`       | ერთის წაკითხვა             | 200, ან 404, თუ არ არსებობს  |
| `POST /products`        | შექმნა                     | 201 ახალი მისამართით         |
| `PUT /products/7`       | ჩანაცვლება                 | 200 ან 204                   |
| `DELETE /products/7`    | წაშლა                      | 204 შიგთავსის გარეშე         |

პასუხებს `TypedResults` ქმნის. თუ მეთოდს რამდენიმე შესაძლო პასუხი აქვს, `Results<...>` მათ ჩამოთვლის, კომპილატორი კი ამოწმებს, რომ სხვა არ მოხდეს:

```csharp
app.MapGet("/products/{id}", async Task<Results<Ok<Product>, NotFound>> (int id, ShopContext db) =>
    await db.Products.FindAsync(id) is { } product
        ? TypedResults.Ok(product)
        : TypedResults.NotFound());
```

ამის უკან მდგომი ლოგიკის გამეორება პატარა record-ით შეიძლება:

```csharp title="results.cs" runnable
var products = new Dictionary<int, string> { [1] = "tea", [2] = "cake" };

Console.WriteLine(Get(1)); // Answer { Status = 200, Body = tea }
Console.WriteLine(Get(9).Status); // 404
Console.WriteLine(Delete(1).Status); // 204
Console.WriteLine(Delete(1).Status); // 404

Answer Get(int id) => products.TryGetValue(id, out string? name) ? new(200, name) : new(404);

Answer Delete(int id) => products.Remove(id) ? new(204) : new(404);

record Answer(int Status, object? Body = null);
```

## საიდან მოდის პარამეტრები {#binding}

ASP.NET Core ყოველი პარამეტრის წყაროს ტიპითა და სახელით ცნობს:

```csharp
app.MapGet("/search", (string? text, int page = 1) => ...);

app.MapPost("/products", (NewProduct product, ProductService service) => ...);
```

- `text` და `page` გზაში არ გვხვდება, ამიტომ query-დან მოდის: `/search?text=tea&page=2`. `?`-ით ან ნაგულისხმევი მნიშვნელობით ისინი არასავალდებულოა.
- `NewProduct` კლასია, ამიტომ ტანში მოსული JSON-იდან იკითხება.
- `ProductService` სერვისად არის დარეგისტრირებული, ამიტომ კონტეინერიდან მოდის.

თუ მნიშვნელობის გარდაქმნა შეუძლებელია, მაგალითად `/products/abc` `int`-ისთვის, framework 400-ით ან 404-ით პასუხობს და შენი ფუნქცია საერთოდ არ გამოიძახება.

## არასდროს ენდო შეყვანილ მონაცემებს {#validation}

ყველაფერი, რაც გარედან მოდის, შეიძლება არასწორი იყოს, განზრახ ან შემთხვევით. გამოყენებამდე შეამოწმე. მე-10 ვერსიიდან record-ზე დაწერილი ატრიბუტები საკმარისია:

```csharp
using System.ComponentModel.DataAnnotations;

builder.Services.AddValidation();

record NewProduct(
    [Required, StringLength(50)] string Name,
    [Range(0.01, 10_000)] decimal Price);
```

თუ წესი დაირღვა, კლიენტი იღებს 400-ს შეცდომების სიით ველების მიხედვით. ასეთი შემოწმების დაწერა ხელითაც შეგიძლია:

```csharp title="validation.cs" runnable
Print(Validate(new NewProduct("tea", 3.50m)));
Print(Validate(new NewProduct(" ", -1m)));

Dictionary<string, string> Validate(NewProduct product)
{
    var errors = new Dictionary<string, string>();
    if (string.IsNullOrWhiteSpace(product.Name))
    {
        errors["name"] = "is required";
    }
    if (product.Price <= 0)
    {
        errors["price"] = "must be positive";
    }
    return errors;
}

void Print(Dictionary<string, string> errors) =>
    Console.WriteLine(errors.Count == 0 ? "201" : $"400: {string.Join(", ", errors.Select(e => $"{e.Key} {e.Value}"))}");

record NewProduct(string Name, decimal Price);
```

`NewProduct`-ს შეგნებულად არ აქვს `Id`. მიიღე მხოლოდ ის, რისი განსაზღვრაც კლიენტს შეუძლია, და გაგზავნე მხოლოდ ის, რისი დანახვაც მას შეუძლია. შესასვლელისა და გამოსასვლელის ცალკე record-ები ხელს უშლის ვინმეს, რომ ისეთი ველი შემოაპაროს, როგორიცაა `IsAdmin`.

## სხვა სერვერებისთვის მიმართვა {#client}

`HttpClient` მოთხოვნებს თავად აგზავნის. `GetFromJsonAsync` JSON-ს პირდაპირ ტიპში კითხულობს:

```csharp
class WeatherClient(HttpClient http)
{
    public async Task<Weather?> GetAsync(string city, CancellationToken token) =>
        await http.GetFromJsonAsync<Weather>($"weather?city={Uri.EscapeDataString(city)}", token);
}
```

ყოველი მოთხოვნისთვის ახალი `HttpClient` არ შექმნა. დაარეგისტრირე `builder.Services.AddHttpClient<WeatherClient>(...)`-ით და კავშირებზე .NET იზრუნებს.

:::note[თუ JavaScript იცი]
- თუ Express ან Hono იცი, `app.MapGet("/products/{id}", ...)` ნაცნობია: `app.get("/products/:id", ...)`. ოღონდ `req`-ისა და `res`-ის ნაცვლად მზა, ტიპიზებულ მნიშვნელობებს იღებ.
- `builder.Services.AddValidation()` Zod-ის საქმეს იბარებს.
- `await http.GetFromJsonAsync<T>(url)` შეესაბამება `fetch(url)`-სა და `response.json()`-ს ერთად. `fetch`-ისგან განსხვავებით, 404-სა და 500-ზე გამონაკლისს იწვევს.
:::

## რეალურ პროგრამაში {#uses}

ასე შეიძლება endpoint-ის ლოგიკისა და წესების სერვისში შენახვა და სერვერის გარეშე ტესტირება:

```csharp title="service.cs" runnable
var service = new BookingService(seats: 2);

Console.WriteLine(service.Book(new NewBooking("Nino")).Status); // 201
Console.WriteLine(service.Book(new NewBooking("")).Status); // 400
Console.WriteLine(service.Book(new NewBooking("Nino")).Status); // 409
Console.WriteLine(service.Book(new NewBooking("Ana")).Status); // 201
Console.WriteLine(service.Book(new NewBooking("Luka")).Body); // sold out

record NewBooking(string Name);

record Booking(int Id, string Name);

record Answer(int Status, object? Body = null);

class BookingService(int seats)
{
    private readonly List<Booking> _bookings = [];

    public Answer Book(NewBooking request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return new Answer(400, "name is required");
        }
        if (_bookings.Any(b => b.Name == request.Name))
        {
            return new Answer(409, "already booked");
        }
        if (_bookings.Count == seats)
        {
            return new Answer(409, "sold out");
        }

        var booking = new Booking(_bookings.Count + 1, request.Name);
        _bookings.Add(booking);
        return new Answer(201, booking);
    }
}
```

409 ნიშნავს "კონფლიქტს": მოთხოვნა სწორია, მაგრამ მიმდინარე მდგომარეობას არ შეესაბამება. ნამდვილი მოთხოვნებით ტესტირებისთვის პაკეტი `Microsoft.AspNetCore.Mvc.Testing` მთელ აპლიკაციას მეხსიერებაში უშვებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[200 ყველაფერზე]
პასუხი სტატუსით 200 და ტექსტით "error" ყველა კლიენტს ატყუებს. გამოიყენე 400 არასწორი მონაცემებისთვის, 404 არარსებულისთვის და 409 კონფლიქტისთვის.
:::

:::mistake[მონაცემთა ბაზის ობიექტების გაგზავნა]
თუ მონაცემთა ბაზის კლასს აბრუნებ, ახალი სვეტები, მაგალითად პაროლის ჰეში, ავტომატურად პასუხში ხვდება. ცალკე record დააბრუნე.
:::

:::mistake[უფლების შემოწმების დავიწყება]
`GET /orders/7`-მა უნდა შეამოწმოს, ეკუთვნის თუ არა შეკვეთა იმას, ვინც ითხოვს. მარტო შესული მომხმარებელი საკმარისი არ არის, რადგან ნომრების გამოცნობა შეიძლება.
:::

:::mistake[ცვლილება GET-ით]
ბრაუზერები და საძიებო სისტემები `GET` მისამართებს წინასწარ და მრავალჯერ იძახებს. რაც რამეს ცვლის, მას `POST`, `PUT` ან `DELETE` სჭირდება.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-product-endpoints"}

::exercise{slug="cs-predict-statuses"}

::exercise{slug="cs-fix-order-access"}

::exercise{slug="cs-choose-status"}

::exercise{slug="cs-mini-router"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
