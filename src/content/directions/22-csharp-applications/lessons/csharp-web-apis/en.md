---
title: Web APIs with ASP.NET Core
summary: Make your program reachable over the network. You will define endpoints, read values from the address and the body, answer with the right status codes, and check everything that comes from outside.
objectives:
  - Create endpoints with minimal APIs
  - Read route values, query values and JSON
  - Answer with suitable status codes
  - Validate input and test an API
---

## Why a web API {#why}

An app on the phone, a web page and the till in the shop all need the same products and orders. None of them should access the database directly. Instead, they ask a **web API**: a program that waits for requests, checks them and answers in JSON. **ASP.NET Core** is the framework for this in .NET.

:::beginner
A request consists of a **method** and a **path**, for example `GET /products/7`. The answer contains a **status code** and usually JSON.

This is a complete server:

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/", () => "Hello!");
app.MapGet("/products/{id}", (int id) => new Product(id, "tea", 3.50m));

app.Run();

record Product(int Id, string Name, decimal Price);
```

You create and start it like this:

```bash
dotnet new web -n Shop
cd Shop
dotnet run
```

- `MapGet` says: if a `GET` request for this path arrives, call this function.
- `{id}` is a placeholder. Its value ends up in the parameter `id`, already converted to `int`.
- The returned object is turned into JSON automatically.

So an endpoint is an ordinary function. You can try it out without a server:

```csharp title="handler.cs" runnable
using System.Text.Json;

Func<int, Product> getProduct = id => new Product(id, "tea", 3.50m);

string json = JsonSerializer.Serialize(getProduct(7), JsonSerializerOptions.Web);
Console.WriteLine(json); // {"id":7,"name":"tea","price":3.50}

record Product(int Id, string Name, decimal Price);
```

In the runnable examples of this lesson, the functions are called directly in this way.
:::

:::deep

## Middleware {#middleware}

Each request passes through a chain of functions before it reaches the endpoint: logging, handling of exceptions, sign-in. Each link can do something before and after, or answer itself and end the chain:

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

In ASP.NET Core, the same thing is written with `app.Use(async (context, next) => { ... await next(context); ... })`. The order in which you register is the order in which the request passes through.

## Uniform errors {#problem-details}

There is a standard for error messages called **Problem Details**. If all endpoints use it, clients can handle errors in one place:

```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();

return TypedResults.Problem("The warehouse is not answering", statusCode: 503);
```

Never send the text of an exception to the outside. It can reveal paths, SQL or names of servers. Write it to the log instead.

## Groups and files {#groups}

With fifty endpoints, one file becomes confusing. `MapGroup` gives several endpoints a common beginning, and an extension method moves them into a file of their own:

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

## The usual methods {#methods}

| Request                 | Meaning                    | Success                      |
| ----------------------- | -------------------------- | ---------------------------- |
| `GET /products`         | read all                   | 200 with a list              |
| `GET /products/7`       | read one                   | 200, or 404 if it is missing |
| `POST /products`        | create                     | 201 with the new address     |
| `PUT /products/7`       | replace                    | 200 or 204                   |
| `DELETE /products/7`    | delete                     | 204 without content          |

`TypedResults` creates the answers. If a method has several possible ones, `Results<...>` lists them, and the compiler checks that no other occurs:

```csharp
app.MapGet("/products/{id}", async Task<Results<Ok<Product>, NotFound>> (int id, ShopContext db) =>
    await db.Products.FindAsync(id) is { } product
        ? TypedResults.Ok(product)
        : TypedResults.NotFound());
```

The logic behind it can be reproduced with a small record:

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

## Where the parameters come from {#binding}

ASP.NET Core recognises the source of each parameter by its type and name:

```csharp
app.MapGet("/search", (string? text, int page = 1) => ...);

app.MapPost("/products", (NewProduct product, ProductService service) => ...);
```

- `text` and `page` do not appear in the path, so they come from the query: `/search?text=tea&page=2`. With `?` or a default value they are optional.
- `NewProduct` is a class, so it is read from the JSON in the body.
- `ProductService` is registered as a service, so it comes from the container.

If a value cannot be converted, such as `/products/abc` for an `int`, the framework answers with 400 or 404, and your function is not called at all.

## Never trust input {#validation}

Everything that comes from outside can be wrong, on purpose or by accident. Check it before you use it. Since version 10, attributes on the record are enough:

```csharp
using System.ComponentModel.DataAnnotations;

builder.Services.AddValidation();

record NewProduct(
    [Required, StringLength(50)] string Name,
    [Range(0.01, 10_000)] decimal Price);
```

If a rule is violated, the client receives a 400 with a list of the errors by field. You can also write such a check by hand:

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

`NewProduct` deliberately has no `Id`. Receive only what the client may determine, and send out only what it may see. A separate record for input and output prevents somebody from smuggling in a field such as `IsAdmin`.

## Asking other servers {#client}

`HttpClient` sends requests itself. `GetFromJsonAsync` reads the JSON directly into a type:

```csharp
class WeatherClient(HttpClient http)
{
    public async Task<Weather?> GetAsync(string city, CancellationToken token) =>
        await http.GetFromJsonAsync<Weather>($"weather?city={Uri.EscapeDataString(city)}", token);
}
```

Do not create a new `HttpClient` for each request. Register it with `builder.Services.AddHttpClient<WeatherClient>(...)`, and .NET takes care of the connections.

:::note[Coming from JavaScript]
- If you know Express or Hono, `app.MapGet("/products/{id}", ...)` looks familiar: `app.get("/products/:id", ...)`. But you receive finished, typed values rather than `req` and `res`.
- `builder.Services.AddValidation()` takes over the task of Zod.
- `await http.GetFromJsonAsync<T>(url)` corresponds to `fetch(url)` and `response.json()` together. In contrast to `fetch`, it raises an exception for 404 or 500.
:::

## In a real program {#uses}

This is how the logic of an endpoint and its rules can be kept in a service and tested without a server:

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

409 means "conflict": the request is correct, but does not fit the current state. For tests with real requests, the package `Microsoft.AspNetCore.Mvc.Testing` starts the whole application in memory.

## Common mistakes {#mistakes}

:::mistake[200 for everything]
An answer with status 200 and the text "error" deceives every client. Use 400 for invalid input, 404 for something missing, and 409 for a conflict.
:::

:::mistake[Sending out database objects]
If you return the class from the database, new columns such as the password hash automatically land in the answer. Return a record of its own.
:::

:::mistake[Forgetting permission]
`GET /orders/7` must check whether the order belongs to the person asking. Being signed in alone is not enough, since numbers can be guessed.
:::

:::mistake[Changing something with GET]
Browsers and search engines call `GET` addresses in advance and repeatedly. Whatever changes something needs `POST`, `PUT` or `DELETE`.
:::

## Practice {#practice}

::exercise{slug="cs-product-endpoints"}

::exercise{slug="cs-predict-statuses"}

::exercise{slug="cs-fix-order-access"}

::exercise{slug="cs-choose-status"}

::exercise{slug="cs-mini-router"}

## Check your knowledge {#check}

::knowledge-check
