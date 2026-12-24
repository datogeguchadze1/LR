---
title: Filtering Rows
summary: Get only the rows you need. You will combine conditions, search in texts and dates, and learn why missing values follow rules of their own.
objectives:
  - Choose rows with WHERE
  - Combine conditions with AND, OR, NOT, IN and BETWEEN
  - Search in texts with LIKE and ILIKE
  - Handle missing values with IS NULL and coalesce
---

## Why filters {#why}

A table with orders can have millions of rows, and a page shows ten of them. `WHERE` chooses the right ones, and it does so in the database. Loading everything and filtering in your program would be a thousand times slower.

:::beginner
`WHERE` stands after `FROM` and contains a condition. Only rows for which it is true reach the result:

```sql title="where.sql" runnable
SELECT name, price
FROM products
WHERE price < 7;
```

```text title="result"
name           | price
---------------+------
Black Tea      |  6.00
Dark Chocolate |  5.50
Postcard       |  1.50
(3 rows)
```

The comparisons are `=`, `<>` (not equal), `<`, `<=`, `>` and `>=`. Note that "equal" is a single `=`.

Text is compared exactly, including upper and lower case:

```sql runnable
SELECT name
FROM customers
WHERE city = 'Batumi';
```

```text title="result"
name
-----------------
Luka Kapanadze
Eka Kvaratskhelia
(2 rows)
```

Two conditions are combined with `AND` (both must be true) or `OR` (one is enough):

```sql runnable
SELECT name, price, stock
FROM products
WHERE price > 10 AND stock < 30;
```

```text title="result"
name          | price | stock
--------------+-------+------
Filter Coffee | 18.50 |    20
Decaf Coffee  | 19.90 |     8
Honey         | 15.00 |    25
(3 rows)
```
:::

:::deep

## Three answers instead of two {#three-valued-logic}

In SQL, a condition can be true, false or **unknown**. As soon as `NULL` takes part in a comparison, the answer is unknown, because nobody knows the value:

```sql runnable
SELECT 1 = 1 AS a, 1 = 2 AS b, 1 = NULL AS c, NULL = NULL AS d;
```

```text title="result"
a    | b     | c    | d
-----+-------+------+-----
true | false | NULL | NULL
(1 row)
```

`WHERE` keeps only rows for which the condition is **true**. "Unknown" is not enough. That is why a row with `NULL` can disappear from both `city = 'Tbilisi'` and `city <> 'Tbilisi'`.

## NOT IN and NULL {#not-in}

`x NOT IN (1, 2, NULL)` means `x <> 1 AND x <> 2 AND x <> NULL`. The last part is always unknown, so the whole condition is never true:

```sql runnable
SELECT count(*) AS found
FROM products
WHERE id NOT IN (1, 2, NULL);
```

```text title="result"
found
-----
    0
(1 row)
```

Not a single row, although there are ten products. This trap appears above all when the list comes from another query.

## AND before OR {#precedence}

`AND` binds more strongly than `OR`, as multiplication does compared with addition. `a OR b AND c` means `a OR (b AND c)`. Use parentheses as soon as both occur. Then nobody needs to think about it.
:::

## Lists and ranges {#lists-and-ranges}

`IN` checks whether a value is in a list. `BETWEEN` checks a range, and both ends belong to it:

```sql title="lists.sql" runnable
SELECT id, status
FROM orders
WHERE status IN ('new', 'cancelled');

SELECT name, price
FROM products
WHERE price BETWEEN 5.50 AND 7;
```

```text title="result"
id | status
---+----------
 4 | cancelled
10 | new
(2 rows)
name           | price
---------------+------
Black Tea      |  6.00
Churchkhela    |  7.00
Dark Chocolate |  5.50
(3 rows)
```

## Searching in texts {#like}

In the pattern of `LIKE`, `%` stands for any number of characters and `_` for exactly one. `ILIKE` ignores upper and lower case. It exists only in PostgreSQL:

```sql title="like.sql" runnable
SELECT name
FROM products
WHERE name ILIKE '%tea%';
```

```text title="result"
name
------------
Green Tea
Black Tea
Mountain Tea
(3 rows)
```

`NOT` turns a condition around: `NOT LIKE`, `NOT IN`, `NOT BETWEEN`.

## Dates {#dates}

A date is written as text in the form year-month-day, and it can be compared like a number. For a month, a half-open range is the safest: from the first day, up to but not including the first day of the next month:

```sql title="dates.sql" runnable
SELECT id, ordered_on
FROM orders
WHERE ordered_on >= '2026-02-01'
  AND ordered_on < '2026-03-01';
```

```text title="result"
id | ordered_on
---+-----------
 3 | 2026-02-02
 4 | 2026-02-14
 5 | 2026-02-20
(3 rows)
```

You need not know how many days February has. And if the column contains a time as well, the last day is still complete.

## Missing values {#null}

`NULL` means that a value is unknown or does not exist. It is neither 0 nor an empty text. You find it with `IS NULL`, never with `= NULL`:

```sql title="null.sql" runnable
SELECT name
FROM customers
WHERE city IS NULL;

SELECT name, coalesce(city, 'unknown') AS city
FROM customers
WHERE city IS DISTINCT FROM 'Tbilisi';
```

```text title="result"
name
----------------
Sandro Tsiklauri
(1 row)
name              | city
------------------+--------
Luka Kapanadze    | Batumi
Giorgi Maisuradze | Kutaisi
Sandro Tsiklauri  | unknown
Eka Kvaratskhelia | Batumi
(4 rows)
```

- `coalesce(a, b)` returns the first value that is not `NULL`.
- `IS DISTINCT FROM` compares like `<>`, but treats `NULL` like a normal value. With `<>`, Sandro would be missing here.

:::note[Coming from JavaScript]
- `WHERE` corresponds to `filter`.
- `coalesce(city, 'unknown')` corresponds to `city ?? 'unknown'`.
- `NULL = NULL` is not true, unlike `null === null`. It behaves more like `NaN`.
:::

## In a real program {#uses}

The search page of a shop combines several filters. Everything a visitor types reaches the query as a **parameter** (`$1`, `$2`), never as a piece of text put together by the program. Otherwise, a visitor could smuggle SQL into the query. This attack is called **SQL injection**:

```js
const { rows } = await db.query(
  `SELECT id, name, price
   FROM products
   WHERE name ILIKE '%' || $1 || '%' AND price <= $2
   ORDER BY price, id`,
  [search, maxPrice],
);
```

## Common mistakes {#mistakes}

:::mistake[= NULL]
`WHERE city = NULL` finds nothing, and there is no error message either. Write `IS NULL`.
:::

:::mistake[OR without parentheses]
`WHERE city = 'Tbilisi' OR city = 'Batumi' AND email IS NULL` also returns people from Tbilisi **with** an email address. Either use parentheses or `IN`.
:::

:::mistake[BETWEEN for times]
`BETWEEN '2026-02-01' AND '2026-02-28'` loses the whole last day after midnight if the column contains a time. Use `>=` and `<`.
:::

## Practice {#practice}

::exercise{slug="sql-available-tea"}

::exercise{slug="sql-choose-null-conditions"}

::exercise{slug="sql-fix-or-condition"}

::exercise{slug="sql-march-orders"}

::exercise{slug="sql-contact-list"}

## Check your knowledge {#check}

::knowledge-check
