---
title: Counting and Grouping
summary: Turn many rows into a few numbers. You will count, add up and average, form groups with GROUP BY and filter whole groups with HAVING.
objectives:
  - Use count, sum, avg, min and max
  - Form groups with GROUP BY
  - Filter groups with HAVING
  - Know how missing values behave in summaries
---

## Why groups {#why}

"How many orders were there per month?" "Which category brings the most?" Nobody wants to see single rows as an answer. **Aggregate functions** make one number out of many rows, and `GROUP BY` does this for each group separately. Almost every report and every diagram is based on this.

:::beginner
Without groups, an aggregate function summarises the whole result in a single row:

```sql title="aggregate.sql" runnable
SELECT
  count(*) AS products,
  min(price) AS cheapest,
  max(price) AS dearest,
  sum(stock) AS pieces
FROM products;
```

```text title="result"
products | cheapest | dearest | pieces
---------+----------+---------+-------
      10 |     1.50 |   24.00 |    508
(1 row)
```

`GROUP BY` first sorts the rows into heaps. Then every heap gets its own row in the result:

```sql title="group-by.sql" runnable
SELECT status, count(*) AS orders
FROM orders
GROUP BY status
ORDER BY orders DESC, status;
```

```text title="result"
status    | orders
----------+-------
delivered |      6
shipped   |      2
cancelled |      1
new       |      1
(4 rows)
```

Read it like this: "For each status: the status and the number of orders."
:::

:::deep

## Which columns are allowed {#allowed-columns}

After `GROUP BY status`, there is one row for each status. For the column `id`, a group has many values, and SQL does not guess which one you mean:

```sql runnable
SELECT status, id, count(*)  -- error
FROM orders
GROUP BY status;
```

In `SELECT`, there may only be columns from `GROUP BY` and aggregate functions. There is one exception: if you group by the primary key of a table, all of its columns are allowed, because they are then unique.

## The order of processing {#order}

The complete order is: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. This explains a lot:

- `WHERE` cannot use `count(*)`: at this point, there are no groups yet.
- `HAVING` can, because it comes after grouping.
- `ORDER BY` knows the new names from `SELECT`, `WHERE` does not.

## Several summaries at once {#filter}

`FILTER` gives an aggregate function a condition of its own. This way, one query answers several questions:

```sql runnable
SELECT
  count(*) AS orders,
  count(*) FILTER (WHERE status = 'delivered') AS delivered,
  count(*) FILTER (WHERE employee_id IS NULL) AS online
FROM orders;
```

```text title="result"
orders | delivered | online
-------+-----------+-------
    10 |         6 |      4
(1 row)
```
:::

## Counting correctly {#count}

There are three ways to count, and they mean different things:

```sql title="count.sql" runnable
SELECT
  count(*) AS rows,
  count(city) AS with_city,
  count(DISTINCT city) AS cities
FROM customers;
```

```text title="result"
rows | with_city | cities
-----+-----------+-------
   7 |         6 |      3
(1 row)
```

- `count(*)` counts rows.
- `count(city)` counts rows in which `city` is not `NULL`.
- `count(DISTINCT city)` counts different values.

`sum`, `avg`, `min` and `max` also skip `NULL`. The average of 10, 20 and `NULL` is 15, not 10.

## Groups of calculated values {#expressions}

You can group by any expression. `date_trunc` cuts a date down to the month, and `to_char` turns it into text:

```sql title="months.sql" runnable
SELECT to_char(ordered_on, 'YYYY-MM') AS month, count(*) AS orders
FROM orders
GROUP BY month
ORDER BY month;
```

```text title="result"
month   | orders
--------+-------
2026-01 |      2
2026-02 |      3
2026-03 |      5
(3 rows)
```

With two columns, there is one group for each combination that occurs:

```sql runnable
SELECT to_char(ordered_on, 'YYYY-MM') AS month, status, count(*) AS orders
FROM orders
WHERE ordered_on >= '2026-02-01'
GROUP BY month, status
ORDER BY month, status;
```

```text title="result"
month   | status    | orders
--------+-----------+-------
2026-02 | cancelled |      1
2026-02 | delivered |      2
2026-03 | delivered |      2
2026-03 | new       |      1
2026-03 | shipped   |      2
(5 rows)
```

## Filtering groups {#having}

`WHERE` chooses rows **before** grouping, and `HAVING` chooses groups **afterwards**:

```sql title="having.sql" runnable
SELECT category_id, count(*) AS products, round(avg(price), 2) AS average
FROM products
WHERE stock > 0
GROUP BY category_id
HAVING count(*) >= 2
ORDER BY average DESC;
```

```text title="result"
category_id | products | average
------------+----------+--------
          2 |        3 |   20.80
          3 |        2 |   11.00
          1 |        2 |    7.25
(3 rows)
```

First, sold-out products are removed. Then the groups are formed, and only those with at least two products remain.

:::note[Coming from JavaScript]
- `GROUP BY` with an aggregate function corresponds to `Object.groupBy` followed by `reduce` for each group.
- `WHERE` is a `filter` before it, and `HAVING` a `filter` after it.
- `sum` of no rows is `NULL`, not 0. `coalesce(sum(price), 0)` helps.
:::

## In a real program {#uses}

The dashboard of the shop shows the value of each order. In `order_items`, every row has a quantity and a price:

```sql title="order-values.sql" runnable
SELECT order_id, sum(quantity * price) AS total, count(*) AS items
FROM order_items
GROUP BY order_id
HAVING sum(quantity * price) > 30
ORDER BY total DESC;
```

```text title="result"
order_id | total | items
---------+-------+------
       6 | 44.00 |     1
       5 | 36.00 |     2
       1 | 33.00 |     2
       3 | 32.00 |     2
(4 rows)
```

The database reads all rows but sends only four. With a million orders, that is the difference between milliseconds and minutes.

## Common mistakes {#mistakes}

:::mistake[Aggregate function in WHERE]
`WHERE count(*) > 2` is an error, because groups do not exist yet at this point. Conditions on groups belong in `HAVING`.
:::

:::mistake[Conditions on rows in HAVING]
`HAVING category_id = 1` works, but the database first calculates all groups and then throws most of them away. If a condition concerns single rows, `WHERE` is faster and clearer.
:::

:::mistake[An average of averages]
The average of three category averages is not the average of all products: small categories would count as much as large ones. Calculate it from the rows.
:::

## Practice {#practice}

::exercise{slug="sql-customers-per-city"}

::exercise{slug="sql-fill-having"}

::exercise{slug="sql-fix-group-filter"}

::exercise{slug="sql-monthly-report"}

::exercise{slug="sql-bestsellers"}

## Check your knowledge {#check}

::knowledge-check
