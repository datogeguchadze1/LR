---
title: Tables and Constraints
summary: Design tables that refuse wrong data. You will choose types, set primary and foreign keys, write rules and split data sensibly over several tables.
objectives:
  - Create tables with fitting types
  - Identify rows with a primary key
  - Protect data with NOT NULL, UNIQUE, CHECK and foreign keys
  - Divide data so that every fact is stored once
---

## Why rules in the database {#why}

A program checks its input, but programs have bugs, and often several programs write into the same database. A rule in the **database** applies to all of them, without exception. An order without a customer or a negative price can then never come into being, not even through a mistake at three in the morning.

:::beginner
`CREATE TABLE` describes the columns of a table, each with a name and a **type**:

```sql title="create.sql" runnable
CREATE TABLE books (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  pages int,
  price numeric(8, 2) NOT NULL
);

INSERT INTO books (title, pages, price)
VALUES ('Data Tutashkhia', 700, 25.00);

SELECT * FROM books;
```

```text title="result"
CREATE TABLE
INSERT 1
id | title           | pages | price
---+-----------------+-------+------
 1 | Data Tutashkhia |   700 | 25.00
(1 row)
```

- `PRIMARY KEY` makes `id` the unmistakable number of a row. `GENERATED ALWAYS AS IDENTITY` lets the database assign it.
- `NOT NULL` means that the value must not be missing.

If data violates a rule, the database refuses it:

```sql title="refused.sql" runnable
INSERT INTO products (name, price) VALUES ('Free sample', 0);  -- error
```
:::

:::deep

## Normal forms in one sentence {#normal-forms}

Behind the theory of the "normal forms" is one idea: **every fact stands in exactly one place, in the table about the thing it describes.** Three questions help you find mistakes:

- Is there a list in a cell, such as `'tea, coffee'`? Then a table is missing.
- Do the same values repeat together, such as customer and city? Then they belong in a table of their own.
- Does a column depend on only a part of the key? Then it is in the wrong table.

An exception is `price` in `order_items`. It looks like a copy of the price from `products`, but it is a fact of its own: what the customer paid **at that time**.

## Natural or artificial keys {#keys}

An email address or a passport number identifies a person too. But they can change, and then all references to them would have to change as well. An artificial `id` has no meaning and therefore no reason to change. Protect the natural key additionally with `UNIQUE`.

If numbers should not be guessable, for example in addresses of web pages, use `uuid`. `uuidv7()` creates values that begin with the time, so they are sorted by age and work well with indexes.

## Changing a table later {#alter}

`ALTER TABLE` changes the structure without losing data. A new rule is checked against all existing rows:

```sql title="alter.sql" runnable
ALTER TABLE customers ADD COLUMN phone text;
ALTER TABLE customers ADD CONSTRAINT phone_length CHECK (length(phone) >= 9);

UPDATE customers SET phone = '599123456' WHERE id = 1;
SELECT name, phone FROM customers WHERE phone IS NOT NULL;
```

```text title="result"
ALTER TABLE
ALTER TABLE
UPDATE 1
name         | phone
-------------+----------
Nino Beridze | 599123456
(1 row)
```

Real projects write each such change into a file, a **migration**, and store it in Git. This way, every copy of the database has the same structure.
:::

## The right type {#types}

| Type | For | Note |
| --- | --- | --- |
| `int`, `bigint` | whole numbers | `int` ends at about 2.1 billion |
| `numeric(8, 2)` | money | exact, 8 digits, 2 of them after the point |
| `text` | text of any length | `varchar(50)` is not faster |
| `boolean` | yes or no | |
| `date`, `timestamptz` | day, point in time | `timestamptz` knows the time zone |
| `jsonb` | flexible structures | only if columns do not fit |

Never store money as `real` or `double precision`. They calculate in binary fractions and cannot represent 0.1 exactly:

```sql title="money.sql" runnable
SELECT
  0.1::double precision + 0.2::double precision AS inexact,
  0.1::numeric + 0.2::numeric AS exact;
```

```text title="result"
            inexact | exact
--------------------+------
0.30000000000000004 |   0.3
(1 row)
```

## Four rules {#constraints}

```sql title="constraints.sql" runnable
CREATE TABLE members (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  age int CHECK (age BETWEEN 6 AND 120),
  level text NOT NULL DEFAULT 'basic' CHECK (level IN ('basic', 'pro')),
  joined_on date NOT NULL DEFAULT current_date
);

INSERT INTO members (email, age) VALUES ('nino@example.com', 30);
SELECT id, email, age, level FROM members;

INSERT INTO members (email, age) VALUES ('nino@example.com', 25);  -- error
```

- `UNIQUE`: no value occurs twice. `NULL` is an exception, because two unknown values do not count as equal.
- `CHECK`: a condition of your own. It refuses a row only if the condition is **false**. Unknown passes, so `age` may be missing here.
- `DEFAULT`: the value if none is given.
- `NOT NULL`: the value is mandatory. Use it for every column, unless you know why a value may be missing.

## Foreign keys {#foreign-keys}

`REFERENCES` says: this number must exist in the other table. That is a **foreign key**:

```sql title="foreign-key.sql" runnable
INSERT INTO orders (customer_id) VALUES (99);  -- error
```

It protects in both directions. A customer with orders cannot simply be deleted. `ON DELETE` decides what happens instead:

- nothing given: deleting is refused.
- `ON DELETE CASCADE`: the dependent rows are deleted too. This suits parts without a life of their own, such as the items of an order.
- `ON DELETE SET NULL`: the reference is emptied. This suits an employee who leaves the company.

```sql title="cascade.sql" runnable
SELECT count(*) AS items_before FROM order_items;
DELETE FROM orders WHERE id = 1;
SELECT count(*) AS items_after FROM order_items;
```

```text title="result"
items_before
------------
          15
(1 row)
DELETE 1
items_after
-----------
         13
(1 row)
```

## Three kinds of relationships {#relationships}

- **One to many**: a customer has many orders. The foreign key stands on the side of the "many", here in `orders`.
- **Many to many**: a product is in many orders, and an order has many products. A table in between contains both foreign keys. Together, they form its primary key.
- **One to one**: a user has one profile. The foreign key is also `UNIQUE`.

:::note[Coming from JavaScript]
- A table is stricter than an array of objects: every row has the same fields with the same types, like in TypeScript, but checked at runtime.
- Do not put lists into a column just because `JSON.stringify` makes it easy. You can hardly search, count or protect them.
:::

## In a real program {#uses}

A library lends books. Three tables are enough, and the rules prevent the most common mistakes: no loan without a member, no return before the loan, and no book lent twice at the same time:

```sql title="library.sql" runnable
CREATE TABLE books (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);
CREATE TABLE members (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE loans (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  book_id int NOT NULL REFERENCES books (id),
  member_id int NOT NULL REFERENCES members (id),
  lent_on date NOT NULL,
  returned_on date,
  CHECK (returned_on >= lent_on)
);
CREATE UNIQUE INDEX one_open_loan ON loans (book_id) WHERE returned_on IS NULL;

INSERT INTO books (title) VALUES ('Data Tutashkhia');
INSERT INTO members (name) VALUES ('Nino'), ('Luka');
INSERT INTO loans (book_id, member_id, lent_on) VALUES (1, 1, '2026-05-01');
INSERT INTO loans (book_id, member_id, lent_on) VALUES (1, 2, '2026-05-03');  -- error
```

The unique index applies only to rows that have not been returned. So a book can be lent many times, but only once at the same time.

## Common mistakes {#mistakes}

:::mistake[Lists in one column]
`tags = 'tea,green,new'` looks convenient. But "all products with the tag `new`" is then slow and finds `renewed` too. Create a table `product_tags`.
:::

:::mistake[Forgetting NOT NULL]
Columns allow `NULL` unless you forbid it. Later, every query must reckon with a missing price.
:::

:::mistake[Storing what can be calculated]
A column `age` is wrong after the next birthday, and a column `total` after the next change to an item. Store the date of birth and the items, and calculate the rest.
:::

## Practice {#practice}

::exercise{slug="sql-create-reviews"}

::exercise{slug="sql-choose-types"}

::exercise{slug="sql-fix-event-table"}

::exercise{slug="sql-many-to-many-tags"}

::exercise{slug="sql-course-school"}

## Check your knowledge {#check}

::knowledge-check
