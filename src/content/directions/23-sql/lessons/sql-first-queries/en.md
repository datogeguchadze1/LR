---
title: Your First Queries
summary: Ask a real database questions. You will choose columns, calculate new ones, sort the result and take only the first rows.
objectives:
  - Read columns of a table with SELECT and FROM
  - Calculate columns and give them names
  - Sort with ORDER BY and shorten with LIMIT
  - Find the different values of a column with DISTINCT
---

## Why SQL {#why}

Almost every website and app keeps its data in a database: users, orders, messages. **SQL** is the language in which you ask it questions. It is fifty years old, and there is hardly a job around software where it is not useful.

The special thing about it: you describe **what** you want, not **how** to get it. Loops and searching are the task of the database.

:::beginner
A database consists of **tables**. A table has columns with fixed names, and each row is one thing, for example one product. This query reads two columns:

```sql title="first.sql" runnable
SELECT name, price
FROM products;
```

```text title="result"
name           | price
---------------+------
Green Tea      |  8.50
Black Tea      |  6.00
Mountain Tea   |  9.80
Espresso Beans | 24.00
Filter Coffee  | 18.50
Decaf Coffee   | 19.90
Churchkhela    |  7.00
Honey          | 15.00
Dark Chocolate |  5.50
Postcard       |  1.50
(10 rows)
```

Read it like a sentence: "Select name and price from the products." The semicolon ends the query.

A star means all columns. That is handy for getting to know a table:

```sql runnable
SELECT * FROM categories;
```

```text title="result"
id | name
---+-------
 1 | Tea
 2 | Coffee
 3 | Sweets
 4 | Gifts
(4 rows)
```

Three rules are enough for the beginning:

- Upper and lower case do not matter for keywords: `select` works as well as `SELECT`. Many people write keywords in capitals so that they stand out.
- Line breaks and spaces do not matter either.
- Text after `--` is a comment.
:::

:::deep

## The order in which a query is processed {#logical-order}

You write `SELECT` first, but the database begins with `FROM`:

1. `FROM` chooses the table.
2. `SELECT` calculates the columns.
3. `DISTINCT` removes duplicate rows.
4. `ORDER BY` sorts.
5. `LIMIT` cuts off.

That is why `ORDER BY` may use a name that was created in `SELECT`, and why `LIMIT` always sees the sorted result.

This is the logical order. In reality, the database looks for the fastest way to the same result. With an index on the price, for example, it does not need to sort at all.

## A table has no order {#no-order}

A table is a **set** of rows, not a list. Without `ORDER BY`, the database may return the rows in any order, often in the one in which they are stored. After a change, this order can be a different one. If the order matters, write it down.

## What the star costs {#star}

`SELECT *` transfers every column, including long descriptions that nobody needs. And if somebody adds a column later, your program suddenly receives more than it expects. In programs, name the columns. For looking around, the star is fine.
:::

## The database of these lessons {#database}

All examples use a small shop. Every time you press "Run", you get a fresh copy, so you cannot break anything:

| Table | Columns |
| --- | --- |
| `categories` | `id`, `name` |
| `products` | `id`, `name`, `category_id`, `price`, `stock` |
| `customers` | `id`, `name`, `city`, `email`, `joined_on` |
| `employees` | `id`, `name`, `role`, `salary`, `manager_id` |
| `orders` | `id`, `customer_id`, `employee_id`, `ordered_on`, `status` |
| `order_items` | `order_id`, `product_id`, `quantity`, `price` |

A column such as `category_id` contains the number of a row in another table. Joins, a few lessons later, are about this.

## Calculating columns {#calculate}

Columns can be calculated. With `AS`, the result gets a name:

```sql title="calculate.sql" runnable
SELECT
  name,
  price * stock AS stock_value,
  round(price * 0.9, 2) AS sale_price
FROM products
LIMIT 4;
```

```text title="result"
name           | stock_value | sale_price
---------------+-------------+-----------
Green Tea      |      340.00 |       7.65
Black Tea      |      720.00 |       5.40
Mountain Tea   |        0.00 |       8.82
Espresso Beans |      840.00 |      21.60
(4 rows)
```

Text is joined with `||`, and there are many functions, such as `upper`, `length` and `round`:

```sql runnable
SELECT upper(name) || ' (' || role || ')' AS label
FROM employees
LIMIT 3;
```

```text title="result"
label
------------------------
TAMAR (Director)
IRAKLI (Sales Manager)
KETI (Warehouse Manager)
(3 rows)
```

The table itself stays unchanged. A query only reads.

## Sorting {#sorting}

`ORDER BY` sorts upwards. `DESC` turns the direction around:

```sql title="sorting.sql" runnable
SELECT name, price
FROM products
ORDER BY price DESC
LIMIT 3;
```

```text title="result"
name           | price
---------------+------
Espresso Beans | 24.00
Decaf Coffee   | 19.90
Filter Coffee  | 18.50
(3 rows)
```

With several columns, the next one decides if the first is equal. Here, the products are sorted by category, and within a category by price:

```sql runnable
SELECT category_id, name, price
FROM products
ORDER BY category_id, price DESC;
```

```text title="result"
category_id | name           | price
------------+----------------+------
          1 | Mountain Tea   |  9.80
          1 | Green Tea      |  8.50
          1 | Black Tea      |  6.00
          2 | Espresso Beans | 24.00
          2 | Decaf Coffee   | 19.90
          2 | Filter Coffee  | 18.50
          3 | Honey          | 15.00
          3 | Churchkhela    |  7.00
          3 | Dark Chocolate |  5.50
       NULL | Postcard       |  1.50
(10 rows)
```

The postcard has no category. `NULL` means "no value", and PostgreSQL puts it at the end when sorting upwards. With `NULLS FIRST` it comes first.

## Page by page {#pages}

`LIMIT 3 OFFSET 3` skips three rows and takes the next three. This is the second page of a list:

```sql runnable
SELECT id, name
FROM customers
ORDER BY id
LIMIT 3 OFFSET 3;
```

```text title="result"
id | name
---+------------------
 4 | Giorgi Maisuradze
 5 | Mariam Gelashvili
 6 | Sandro Tsiklauri
(3 rows)
```

## Every value only once {#distinct}

`DISTINCT` removes duplicate rows from the result:

```sql runnable
SELECT DISTINCT status
FROM orders
ORDER BY status;
```

```text title="result"
status
---------
cancelled
delivered
new
shipped
(4 rows)
```

With several columns, the whole combination counts, not the first column alone.

:::note[Coming from JavaScript]
- `SELECT name FROM products` corresponds to `products.map((p) => p.name)`.
- `ORDER BY price` corresponds to `toSorted((a, b) => a.price - b.price)`, and `LIMIT 3` to `slice(0, 3)`.
- Texts use single quotes only. Double quotes enclose **names** of columns and tables.
:::

## In a real program {#uses}

The list of a shop is one query: the columns that the page shows, a clear order and one page of rows. The `id` at the end makes the order unique. Without it, two products with the same price could swap places between page 1 and page 2:

```sql title="page.sql" runnable
SELECT id, name, price
FROM products
ORDER BY price, id
LIMIT 5 OFFSET 0;
```

```text title="result"
id | name           | price
---+----------------+------
10 | Postcard       |  1.50
 9 | Dark Chocolate |  5.50
 2 | Black Tea      |  6.00
 7 | Churchkhela    |  7.00
 1 | Green Tea      |  8.50
(5 rows)
```

## Common mistakes {#mistakes}

:::mistake[LIMIT without ORDER BY]
"The first three rows" have no meaning without an order. The query returns any three rows, and tomorrow perhaps others.
:::

:::mistake[A comma too many]
`SELECT name, price, FROM products` is a syntax error. After the last column, there is no comma.
:::

:::mistake[Double quotes for text]
`SELECT "Hello"` looks for a column with the name Hello. A text is written as `'Hello'`, and an apostrophe in it is doubled: `'It''s tea'`.
:::

## Practice {#practice}

::exercise{slug="sql-price-list"}

::exercise{slug="sql-fill-first-query"}

::exercise{slug="sql-fix-newest-customers"}

::exercise{slug="sql-all-cities"}

::exercise{slug="sql-stock-value"}

## Check your knowledge {#check}

::knowledge-check
