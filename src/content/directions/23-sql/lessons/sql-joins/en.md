---
title: Connecting Tables with Joins
summary: Data is spread over several tables, and a join brings it back together. You will connect tables through their keys, keep rows without a partner and avoid counting twice.
objectives:
  - Connect tables with JOIN and ON
  - Keep rows without a partner with LEFT JOIN
  - Join more than two tables and a table with itself
  - Group joined tables without counting twice
---

## Why several tables {#why}

An order could contain the name and the city of the customer directly. But if Nino moves, all of her orders would have to be changed, and one forgotten row makes the data contradict itself. That is why every fact is stored **once**: the city with the customer, and in the order only the number of the customer. A **join** puts both together again when you ask.

:::beginner
In `orders`, the column `customer_id` contains the `id` of a customer. `JOIN` connects both tables, and `ON` says which rows belong together:

```sql title="join.sql" runnable
SELECT orders.id, orders.ordered_on, customers.name
FROM orders
JOIN customers ON customers.id = orders.customer_id
WHERE orders.status = 'shipped';
```

```text title="result"
id | ordered_on | name
---+------------+------------------
 9 | 2026-03-21 | Luka Kapanadze
 8 | 2026-03-15 | Mariam Gelashvili
(2 rows)
```

Both tables have a column `id`. So write the name of the table in front of it. Short names, so-called **aliases**, save typing:

```sql title="aliases.sql" runnable
SELECT p.name AS product, c.name AS category
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE p.price > 15;
```

```text title="result"
product        | category
---------------+---------
Espresso Beans | Coffee
Filter Coffee  | Coffee
Decaf Coffee   | Coffee
(3 rows)
```
:::

:::deep

## What a join really is {#cross-join}

In theory, a join first forms **all** pairs of rows from both tables. Then only the pairs for which the condition after `ON` is true remain. Without a condition, all of them remain. This is what `CROSS JOIN` does:

```sql runnable
SELECT count(*) AS pairs
FROM orders CROSS JOIN customers;
```

```text title="result"
pairs
-----
   70
(1 row)
```

10 orders times 7 customers are 70 pairs. Here you can see what happens if you forget the condition: with a hundred thousand orders and ten thousand customers, it would be a billion.

In reality, no database forms all pairs. For large tables, it builds a hash table, like a `Map` in JavaScript, or uses an index.

## ON or WHERE? {#on-or-where}

For an inner join, it makes no difference where a condition stands. For a `LEFT JOIN`, it does. `ON` decides who is a partner. `WHERE` filters the finished result and also removes the rows without a partner:

```sql runnable
SELECT c.name, o.id AS order_id
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id AND o.status = 'shipped'
WHERE c.city = 'Batumi';
```

```text title="result"
name              | order_id
------------------+---------
Luka Kapanadze    |        9
Eka Kvaratskhelia |     NULL
(2 rows)
```

If `o.status = 'shipped'` stood in `WHERE`, Eka would be missing, because her `status` is `NULL`.

## Rows without a partner {#anti-join}

"Which customers have never ordered?" A `LEFT JOIN` with `IS NULL` finds exactly the rows that found no partner. This is called an **anti join**:

```sql runnable
SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

```text title="result"
name
-----------------
Eka Kvaratskhelia
(1 row)
```
:::

## Keeping rows without a partner {#left-join}

A normal join (`INNER JOIN`) shows only rows that have a partner. The postcard has no category, so it would disappear. `LEFT JOIN` keeps all rows of the left table and fills the rest with `NULL`:

```sql title="left-join.sql" runnable
SELECT p.name AS product, c.name AS category
FROM products AS p
LEFT JOIN categories AS c ON c.id = p.category_id
WHERE p.stock >= 60
ORDER BY p.id;
```

```text title="result"
product     | category
------------+---------
Black Tea   | Tea
Churchkhela | Sweets
Postcard    | NULL
(3 rows)
```

| Join | Rows in the result |
| --- | --- |
| `JOIN` | only pairs |
| `LEFT JOIN` | all rows on the left, with a partner or `NULL` |
| `RIGHT JOIN` | the same for the table on the right |
| `FULL JOIN` | all rows of both tables |

In practice, `JOIN` and `LEFT JOIN` are almost always enough.

## Several tables {#several}

A product can be in many orders, and an order can contain many products. Such a **many-to-many** relationship needs a table in between, here `order_items`. Joins are written one after the other:

```sql title="three-tables.sql" runnable
SELECT o.id, c.name AS customer, p.name AS product, i.quantity
FROM orders AS o
JOIN customers AS c ON c.id = o.customer_id
JOIN order_items AS i ON i.order_id = o.id
JOIN products AS p ON p.id = i.product_id
WHERE o.ordered_on < '2026-02-01'
ORDER BY o.id, p.name;
```

```text title="result"
id | customer       | product        | quantity
---+----------------+----------------+---------
 1 | Nino Beridze   | Black Tea      |        2
 1 | Nino Beridze   | Churchkhela    |        3
 2 | Luka Kapanadze | Espresso Beans |        1
(3 rows)
```

## A table with itself {#self-join}

In `employees`, `manager_id` points to another row of the same table. With two aliases, one table plays two roles:

```sql title="self-join.sql" runnable
SELECT e.name AS employee, m.name AS manager
FROM employees AS e
LEFT JOIN employees AS m ON m.id = e.manager_id
ORDER BY e.id;
```

```text title="result"
employee | manager
---------+--------
Tamar    | NULL
Irakli   | Tamar
Keti     | Tamar
Levan    | Irakli
Salome   | Irakli
Zura     | Keti
(6 rows)
```

## Join and group {#join-and-group}

After a join, you can group as usual. For "all customers with the number of their orders", you need a `LEFT JOIN` and `count(o.id)`:

```sql title="orders-per-customer.sql" runnable
SELECT c.name, count(o.id) AS orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY orders DESC, c.name;
```

```text title="result"
name              | orders
------------------+-------
Nino Beridze      |      3
Ana Lomidze       |      2
Luka Kapanadze    |      2
Giorgi Maisuradze |      1
Mariam Gelashvili |      1
Sandro Tsiklauri  |      1
Eka Kvaratskhelia |      0
(7 rows)
```

`count(*)` would show 1 for Eka: she has one row in the result, only without an order. `count(o.id)` does not count `NULL`. Grouping by `c.id` rather than by the name keeps two people with the same name apart.

:::note[Coming from JavaScript]
- A join replaces the pattern `const byId = new Map(customers.map((c) => [c.id, c]))` followed by `orders.map(...)`.
- If you load the customer for every order in a loop, you send a hundred queries instead of one. This is the **N+1 problem**, and a join solves it.
:::

## In a real program {#uses}

The page of an order needs the customer, the employee and the total. The employee may be missing, because orders on the website have none:

```sql title="order-page.sql" runnable
SELECT
  o.id,
  c.name AS customer,
  coalesce(e.name, 'online') AS sold_by,
  sum(i.quantity * i.price) AS total
FROM orders AS o
JOIN customers AS c ON c.id = o.customer_id
LEFT JOIN employees AS e ON e.id = o.employee_id
JOIN order_items AS i ON i.order_id = o.id
WHERE o.status = 'delivered'
GROUP BY o.id, c.name, e.name
ORDER BY o.id;
```

```text title="result"
id | customer          | sold_by | total
---+-------------------+---------+------
 1 | Nino Beridze      | Levan   | 33.00
 2 | Luka Kapanadze    | Salome  | 24.00
 3 | Nino Beridze      | online  | 32.00
 5 | Ana Lomidze       | online  | 36.00
 6 | Giorgi Maisuradze | Salome  | 44.00
 7 | Nino Beridze      | Levan   | 16.00
(6 rows)
```

## Common mistakes {#mistakes}

:::mistake[Counting twice]
After a join with `order_items`, every order appears once for each of its products. `count(o.id)` then counts items, not orders. Use `count(DISTINCT o.id)`.
:::

:::mistake[WHERE turns LEFT JOIN into JOIN]
A condition on the right table in `WHERE` removes all rows without a partner. If they are to stay, the condition belongs in `ON`.
:::

:::mistake[Ambiguous columns]
`SELECT id FROM orders JOIN customers ...` ends with `column reference "id" is ambiguous`. As soon as two tables are involved, write the alias in front of every column.
:::

## Practice {#practice}

::exercise{slug="sql-products-with-category"}

::exercise{slug="sql-choose-join"}

::exercise{slug="sql-fix-missing-customers"}

::exercise{slug="sql-never-ordered"}

::exercise{slug="sql-category-revenue"}

## Check your knowledge {#check}

::knowledge-check
