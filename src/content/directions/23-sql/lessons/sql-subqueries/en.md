---
title: Subqueries and WITH
summary: Some questions need an answer in between. You will put queries inside queries, check whether rows exist, and split long queries into named steps.
objectives:
  - Use the result of a query as a value, a list or a table
  - Check for existence with EXISTS and NOT EXISTS
  - Split queries into steps with WITH
  - Walk through trees with a recursive query
---

## Why queries in queries {#why}

"Which products cost more than the average?" Here you need the average first, and only then can you compare. You could send two queries and carry the number over by hand. It is better to put one inside the other. The database then sees the whole question and always calculates with current numbers.

:::beginner
A query in parentheses is a **subquery**. If it returns exactly one value, it can stand wherever a value can:

```sql title="scalar.sql" runnable
SELECT name, price
FROM products
WHERE price > (SELECT avg(price) FROM products)
ORDER BY price;
```

```text title="result"
name           | price
---------------+------
Honey          | 15.00
Filter Coffee  | 18.50
Decaf Coffee   | 19.90
Espresso Beans | 24.00
(4 rows)
```

If it returns a column with several rows, use it with `IN`, like a list:

```sql title="in-list.sql" runnable
SELECT name
FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE status = 'shipped');
```

```text title="result"
name
-----------------
Luka Kapanadze
Mariam Gelashvili
(2 rows)
```

Tip: write and run the inner query first. When it is right, build the outer one around it.
:::

:::deep

## Subqueries that look outwards {#correlated}

A subquery may use columns of the outer query. In theory, it is then executed once for each row. This is called a **correlated** subquery:

```sql runnable
SELECT p.name, p.price
FROM products AS p
WHERE p.price = (
  SELECT max(other.price)
  FROM products AS other
  WHERE other.category_id = p.category_id
);
```

```text title="result"
name           | price
---------------+------
Mountain Tea   |  9.80
Espresso Beans | 24.00
Honey          | 15.00
(3 rows)
```

"The dearest product in **its** category." The postcard is missing: its category is `NULL`, and a comparison with `NULL` is never true.

## Does WITH make a query slower? {#cte-performance}

If a named step is used only once, PostgreSQL puts it into the main query and optimises everything together. If it is used several times, it is calculated once and remembered. With `MATERIALIZED` and `NOT MATERIALIZED`, you can decide this yourself. For readability, `WITH` therefore costs nothing.

## Trees with a recursive query {#recursive}

Tamar is the manager of Irakli, and he is the manager of Levan. How many levels there are, nobody knows in advance, so a fixed number of joins does not help. `WITH RECURSIVE` begins with some rows and repeats a step until nothing new comes:

```sql title="recursive.sql" runnable
WITH RECURSIVE team AS (
  SELECT id, name, 1 AS level
  FROM employees
  WHERE manager_id IS NULL

  UNION ALL

  SELECT e.id, e.name, team.level + 1
  FROM employees AS e
  JOIN team ON e.manager_id = team.id
)
SELECT level, name
FROM team
ORDER BY level, name;
```

```text title="result"
level | name
------+-------
    1 | Tamar
    2 | Irakli
    2 | Keti
    3 | Levan
    3 | Salome
    3 | Zura
(6 rows)
```

The first part finds the director. The second part finds everybody whose manager was found in the round before. Folders, comments with replies and categories with subcategories work in the same way.
:::

## Does it exist? {#exists}

`EXISTS` is true as soon as the subquery finds at least one row. It is the natural way to ask "has at least one":

```sql title="exists.sql" runnable
SELECT c.name
FROM customers AS c
WHERE EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.customer_id = c.id AND o.status = 'delivered'
)
ORDER BY c.name;
```

```text title="result"
name
-----------------
Ana Lomidze
Giorgi Maisuradze
Luka Kapanadze
Nino Beridze
(4 rows)
```

Nino has three delivered orders but appears only once. With a join, she would appear three times. What stands in the inner `SELECT` does not matter, so people often write `1`.

`NOT EXISTS` asks for the opposite. Unlike `NOT IN`, it has no trouble with `NULL`:

```sql title="not-exists.sql" runnable
SELECT e.name
FROM employees AS e
WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.employee_id = e.id)
ORDER BY e.name;
```

```text title="result"
name
------
Irakli
Keti
Tamar
Zura
(4 rows)
```

With `e.id NOT IN (SELECT employee_id FROM orders)`, the result would be empty, because `employee_id` is `NULL` for online orders.

## Steps with a name {#with}

`WITH` gives a query a name, and the main query uses it like a table. Such a step is called a **CTE** (common table expression). It is read from top to bottom, like a recipe:

```sql title="with.sql" runnable
WITH order_totals AS (
  SELECT order_id, sum(quantity * price) AS total
  FROM order_items
  GROUP BY order_id
)
SELECT o.id, o.status, t.total
FROM orders AS o
JOIN order_totals AS t ON t.order_id = o.id
WHERE t.total > (SELECT avg(total) FROM order_totals)
ORDER BY t.total DESC;
```

```text title="result"
id | status    | total
---+-----------+------
 6 | delivered | 44.00
 5 | delivered | 36.00
 1 | delivered | 33.00
 3 | delivered | 32.00
 8 | shipped   | 30.00
(5 rows)
```

`order_totals` is used twice here. Several steps are separated by commas, and every one may use the ones before it.

:::note[Coming from JavaScript]
- A CTE is like a `const` for an intermediate result. It exists only within this one query.
- `EXISTS` corresponds to `some`, and `NOT EXISTS` to `!list.some(...)`.
- `IN (SELECT ...)` corresponds to `set.has(id)`.
:::

## In a real program {#uses}

"The average order value per city" needs two steps: first the value of each order, then the average. An average directly over `order_items` would be the average of **items**:

```sql title="city-average.sql" runnable
WITH order_totals AS (
  SELECT o.id, o.customer_id, sum(i.quantity * i.price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.id
  WHERE o.status <> 'cancelled'
  GROUP BY o.id
)
SELECT
  coalesce(c.city, 'unknown') AS city,
  count(*) AS orders,
  round(avg(t.total), 2) AS average
FROM order_totals AS t
JOIN customers AS c ON c.id = t.customer_id
GROUP BY c.city
ORDER BY average DESC;
```

```text title="result"
city    | orders | average
--------+--------+--------
Kutaisi |      1 |   44.00
Tbilisi |      5 |   29.40
Batumi  |      2 |   24.95
unknown |      1 |    7.00
(4 rows)
```

## Common mistakes {#mistakes}

:::mistake[More than one row as a value]
`WHERE price = (SELECT price FROM products WHERE category_id = 1)` ends with `more than one row returned by a subquery used as an expression`. Use `IN`, or an aggregate function that returns exactly one value.
:::

:::mistake[NOT IN with missing values]
If the subquery returns a single `NULL`, `NOT IN` finds nothing at all, and without an error message. Make a habit of writing `NOT EXISTS`.
:::

:::mistake[A recursion without an end]
If a row points to itself in a circle, `UNION ALL` never stops. `UNION` instead of `UNION ALL` removes rows that are already known and thus ends the circle, as long as no counter such as `level` makes every row different.
:::

## Practice {#practice}

::exercise{slug="sql-above-average"}

::exercise{slug="sql-fill-exists"}

::exercise{slug="sql-fix-not-in"}

::exercise{slug="sql-best-customers"}

::exercise{slug="sql-whole-team"}

## Check your knowledge {#check}

::knowledge-check
