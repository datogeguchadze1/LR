---
title: Inserting, Updating and Deleting
summary: Change data without unpleasant surprises. You will add rows, change and delete exactly the right ones, and insert or update in a single step.
objectives:
  - Add rows with INSERT and get their numbers back
  - Change rows with UPDATE, also calculated from other tables
  - Delete rows with DELETE without hitting the wrong ones
  - Combine inserting and updating with ON CONFLICT
---

## Why care is needed {#why}

A query that is wrong shows a wrong result. A change that is wrong destroys data, and there is no "Undo" button. `UPDATE products SET price = 10` without `WHERE` gives **every** product the price 10, in milliseconds and without asking. In this lesson, you learn the three commands and the habits that protect you.

:::beginner
`INSERT` adds rows. Name the columns, then the values in the same order:

```sql title="insert.sql" runnable
INSERT INTO categories (name)
VALUES ('Honey products'), ('Cups');

SELECT * FROM categories ORDER BY id;
```

```text title="result"
INSERT 2
id | name
---+---------------
 1 | Tea
 2 | Coffee
 3 | Sweets
 4 | Gifts
 5 | Honey products
 6 | Cups
(6 rows)
```

`UPDATE` changes rows. `WHERE` decides which ones, and the old value may be used in the calculation:

```sql title="update.sql" runnable
UPDATE products
SET price = price + 1, stock = stock - 5
WHERE id = 1;

SELECT name, price, stock FROM products WHERE id = 1;
```

```text title="result"
UPDATE 1
name      | price | stock
----------+-------+------
Green Tea |  9.50 |    35
(1 row)
```

`DELETE` removes whole rows:

```sql title="delete.sql" runnable
DELETE FROM order_items
WHERE order_id = 1 AND product_id = 7;
```

```text title="result"
DELETE 1
```

The number after the command says how many rows were affected. Always look at it: if you expected 1 and see 120, something is wrong.
:::

:::deep

## Upsert: insert or update {#upsert}

"If the product exists, raise the stock, otherwise create it." With two commands, somebody could come in between. `ON CONFLICT` does it in one step. It needs a `UNIQUE` or a primary key to recognise the conflict:

```sql title="upsert.sql" runnable
INSERT INTO products (name, category_id, price, stock)
VALUES ('Green Tea', 1, 8.90, 10), ('White Tea', 1, 14.00, 5)
ON CONFLICT (name) DO UPDATE
SET stock = products.stock + EXCLUDED.stock,
    price = EXCLUDED.price
RETURNING id, name, price, stock;
```

```text title="result"
id | name      | price | stock
---+-----------+-------+------
 1 | Green Tea |  8.90 |    50
12 | White Tea | 14.00 |     5
(2 rows)
INSERT 2
```

`EXCLUDED` is the row that could not be inserted, and `products` is the existing one. `ON CONFLICT DO NOTHING` simply skips duplicates.

White Tea has got the number 12, not 11: the attempt with Green Tea used up a number. Gaps in `id` are normal and harmless.

## Soft deleting {#soft-delete}

Many programs do not really delete but set a column such as `deleted_at`. This way, data can be restored. The price: every query must think of `WHERE deleted_at IS NULL`. A view can take over this part:

```sql
CREATE VIEW active_products AS
SELECT * FROM products WHERE deleted_at IS NULL;
```

## Deleting everything {#truncate}

`TRUNCATE orders` empties a table much faster than `DELETE FROM orders`, because it does not touch single rows. `DROP TABLE` removes the table itself too. Both have no `WHERE`.
:::

## Getting changed rows back {#returning}

After inserting, a program usually needs the new number. `RETURNING` turns the change into a query as well:

```sql title="returning.sql" runnable
INSERT INTO customers (name, city)
VALUES ('Tea Lomidze', 'Gori')
RETURNING id, joined_on = current_date AS joined_today;
```

```text title="result"
id | joined_today
---+-------------
 8 | true
(1 row)
INSERT 1
```

It also works with `UPDATE` and `DELETE`. Since PostgreSQL 18, `old` and `new` show both states:

```sql title="old-new.sql" runnable
UPDATE products
SET price = round(price * 1.10, 2)
WHERE category_id = 1
RETURNING name, old.price AS before, new.price AS after;
```

```text title="result"
name         | before | after
-------------+--------+------
Green Tea    |   8.50 |  9.35
Black Tea    |   6.00 |  6.60
Mountain Tea |   9.80 | 10.78
(3 rows)
UPDATE 3
```

## Inserting the result of a query {#insert-select}

Instead of `VALUES`, a query can supply the rows. This is how you copy or archive data without loading it into your program:

```sql title="insert-select.sql" runnable
CREATE TABLE finished_orders (id int PRIMARY KEY, customer_id int, total numeric);

INSERT INTO finished_orders (id, customer_id, total)
SELECT o.id, o.customer_id, sum(i.quantity * i.price)
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.id
WHERE o.status = 'delivered'
GROUP BY o.id;
```

```text title="result"
CREATE TABLE
INSERT 6
```

## Changing with other tables {#update-from}

`UPDATE ... FROM` connects the table with another one. The condition of the join stands in `WHERE`:

```sql title="update-from.sql" runnable
UPDATE products AS p
SET price = round(p.price * 0.8, 2)
FROM categories AS c
WHERE c.id = p.category_id AND c.name = 'Coffee'
RETURNING p.name, p.price;
```

```text title="result"
name           | price
---------------+------
Espresso Beans | 19.20
Filter Coffee  | 14.80
Decaf Coffee   | 15.92
(3 rows)
UPDATE 3
```

For `DELETE`, the same thing is called `USING`. Often, a subquery with `IN` or `EXISTS` is easier to read.

:::note[Coming from JavaScript]
- `UPDATE` changes the data itself, like `Object.assign`, and not a copy as `map` does.
- All changes in one `UPDATE` see the **old** values: `SET a = b, b = a` swaps both columns.
- In programs, never put values into the text of the command. Use parameters: `INSERT INTO customers (name) VALUES ($1)`.
:::

## In a real program {#uses}

An order arrives. The stock must fall, but never below zero. The condition belongs in the `UPDATE` itself, not in a query before it. Otherwise, two orders could both see "1 left" and both take it:

```sql title="take-stock.sql" runnable
UPDATE products
SET stock = stock - 5
WHERE id = 6 AND stock >= 5
RETURNING name, stock;

UPDATE products
SET stock = stock - 5
WHERE id = 6 AND stock >= 5
RETURNING name, stock;
```

```text title="result"
name         | stock
-------------+------
Decaf Coffee |     3
(1 row)
UPDATE 1
name | stock
-----+------
(0 rows)
UPDATE 0
```

The second time, no row fits, and the program sees `UPDATE 0`: sold out.

## Common mistakes {#mistakes}

:::mistake[Forgetting WHERE]
Write a `SELECT` with the same `WHERE` first and look at the rows. Only then replace `SELECT ... FROM` with `UPDATE` or `DELETE FROM`.
:::

:::mistake[INSERT without column names]
`INSERT INTO products VALUES (11, 'Cup', ...)` depends on the order of the columns. After the next `ALTER TABLE`, it breaks, or worse: it puts values into the wrong column.
:::

:::mistake[A change for each row]
A loop with a thousand `INSERT` commands is slow, because every one travels over the network. One `INSERT` can contain many rows.
:::

## Practice {#practice}

::exercise{slug="sql-insert-products"}

::exercise{slug="sql-fill-returning"}

::exercise{slug="sql-fix-price-change"}

::exercise{slug="sql-clean-customers"}

::exercise{slug="sql-delivery-upsert"}

## Check your knowledge {#check}

::knowledge-check
