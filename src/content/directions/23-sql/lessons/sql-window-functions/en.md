---
title: Window Functions
summary: Compare every row with its neighbours without losing it. You will number and rank rows, calculate running totals and look at the row before.
objectives:
  - Tell window functions apart from GROUP BY
  - Rank rows with row_number, rank and dense_rank
  - Calculate shares and running totals
  - Compare with the row before using lag
---

## Why windows {#why}

`GROUP BY` turns many rows into one. But often you want to keep every row **and** see something about the others: the price next to the average of the category, the position in a ranking, or the change since last month. **Window functions** do this. They calculate over a group of rows, the "window", but leave every row standing.

:::beginner
An aggregate function with `OVER` becomes a window function. With empty parentheses, the window is the whole result:

```sql title="over.sql" runnable
SELECT name, salary, sum(salary) OVER () AS all_salaries
FROM employees
WHERE manager_id = 2;
```

```text title="result"
name   | salary | all_salaries
-------+--------+-------------
Levan  |   1900 |         4000
Salome |   2100 |         4000
(2 rows)
```

`PARTITION BY` divides the rows into groups, like `GROUP BY`, but no row disappears:

```sql title="partition.sql" runnable
SELECT
  category_id,
  name,
  price,
  round(avg(price) OVER (PARTITION BY category_id), 2) AS average
FROM products
WHERE category_id IN (1, 2)
ORDER BY category_id, price;
```

```text title="result"
category_id | name           | price | average
------------+----------------+-------+--------
          1 | Black Tea      |  6.00 |    8.10
          1 | Green Tea      |  8.50 |    8.10
          1 | Mountain Tea   |  9.80 |    8.10
          2 | Filter Coffee  | 18.50 |   20.80
          2 | Decaf Coffee   | 19.90 |   20.80
          2 | Espresso Beans | 24.00 |   20.80
(6 rows)
```

Now you can see at a glance which product is above the average of its category.
:::

:::deep

## Frames: which rows exactly {#frames}

As soon as `ORDER BY` stands in `OVER`, the window reaches from the first row **up to the current one**. That is why `sum` becomes a running total. You can also set these limits yourself. This is an average over the current and the two previous orders:

```sql runnable
WITH totals AS (
  SELECT order_id, sum(quantity * price) AS total
  FROM order_items
  GROUP BY order_id
)
SELECT
  order_id,
  total,
  round(avg(total) OVER (
    ORDER BY order_id
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ), 2) AS moving_average
FROM totals
LIMIT 5;
```

```text title="result"
order_id | total | moving_average
---------+-------+---------------
       1 | 33.00 |          33.00
       2 | 24.00 |          28.50
       3 | 32.00 |          29.67
       4 | 18.50 |          24.83
       5 | 36.00 |          28.83
(5 rows)
```

Beware: without `ROWS`, rows with the **same** value in `ORDER BY` count as one step (`RANGE`). With two orders on the same day, both would show the total after both.

## When windows are calculated {#processing}

Window functions come after `WHERE`, `GROUP BY` and `HAVING`, but before the `ORDER BY` of the query. That has two consequences:

- They see only the rows that `WHERE` has left.
- They cannot be used in `WHERE`. To filter by a rank, you need a CTE or a subquery around them.

## A window with a name {#named-window}

If several functions use the same window, give it a name:

```sql runnable
SELECT
  name,
  salary,
  rank() OVER w AS place,
  salary - lag(salary) OVER w AS difference
FROM employees
WINDOW w AS (ORDER BY salary DESC)
LIMIT 3;
```

```text title="result"
name   | salary | place | difference
-------+--------+-------+-----------
Tamar  |   5200 |     1 |       NULL
Irakli |   3400 |     2 |      -1800
Keti   |   3100 |     3 |       -300
(3 rows)
```
:::

## Rankings {#ranking}

Three functions number rows. They differ only if two values are equal:

```sql title="ranking.sql" runnable
SELECT
  name,
  points,
  row_number() OVER (ORDER BY points DESC) AS row_number,
  rank() OVER (ORDER BY points DESC) AS rank,
  dense_rank() OVER (ORDER BY points DESC) AS dense_rank
FROM (VALUES ('Ana', 90), ('Luka', 80), ('Nino', 80), ('Gio', 70)) AS game (name, points);
```

```text title="result"
name | points | row_number | rank | dense_rank
-----+--------+------------+------+-----------
Ana  |     90 |          1 |    1 |          1
Luka |     80 |          2 |    2 |          2
Nino |     80 |          3 |    2 |          2
Gio  |     70 |          4 |    4 |          3
(4 rows)
```

- `row_number` counts through. Who comes first among equals is left to chance, unless you add a second column.
- `rank` gives equal places and then leaves a gap, as in sports: 1, 2, 2, 4.
- `dense_rank` leaves no gap: 1, 2, 2, 3.

`VALUES` creates a small table on the spot, which is useful for trying things out.

## The first of each group {#top-n}

"The two dearest products of each category" cannot be answered with `LIMIT`, because it applies to the whole result. The recipe is: number within each group, then filter outside:

```sql title="top-n.sql" runnable
WITH ranked AS (
  SELECT
    category_id,
    name,
    price,
    row_number() OVER (PARTITION BY category_id ORDER BY price DESC, id) AS place
  FROM products
  WHERE category_id IS NOT NULL
)
SELECT category_id, place, name, price
FROM ranked
WHERE place <= 2
ORDER BY category_id, place;
```

```text title="result"
category_id | place | name           | price
------------+-------+----------------+------
          1 |     1 | Mountain Tea   |  9.80
          1 |     2 | Green Tea      |  8.50
          2 |     1 | Espresso Beans | 24.00
          2 |     2 | Decaf Coffee   | 19.90
          3 |     1 | Honey          | 15.00
          3 |     2 | Churchkhela    |  7.00
(6 rows)
```

You will need this pattern again and again: the last order of each customer, the latest message of each chat.

## Running totals and the row before {#running}

`ORDER BY` in `OVER` creates a running total. `lag` fetches a value from the row before, and `lead` one from the row after:

```sql title="running.sql" runnable
WITH months AS (
  SELECT to_char(o.ordered_on, 'YYYY-MM') AS month, sum(i.quantity * i.price) AS revenue
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.id
  WHERE o.status <> 'cancelled'
  GROUP BY month
)
SELECT
  month,
  revenue,
  sum(revenue) OVER (ORDER BY month) AS so_far,
  revenue - lag(revenue) OVER (ORDER BY month) AS change
FROM months
ORDER BY month;
```

```text title="result"
month   | revenue | so_far | change
--------+---------+--------+-------
2026-01 |   57.00 |  57.00 |   NULL
2026-02 |   68.00 | 125.00 |  11.00
2026-03 |  122.90 | 247.90 |  54.90
(3 rows)
```

The first month has no predecessor, so `lag` returns `NULL` there.

:::note[Coming from JavaScript]
- `sum(x) OVER (ORDER BY day)` replaces a loop with a variable that keeps adding up.
- `lag(x)` corresponds to `rows[i - 1]?.x`.
- `row_number()` starts with 1, not with 0.
:::

## In a real program {#uses}

A report often shows shares. The total stands next to each row, so one division is enough:

```sql title="shares.sql" runnable
SELECT
  p.name,
  sum(i.quantity * i.price) AS revenue,
  round(100 * sum(i.quantity * i.price) / sum(sum(i.quantity * i.price)) OVER (), 1) AS percent
FROM order_items AS i
JOIN products AS p ON p.id = i.product_id
GROUP BY p.id
ORDER BY revenue DESC
LIMIT 4;
```

```text title="result"
name           | revenue | percent
---------------+---------+--------
Espresso Beans |   68.00 |    25.5
Honey          |   45.00 |    16.9
Churchkhela    |   42.00 |    15.8
Green Tea      |   25.50 |     9.6
(4 rows)
```

`sum(sum(...)) OVER ()` looks strange, but is easy to read from the inside: the inner `sum` belongs to `GROUP BY` and gives the revenue of a product. The outer one adds up these revenues over all rows.

## Common mistakes {#mistakes}

:::mistake[Window function in WHERE]
`WHERE rank() OVER (...) = 1` is an error. At this point, windows have not been calculated yet. Put the query into a CTE and filter outside.
:::

:::mistake[Confusing the two ORDER BY]
The `ORDER BY` in `OVER` decides how the calculation goes. It does **not** guarantee the order of the result. For that, you need one at the end of the query too.
:::

:::mistake[row_number without a clear order]
If two rows have the same price, `row_number` may choose a different one each time. Add a unique column: `ORDER BY price DESC, id`.
:::

## Practice {#practice}

::exercise{slug="sql-rank-in-category"}

::exercise{slug="sql-choose-ranking"}

::exercise{slug="sql-fix-window-filter"}

::exercise{slug="sql-last-order"}

::exercise{slug="sql-stock-share"}

## Check your knowledge {#check}

::knowledge-check
