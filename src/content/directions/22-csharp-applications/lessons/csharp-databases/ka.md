---
title: მონაცემთა ბაზები Entity Framework Core-ით
summary: ცხრილებს მოთხოვნები იმ LINQ-ით გაუგზავნე, რომელიც უკვე იცი. კლასებს ცხრილებს მიუსადაგებ, მონაცემებს ჩატვირთავ და შეცვლი, ნელ და საშიშ მოთხოვნებს აირიდებ და დაკავშირებულ ცვლილებებს ერთ ტრანზაქციაში შეინახავ.
objectives:
  - ცხრილების აღწერა კლასებითა და DbContext-ით
  - მონაცემების წაკითხვა LINQ-ით და მხოლოდ საჭიროს ჩატვირთვა
  - დამატება, შეცვლა და წაშლა SaveChanges-ით
  - N+1 პრობლემისა და SQL injection-ის თავიდან აცილება
---

## რატომ მონაცემთა ბაზა {#why}

JSON ფაილი მთლიანად იკითხება და იწერება. ასი ათასი შეკვეთითა და ოცი ადამიანით, რომლებიც ერთდროულად წერენ, ეს აღარ მუშაობს. **მონაცემთა ბაზა** ცალკეულ სტრიქონებს სწრაფად პოულობს, ბევრს აძლევს ერთდროულად წერის საშუალებას და ავარიისას არაფერს კარგავს. **Entity Framework Core** (EF Core) მას C#-თან აკავშირებს: ცხრილი კლასი ხდება, სტრიქონი ობიექტი, LINQ კი SQL.

:::beginner
რელაციურ ბაზაში მონაცემები **ცხრილებში** ინახება, სტრიქონებითა და სვეტებით. ასეთ ცხრილს კლასი აღწერს, ყოველი თვისება კი სვეტია:

```csharp
public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
}
```

`DbContext` მონაცემთა ბაზას წარმოადგენს. ყოველი `DbSet` ცხრილია:

```csharp
public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
```

მოთხოვნა შენთვის ნაცნობ LINQ-ს ჰგავს. მას მხოლოდ ბოლოში მდგომი `ToListAsync` აგზავნის:

```csharp
List<Product> cheap = await db.Products
    .Where(p => p.Price < 5)
    .OrderBy(p => p.Name)
    .ToListAsync();
```

EF Core აქედან ამ SQL-ს ქმნის:

```sql
SELECT Id, Name, Price, Stock FROM Products WHERE Price < 5 ORDER BY Name
```

ბრაუზერში მონაცემთა ბაზა არ არის, ამიტომ აქ მის ადგილს სია იკავებს. მოთხოვნა იგივეა:

```csharp title="same-query.cs" runnable
List<Product> products = [new(1, "tea", 3.50m), new(2, "coffee", 12m), new(3, "bread", 1.50m)];

var cheap = products
    .Where(p => p.Price < 5)
    .OrderBy(p => p.Name)
    .Select(p => p.Name);

Console.WriteLine(string.Join(", ", cheap)); // bread, tea

record Product(int Id, string Name, decimal Price);
```
:::

:::deep

## როგორ იქცევა LINQ SQL-ად {#expression-trees}

სიაზე `Where` ფუნქციას იღებს. `DbSet`-ზე `Where` **გამოსახულებების ხეს** იღებს: ფუნქციის აღწერას მონაცემების სახით, რომლის წაკითხვა და თარგმნა EF Core-ს შეუძლია:

```csharp runnable
using System.Linq.Expressions;

Expression<Func<Product, bool>> filter = p => p.Stock > 5;
Console.WriteLine(filter.Body); // (p.Stock > 5)

if (filter.Body is BinaryExpression { Left: MemberExpression left, Right: ConstantExpression right })
{
    Console.WriteLine($"WHERE {left.Member.Name} > {right.Value}"); // WHERE Stock > 5
}

record Product(string Name, int Stock);
```

ამიტომ მოთხოვნაში ყველა მეთოდს ვერ გამოიყენებ. EF Core-მა არ იცის, რას აკეთებს შენი მეთოდი `IsPopular(p)`, და გამონაკლისს იწვევს იმის ნაცვლად, რომ მთელი ცხრილი ჩუმად ჩატვირთოს.

## სტრუქტურის შეცვლა: მიგრაციები {#migrations}

თუ კლასი ახალ თვისებას იღებს, ცხრილს ახალი სვეტი სჭირდება. **მიგრაცია** ამ ნაბიჯს კოდად აღწერს, რომელიც Git-ში ინახება და ყველა კომპიუტერზე ერთი და იმავე თანმიმდევრობით სრულდება:

```bash
dotnet ef migrations add AddStock
dotnet ef database update
```

შესრულებამდე შექმნილი ფაილი წაიკითხე. თვისების გადარქმევა შეიძლება "სვეტის წაშლად და სვეტის შექმნად" იქცეს, მაშინ კი მონაცემები დაიკარგება.

## ბევრი სტრიქონი ერთად {#bulk}

ათი ათასი ფასის გასაზრდელად ათი ათასი ობიექტის ჩატვირთვა არ არის საჭირო. `ExecuteUpdateAsync` ერთადერთ ბრძანებას აგზავნის:

```csharp
await db.Products
    .Where(p => p.Category == "tea")
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, p => p.Price * 1.1m));
```

## ორი ადამიანი, ერთი სტრიქონი {#concurrency}

თუ ორი ადამიანი ერთსა და იმავე პროდუქტს ცვლის, მეორე პირველის ცვლილებებს შეუმჩნევლად გადააწერს. **Concurrency token**-ით, ანუ სტრიქონში ჩაწერილი ვერსიის ნომრით, EF Core ამას ამჩნევს და `DbUpdateConcurrencyException`-ს იწვევს. მაშინ შეგიძლია სტრიქონი თავიდან ჩატვირთო და ადამიანს ჰკითხო.
:::

## ჩატვირთე მხოლოდ საჭირო {#projection}

თუ მხოლოდ ორი სვეტი გჭირდება, `Select`-ით აირჩიე. მაშინ EF Core მონაცემთა ბაზისგან მხოლოდ მათ ითხოვს:

```csharp title="projection.cs" runnable
List<Product> products =
[
    new(1, "tea", 3.50m, "A long description"),
    new(2, "cake", 7.25m, "An even longer description"),
    new(3, "juice", 2.80m, "Also long"),
];

var page = products
    .OrderBy(p => p.Name)
    .Skip(1)
    .Take(2)
    .Select(p => new ProductRow(p.Id, p.Name))
    .ToList();

Console.WriteLine(page[0]); // ProductRow { Id = 3, Name = juice }
Console.WriteLine(page.Count); // 2

record Product(int Id, string Name, decimal Price, string Description);

record ProductRow(int Id, string Name);
```

ძალიან მნიშვნელოვანია, სად დგას `ToListAsync`. ყველაფერს, რაც მის **წინ** არის, მონაცემთა ბაზა აკეთებს, ყველაფერს მის **შემდეგ** კი შენი პროგრამა:

```csharp
// Good: the database filters and sends 10 rows
await db.Orders.Where(o => o.Total > 100).Take(10).ToListAsync();

// Bad: all rows are transferred, and only then filtered
(await db.Orders.ToListAsync()).Where(o => o.Total > 100).Take(10);
```

თუ მხოლოდ წაკითხვა გინდა, მიაწერე `AsNoTracking()`. მაშინ EF Core ყოველი ობიექტის ასლს ცვლილებებისთვის აღარ ინახავს.

## დამატება, შეცვლა, წაშლა {#changes}

კონტექსტს ახსოვს, რომელი ობიექტები ჩატვირთე და რა შეიცვალა მათში. მონაცემთა ბაზაში ყველაფერს მხოლოდ `SaveChangesAsync` წერს:

```csharp
db.Products.Add(new Product { Name = "tea", Price = 3.50m });

Product cake = await db.Products.SingleAsync(p => p.Name == "cake");
cake.Price = 8m;

db.Products.Remove(oldProduct);

await db.SaveChangesAsync();
```

შეცვლილი ფასისთვის განსაკუთრებული არაფრის გამოძახება არ გჭირდება. ამას **change tracking** ჰქვია. მისი იმიტაცია რამდენიმე ხაზით შეიძლება:

```csharp title="tracking.cs" runnable
var db = new MiniContext();
db.Rows[1] = "cake: 7";

Product cake = db.Find(1);
cake.Text = "cake: 8";
Console.WriteLine(db.Rows[1]); // cake: 7

Console.WriteLine(db.SaveChanges()); // 1
Console.WriteLine(db.Rows[1]); // cake: 8
Console.WriteLine(db.SaveChanges()); // 0

class Product(int id, string text)
{
    public int Id { get; } = id;
    public string Text { get; set; } = text;
}

class MiniContext
{
    private readonly List<Product> _tracked = [];

    public Dictionary<int, string> Rows { get; } = [];

    public Product Find(int id)
    {
        var product = new Product(id, Rows[id]);
        _tracked.Add(product);
        return product;
    }

    public int SaveChanges()
    {
        var changed = _tracked.Where(p => Rows[p.Id] != p.Text).ToList();
        changed.ForEach(p => Rows[p.Id] = p.Text);
        return changed.Count;
    }
}
```

## კავშირები და N+1 {#relations}

შეკვეთა მომხმარებელს ეკუთვნის. კლასში წერია ნომერი და ობიექტზე მითითება:

```csharp
public class Order
{
    public int Id { get; set; }
    public decimal Total { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
}
```

ვინც ჯერ შეკვეთებს ტვირთავს, შემდეგ კი ციკლში თითოეულის მომხმარებელს, ყოველი შეკვეთისთვის ცალკე მოთხოვნას აგზავნის. 100 შეკვეთისთვის ეს 101 მოთხოვნაა. ეს არის **N+1 პრობლემა**, ნელი გვერდების ყველაზე ხშირი მიზეზი:

```csharp title="n-plus-one.cs" runnable
var db = new FakeDatabase();

foreach (var order in db.GetOrders())
{
    db.GetCustomer(order.CustomerId);
}
Console.WriteLine($"in the loop: {db.Queries} queries"); // in the loop: 4 queries

db.Queries = 0;
var rows = db.GetOrdersWithCustomers();
Console.WriteLine($"together: {db.Queries} query for {rows.Count} rows"); // together: 1 query for 3 rows

record Order(int Id, int CustomerId);

record Customer(int Id, string Name);

class FakeDatabase
{
    private readonly List<Order> _orders = [new(1, 1), new(2, 2), new(3, 1)];
    private readonly List<Customer> _customers = [new(1, "Nino"), new(2, "Luka")];

    public int Queries { get; set; }

    public List<Order> GetOrders()
    {
        Queries++;
        return _orders;
    }

    public Customer GetCustomer(int id)
    {
        Queries++;
        return _customers.Single(c => c.Id == id);
    }

    public List<(int OrderId, string Name)> GetOrdersWithCustomers()
    {
        Queries++;
        return [.. _orders.Join(_customers, o => o.CustomerId, c => c.Id, (o, c) => (o.Id, c.Name))];
    }
}
```

EF Core-ში ყველაფრის ერთად ჩასატვირთად ორი გზა არსებობს:

```csharp
await db.Orders.Include(o => o.Customer).ToListAsync();

await db.Orders.Select(o => new { o.Id, o.Total, Customer = o.Customer.Name }).ToListAsync();
```

`Include` მთლიან ობიექტებს ტვირთავს, მაგალითად მათ შესაცვლელად. ჩვენებისთვის პროექცია სჯობს.

## SQL არასდროს ააწყო ტექსტისგან {#injection}

ზოგჯერ SQL-ს თავად წერ. თუ მომხმარებლის შეყვანილს ტექსტში ჩასვამ, მას ბრძანების შეცვლა შეუძლია:

```csharp title="injection.cs" runnable
string input = "x'; DELETE FROM Products; --";

string dangerous = "SELECT * FROM Products WHERE Name = '" + input + "'";
Console.WriteLine(dangerous); // SELECT * FROM Products WHERE Name = 'x'; DELETE FROM Products; --'
```

ამ შეტევას **SQL injection** ჰქვია. წამალი პარამეტრებია: ბრძანება და მნიშვნელობები ცალ-ცალკე იგზავნება. LINQ ამას ყოველთვის აკეთებს. `FromSql`-იც ასე იქცევა, თუმცა ჩვეულებრივ `$` სტრიქონს ჰგავს:

```csharp
var found = await db.Products
    .FromSql($"SELECT * FROM Products WHERE Name = {input}")
    .ToListAsync();
```

`FromSqlRaw` შენ მიერ აწყობილი ტექსტით კი საშიშია.

:::note[თუ JavaScript იცი]
- EF Core შეესაბამება Prisma-ს ან Drizzle-ს. `db.Products.Where(...)` მოთხოვნაა და არა მასივის მეთოდი, თუმცა მას ჰგავს.
- Prisma-ს `findMany({ include: { customer: true } })` არის `Include(o => o.Customer)`.
- `update` გამოძახება არ არსებობს: ობიექტს ცვლი და `SaveChangesAsync` თავად არკვევს, რა არის ახალი.
:::

## რეალურ პროგრამაში {#uses}

დაკავშირებული ცვლილებები ან ყველა უნდა მოხდეს, ან არცერთი. ყველაფერი, რაც **ერთ** `SaveChangesAsync`-შია, ავტომატურად ასეთი **ტრანზაქციაა**:

```csharp
public class OrderService(ShopContext db)
{
    public async Task<bool> PlaceAsync(int productId, int count, CancellationToken token)
    {
        Product? product = await db.Products.FindAsync([productId], token);
        if (product is null || product.Stock < count)
        {
            return false;
        }

        product.Stock -= count;
        db.Orders.Add(new Order { ProductId = productId, Count = count });
        await db.SaveChangesAsync(token);
        return true;
    }
}
```

თუ პროგრამა შუაში გაითიშა, არც შეკვეთა იქნება საქონლის გარეშე და არც დაკლებული საქონელი შეკვეთის გარეშე. რამდენიმე `SaveChangesAsync`-ისთვის ტრანზაქცია თავად დაიწყე `db.Database.BeginTransactionAsync()`-ით.

## ხშირი შეცდომები {#mistakes}

:::mistake[ნაადრევი ToList]
`db.Orders.ToList().Where(...)` მთელ ცხრილს ტვირთავს. 50 სატესტო სტრიქონით ამას ვერავინ ამჩნევს, მილიონით კი სერვერი ჩერდება.
:::

:::mistake[SaveChanges-ის დავიწყება]
`Add` და შეცვლილი თვისებები თავიდან მხოლოდ მეხსიერებაში არსებობს. `SaveChangesAsync`-ის გარეშე მონაცემთა ბაზამდე არაფერი აღწევს და შეცდომის შეტყობინებაც არ ჩნდება.
:::

:::mistake[ერთი კონტექსტი ყველაფრისთვის]
`DbContext` ერთი მოთხოვნისთვის ან ერთი ამოცანისთვის არის განკუთვნილი. რამდენიმე ნაკადისთვის უსაფრთხო არ არის და ყოველ ჩატვირთულ ობიექტთან ერთად ნელდება. დაარეგისტრირე scoped-ად.
:::

:::mistake[ინდექსის არარსებობა]
თუ რომელიმე სვეტით, მაგალითად ელფოსტით, ხშირად ეძებ, მას **ინდექსი** სჭირდება: `entity.HasIndex(u => u.Email).IsUnique()`. წინააღმდეგ შემთხვევაში მონაცემთა ბაზა ყველა სტრიქონს კითხულობს.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-top-customers"}

::exercise{slug="cs-predict-tracking"}

::exercise{slug="cs-fix-n-plus-one"}

::exercise{slug="cs-choose-safe-query"}

::exercise{slug="cs-bank-transaction"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
