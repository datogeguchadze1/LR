---
title: Indexes and Query Plans
summary: Why one query needs a millisecond and another ten seconds. You will read the plan of the database, create fitting indexes and recognise queries that cannot use them.
objectives:
  - Explain how an index finds rows
  - Read a query plan with EXPLAIN
  - Create indexes for one and several columns
  - Rewrite conditions so that an index helps
---

## Why some queries are slow {#why}

Finding a word in a book without an index means reading every page. With ten pages, nobody notices. With a million, you are lucky if you finish at all. A database has the same problem: without help, it reads the **whole table** for every search. An **index** is a sorted list with references to the rows, like the one at the end of a book.

:::beginner
The shop has only ten products, and there every query is fast. So we create a table with 50,000 visits to the website. `generate_series` supplies the numbers, and `ANALYZE` updates the statistics that the database plans with:

```sql title="visits.sql" runnable
CREATE TABLE visits (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id int NOT NULL,
  page text NOT NULL,
  visited_on date NOT NULL
);
INSERT INTO visits (customer_id, page, visited_on)
SELECT n * 7919 % 5000 + 1, 'page-' || n % 50, date '2026-01-01' + n % 365
FROM generate_series(1, 50000) AS n;
ANALYZE visits;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE customer_id = 42;
```

```text title="result"
CREATE TABLE
INSERT 50000
ANALYZE
QUERY PLAN
----------------------------
Seq Scan on visits
  Filter: (customer_id = 42)
(2 rows)
```

`EXPLAIN` shows the **plan** without running the query. `Seq Scan` means: the database reads the whole table from beginning to end. For 10 rows, it looks at 50,000. Now with an index:

```sql title="with-index.sql" runnable
CREATE TABLE visits AS
SELECT n AS id, n * 7919 % 5000 + 1 AS customer_id
FROM generate_series(1, 50000) AS n;

CREATE INDEX visits_customer_id_idx ON visits (customer_id);
ANALYZE visits;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE customer_id = 42;
```

```text title="result"
SELECT
CREATE INDEX
ANALYZE
QUERY PLAN
-------------------------------------------------
Bitmap Heap Scan on visits
  Recheck Cond: (customer_id = 42)
  ->  Bitmap Index Scan on visits_customer_id_idx
        Index Cond: (customer_id = 42)
(4 rows)
```

The database asks the index for the places of the rows and then fetches only these. The query itself has not changed. An index never changes the result, only the way to it.
:::

:::deep

## Inside a B-tree {#b-tree}

`CREATE INDEX` builds a **B-tree**. It is a tree with very wide nodes: each one is a page of 8 KB with hundreds of sorted values and references. From the root to the leaf, there are therefore only a few steps, even with many rows:

| Rows | Steps with binary comparison | Levels of the tree |
| --- | --- | --- |
| 1,000 | 10 | 2 |
| 1,000,000 | 20 | 3 |
| 1,000,000,000 | 30 | 4 to 5 |

Because the leaves are sorted, the tree helps not only with `=`, but also with `<`, `BETWEEN`, `LIKE 'abc%'` (depending on the sort rules) and `ORDER BY`.

## Why the database ignores your index {#planner}

The planner estimates the cost of each way and takes the cheapest one. If a condition fits most rows, jumping back and forth between index and table costs more than simply reading everything:

```sql title="ignored.sql" runnable
CREATE TABLE visits AS
SELECT n AS id, n * 7919 % 5000 + 1 AS customer_id
FROM generate_series(1, 50000) AS n;
CREATE INDEX ON visits (customer_id);
ANALYZE visits;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE customer_id > 10;
```

```text title="result"
SELECT
CREATE INDEX
ANALYZE
QUERY PLAN
----------------------------
Seq Scan on visits
  Filter: (customer_id > 10)
(2 rows)
```

So `Seq Scan` is not always bad. It is suspicious only if a large table is read for a few rows.

## Special indexes {#special}

- **Partial**: `CREATE INDEX ON orders (ordered_on) WHERE status = 'new'` contains only the open orders and stays small.
- **On an expression**: `CREATE INDEX ON customers (lower(email))` helps with `WHERE lower(email) = ...`.
- **Covering**: `INCLUDE (price)` stores another column in the index, so the table is not needed at all (`Index Only Scan`).
- **GIN**: for full-text search, arrays and `jsonb`.
:::

## What an index costs {#costs}

Every index takes space and must be updated with every `INSERT`, `DELETE` and most `UPDATE` commands. So do not put one on every column. These are worth it:

- **Primary keys and `UNIQUE`** have an index automatically.
- **Foreign keys** do not. An index on `orders.customer_id` helps joins and deleting customers.
- **Columns you often search or sort by**, if few rows fit.

You can see what exists in `pg_indexes`:

```sql title="existing.sql" runnable
CREATE INDEX orders_customer_id_idx ON orders (customer_id);

SELECT indexname
FROM pg_indexes
WHERE tablename IN ('customers', 'orders')
ORDER BY indexname;
```

```text title="result"
CREATE INDEX
indexname
----------------------
customers_email_key
customers_pkey
orders_customer_id_idx
orders_pkey
(4 rows)
```

## Several columns {#several-columns}

An index on `(customer_id, visited_on)` is sorted by customer first, and by date within each customer, like a phone book by last name and first name. It is perfect for "the latest visits of one customer":

```sql title="two-columns.sql" runnable
CREATE TABLE visits AS
SELECT n AS id, n * 7919 % 5000 + 1 AS customer_id, date '2026-01-01' + n % 365 AS visited_on
FROM generate_series(1, 50000) AS n;
CREATE INDEX visits_customer_date_idx ON visits (customer_id, visited_on);
ANALYZE visits;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE customer_id = 42 ORDER BY visited_on DESC LIMIT 3;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE visited_on = '2026-05-01';
```

```text title="result"
SELECT
CREATE INDEX
ANALYZE
QUERY PLAN
------------------------------------------------------------------
Limit
  ->  Index Scan Backward using visits_customer_date_idx on visits
        Index Cond: (customer_id = 42)
(3 rows)
QUERY PLAN
-------------------------------------------
Seq Scan on visits
  Filter: (visited_on = '2026-05-01'::date)
(2 rows)
```

The first query needs no sorting: it jumps to the customer and reads three entries backwards. The second does not use the index, because the phone book does not help if you know only the first name. The **order of the columns** decides. First come the ones compared with `=`, then the one for ranges and sorting.

## Conditions that hide the index {#sargable}

The index contains the column, not the result of a calculation with it. If you change the column in the condition, the index becomes useless:

```sql title="hidden.sql" runnable
CREATE TABLE visits AS
SELECT n AS id, date '2026-01-01' + n % 365 AS visited_on
FROM generate_series(1, 50000) AS n;
CREATE INDEX visits_date_idx ON visits (visited_on);
ANALYZE visits;

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE visited_on + 7 = '2026-05-08';

EXPLAIN (COSTS OFF)
SELECT * FROM visits WHERE visited_on = date '2026-05-08' - 7;
```

```text title="result"
SELECT
CREATE INDEX
ANALYZE
QUERY PLAN
-------------------------------------------------
Seq Scan on visits
  Filter: ((visited_on + 7) = '2026-05-08'::date)
(2 rows)
QUERY PLAN
-----------------------------------------------------
Bitmap Heap Scan on visits
  Recheck Cond: (visited_on = '2026-05-01'::date)
  ->  Bitmap Index Scan on visits_date_idx
        Index Cond: (visited_on = '2026-05-01'::date)
(4 rows)
```

Both conditions mean the same. Leave the column alone on one side, and calculate on the other. For parts of a date, use a range: instead of `extract(year FROM visited_on) = 2026`, write `visited_on >= '2026-01-01' AND visited_on < '2027-01-01'`.

`LIKE '%tea'` cannot use a normal index either, because the beginning is unknown.

:::note[Coming from JavaScript]
- Without an index, the database searches like `array.filter(...)`. With one, it is more like a `Map`, except that it is also sorted.
- Many small queries in a loop stay slow even with an index. Fix the N+1 problem first.
:::

## In a real program {#uses}

If a page is slow, find out the reason before creating anything:

1. Find the slow query, for example with the extension `pg_stat_statements`.
2. Run it with `EXPLAIN (ANALYZE, BUFFERS)`. This **executes** it and shows the real number of rows and the time. For an `UPDATE`, wrap it in a transaction and roll it back.
3. Look for a `Seq Scan` on a large table with few fitting rows, and for estimates that are far from reality.
4. Create an index or rewrite the condition, and measure again.

```sql title="analyze.sql" runnable
CREATE TABLE visits AS
SELECT n AS id, n * 7919 % 5000 + 1 AS customer_id
FROM generate_series(1, 50000) AS n;
ANALYZE visits;

EXPLAIN (ANALYZE, COSTS OFF, TIMING OFF, SUMMARY OFF, BUFFERS OFF)
SELECT * FROM visits WHERE customer_id = 42;
```

```text title="result"
SELECT
ANALYZE
QUERY PLAN
----------------------------------------------
Seq Scan on visits (actual rows=10.00 loops=1)
  Filter: (customer_id = 42)
  Rows Removed by Filter: 49990
(3 rows)
```

`Rows Removed by Filter` shows the wasted work: 49,990 rows were read for nothing.

On a running system, use `CREATE INDEX CONCURRENTLY`. It takes longer but does not block writing.

## Common mistakes {#mistakes}

:::mistake[An index on every column]
Each one makes writing slower, and most are never used. An index on `status` with three different values hardly helps, because too many rows fit.
:::

:::mistake[Testing with little data]
With ten rows, the database always reads the whole table, because that is fastest. Test with an amount of data like in reality.
:::

:::mistake[Two indexes where one is enough]
An index on `(customer_id, visited_on)` also serves searches by `customer_id` alone. An additional index on `(customer_id)` is usually unnecessary.
:::

## Practice {#practice}

::exercise{slug="sql-create-index"}

::exercise{slug="sql-choose-index-use"}

::exercise{slug="sql-fix-hidden-index"}

::exercise{slug="sql-index-latest"}

::exercise{slug="sql-index-rules"}

## Check your knowledge {#check}

::knowledge-check
