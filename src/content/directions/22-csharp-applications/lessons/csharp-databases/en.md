---
title: Databases with Entity Framework Core
summary: Query tables with the LINQ you already know. You will map classes to tables, load and change data, avoid slow and dangerous queries, and keep changes that belong together in one transaction.
objectives:
  - Describe tables with classes and a DbContext
  - Read data with LINQ and load only what is needed
  - Add, change and delete with SaveChanges
  - Avoid the N+1 problem and SQL injection
---

## Why a database {#why}

A JSON file is read and written as a whole. With a hundred thousand orders and twenty people writing at the same time, this no longer works. A **database** finds single rows quickly, lets many write at once, and does not lose anything in a crash. **Entity Framework Core** (EF Core) connects it with C#: a table becomes a class, a row an object, and LINQ becomes SQL.

:::beginner
In a relational database, data is stored in **tables** with rows and columns. A class describes such a table, and each property is a column:

```csharp
public class Product
{
    public int Id { get; set; }
    public required string Name { get; set; }
    public decimal Price { get; set; }
    public int Stock { get; set; }
}
```

The `DbContext` represents the database. Each `DbSet` is a table:

```csharp
public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
}
```

A query looks like the LINQ you know. Only `ToListAsync` at the end sends it off:

```csharp
List<Product> cheap = await db.Products
    .Where(p => p.Price < 5)
    .OrderBy(p => p.Name)
    .ToListAsync();
```

EF Core makes this SQL out of it:

```sql
SELECT Id, Name, Price, Stock FROM Products WHERE Price < 5 ORDER BY Name
```

In the browser there is no database, so here a list takes its place. The query is the same:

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

## How LINQ becomes SQL {#expression-trees}

`Where` on a list receives a function. `Where` on a `DbSet` receives an **expression tree**: a description of the function as data, which EF Core can read and translate:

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

That is why not every method can be used in a query. EF Core does not know what your own method `IsPopular(p)` does, and raises an exception instead of secretly loading the whole table.

## Changing the structure: migrations {#migrations}

If a class gets a new property, the table needs a new column. A **migration** describes this step as code, which is saved in Git and executed in the same order on every computer:

```bash
dotnet ef migrations add AddStock
dotnet ef database update
```

Read the generated file before you execute it. Renaming a property can turn into "delete column, create column", and then the data is gone.

## Many rows at once {#bulk}

To raise ten thousand prices, you do not have to load ten thousand objects. `ExecuteUpdateAsync` sends a single statement:

```csharp
await db.Products
    .Where(p => p.Category == "tea")
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, p => p.Price * 1.1m));
```

## Two people, one row {#concurrency}

If two people edit the same product, the second one overwrites the changes of the first without noticing. With a **concurrency token**, a version number in the row, EF Core notices this and raises a `DbUpdateConcurrencyException`. Then you can load the row again and ask the person.
:::

## Load only what you need {#projection}

If you need only two columns, choose them with `Select`. EF Core then requests only those from the database:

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

The position of `ToListAsync` matters a great deal. Everything **before** it is done by the database, and everything **after** it by your program:

```csharp
// Good: the database filters and sends 10 rows
await db.Orders.Where(o => o.Total > 100).Take(10).ToListAsync();

// Bad: all rows are transferred, and only then filtered
(await db.Orders.ToListAsync()).Where(o => o.Total > 100).Take(10);
```

If you only want to read, append `AsNoTracking()`. EF Core then does not keep a copy of each object for changes.

## Adding, changing, deleting {#changes}

The context remembers which objects you have loaded and what has changed about them. Only `SaveChangesAsync` writes everything to the database:

```csharp
db.Products.Add(new Product { Name = "tea", Price = 3.50m });

Product cake = await db.Products.SingleAsync(p => p.Name == "cake");
cake.Price = 8m;

db.Products.Remove(oldProduct);

await db.SaveChangesAsync();
```

For the changed price, you do not have to call anything special. This is called **change tracking**. It can be imitated in a few lines:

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

## Relationships and N+1 {#relations}

An order belongs to a customer. In the class, there is the number and a reference to the object:

```csharp
public class Order
{
    public int Id { get; set; }
    public decimal Total { get; set; }
    public int CustomerId { get; set; }
    public Customer Customer { get; set; } = null!;
}
```

Whoever loads the orders first and then the customer of each one in a loop sends a separate query for every order. With 100 orders, that makes 101 queries. This is the **N+1 problem**, the most common reason for slow pages:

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

In EF Core, there are two ways to load everything together:

```csharp
await db.Orders.Include(o => o.Customer).ToListAsync();

await db.Orders.Select(o => new { o.Id, o.Total, Customer = o.Customer.Name }).ToListAsync();
```

`Include` loads whole objects, for example to change them. For display, the projection is better.

## Never put SQL together from text {#injection}

Sometimes you write SQL yourself. If you insert input from users into the text, they can change the statement:

```csharp title="injection.cs" runnable
string input = "x'; DELETE FROM Products; --";

string dangerous = "SELECT * FROM Products WHERE Name = '" + input + "'";
Console.WriteLine(dangerous); // SELECT * FROM Products WHERE Name = 'x'; DELETE FROM Products; --'
```

This attack is called **SQL injection**. The remedy is parameters: the statement and the values are sent separately. LINQ always does this. `FromSql` does it too, although it looks like an ordinary `$` string:

```csharp
var found = await db.Products
    .FromSql($"SELECT * FROM Products WHERE Name = {input}")
    .ToListAsync();
```

`FromSqlRaw` with a text you have put together yourself, on the other hand, is dangerous.

:::note[Coming from JavaScript]
- EF Core corresponds to Prisma or Drizzle. `db.Products.Where(...)` is a query, not an array method, even if it looks like one.
- `findMany({ include: { customer: true } })` in Prisma is `Include(o => o.Customer)`.
- There is no `update` call: you change the object, and `SaveChangesAsync` finds out what is new.
:::

## In a real program {#uses}

Changes that belong together must either all happen or none at all. Everything in **one** `SaveChangesAsync` is automatically such a **transaction**:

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

If the program crashes in the middle, there is neither an order without goods nor missing goods without an order. For several `SaveChangesAsync`, begin the transaction yourself with `db.Database.BeginTransactionAsync()`.

## Common mistakes {#mistakes}

:::mistake[ToList too early]
`db.Orders.ToList().Where(...)` loads the whole table. With 50 test rows, nobody notices, but with a million the server stands still.
:::

:::mistake[Forgetting SaveChanges]
`Add` and changed properties exist only in memory at first. Without `SaveChangesAsync`, nothing reaches the database, and there is no error message.
:::

:::mistake[One context for everything]
A `DbContext` is intended for one request or one task. It is not safe for several threads and becomes slower with each loaded object. Register it as scoped.
:::

:::mistake[Missing index]
If you often search by a column, such as the e-mail address, it needs an **index**: `entity.HasIndex(u => u.Email).IsUnique()`. Otherwise, the database reads every row.
:::

## Practice {#practice}

::exercise{slug="cs-top-customers"}

::exercise{slug="cs-predict-tracking"}

::exercise{slug="cs-fix-n-plus-one"}

::exercise{slug="cs-choose-safe-query"}

::exercise{slug="cs-bank-transaction"}

## Check your knowledge {#check}

::knowledge-check
