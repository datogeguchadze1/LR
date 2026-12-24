---
title: Transactions
summary: Several changes, all or none. You will bundle commands into transactions, react to errors and understand what happens when many people write at the same time.
objectives:
  - Bundle changes with BEGIN, COMMIT and ROLLBACK
  - Undo a part with SAVEPOINT
  - Explain the four properties ACID
  - Recognise and prevent conflicts between simultaneous transactions
---

## Why all or nothing {#why}

A transfer consists of two steps: take money from Nino and give it to Luka. If the power fails in between, the money has vanished. A **transaction** makes one unit out of several commands. Either all of them take effect, or none does. A state in between never becomes visible to anybody.

:::beginner
`BEGIN` starts a transaction, and `COMMIT` saves everything at once:

```sql title="transfer.sql" runnable
CREATE TABLE accounts (
  owner text PRIMARY KEY,
  balance numeric NOT NULL CHECK (balance >= 0)
);
INSERT INTO accounts VALUES ('Nino', 100), ('Luka', 50);

BEGIN;
UPDATE accounts SET balance = balance - 30 WHERE owner = 'Nino';
UPDATE accounts SET balance = balance + 30 WHERE owner = 'Luka';
COMMIT;

SELECT * FROM accounts ORDER BY owner;
```

```text title="result"
CREATE TABLE
INSERT 2
BEGIN
UPDATE 1
UPDATE 1
COMMIT
owner | balance
------+--------
Luka  |      80
Nino  |      70
(2 rows)
```

`ROLLBACK` discards everything since `BEGIN`, as if it had never happened:

```sql title="rollback.sql" runnable
BEGIN;
DELETE FROM order_items;
SELECT count(*) AS inside FROM order_items;
ROLLBACK;

SELECT count(*) AS after_rollback FROM order_items;
```

```text title="result"
BEGIN
DELETE 15
inside
------
     0
(1 row)
ROLLBACK
after_rollback
--------------
            15
(1 row)
```

This is also a safety net when you work by hand: `BEGIN`, change, look, and only then `COMMIT`.
:::

:::deep

## ACID {#acid}

Four properties make databases reliable:

- **Atomicity**: all or nothing.
- **Consistency**: after every transaction, all rules hold, such as `CHECK` and foreign keys.
- **Isolation**: simultaneous transactions disturb each other as little as possible.
- **Durability**: what is confirmed with `COMMIT` survives a power failure. The database first writes every change to a log (the WAL) on the disk.

## How PostgreSQL isolates: versions {#mvcc}

An `UPDATE` does not overwrite a row but creates a new **version** of it. Other transactions still see the old version until `COMMIT`. This is called MVCC. The result: reading never blocks writing, and writing never blocks reading. Old versions are later cleaned up by `VACUUM`.

## Isolation levels {#isolation-levels}

How strictly transactions are separated can be set:

| Level | What a transaction sees |
| --- | --- |
| `READ COMMITTED` (default) | each command sees everything confirmed before it began |
| `REPEATABLE READ` | the whole transaction sees the same state |
| `SERIALIZABLE` | the result is as if all ran one after the other |

The two stricter levels may end a transaction with the error `could not serialize access`. Your program must then repeat it from the beginning.

```sql runnable
BEGIN ISOLATION LEVEL REPEATABLE READ;
SHOW transaction_isolation;
COMMIT;
```

```text title="result"
BEGIN
transaction_isolation
---------------------
repeatable read
(1 row)
COMMIT
```

## Deadlocks {#deadlocks}

Transaction A changes row 1 and then wants row 2. Transaction B has changed row 2 and now wants row 1. Both would wait forever. PostgreSQL notices this after a second and ends one of them with `deadlock detected`. You prevent it by always changing rows in the **same order**, for example sorted by `id`.
:::

## An error in between {#errors}

If a command fails, the whole transaction is broken. PostgreSQL refuses everything else until it ends, and even `COMMIT` then discards everything:

```sql title="error-inside.sql" runnable
CREATE TABLE accounts (
  owner text PRIMARY KEY,
  balance numeric NOT NULL CHECK (balance >= 0)
);
INSERT INTO accounts VALUES ('Nino', 100), ('Luka', 50);

BEGIN;
UPDATE accounts SET balance = balance + 500 WHERE owner = 'Luka';
UPDATE accounts SET balance = balance - 500 WHERE owner = 'Nino';  -- error
COMMIT;

SELECT * FROM accounts ORDER BY owner;
```

```text title="result"
CREATE TABLE
INSERT 2
BEGIN
UPDATE 1
Line 9: new row for relation "accounts" violates check constraint "accounts_balance_check"
Detail: Failing row contains (Nino, -400).
ROLLBACK
owner | balance
------+--------
Luka  |      50
Nino  |     100
(2 rows)
```

Luka had already received the 500, but the rule `balance >= 0` stopped the second step, so the first one was undone too. Rules and transactions work together.

## Undoing a part {#savepoint}

`SAVEPOINT` sets a mark to which you can return without losing the rest:

```sql title="savepoint.sql" runnable
BEGIN;
INSERT INTO categories (name) VALUES ('Cups');

SAVEPOINT before_second;
INSERT INTO categories (name) VALUES ('Tea');  -- error
ROLLBACK TO before_second;

INSERT INTO categories (name) VALUES ('Books');
COMMIT;

SELECT name FROM categories ORDER BY id;
```

```text title="result"
BEGIN
INSERT 1
SAVEPOINT
Line 5: duplicate key value violates unique constraint "categories_name_key"
Detail: Key (name)=(Tea) already exists.
ROLLBACK
INSERT 1
COMMIT
name
------
Tea
Coffee
Sweets
Gifts
Cups
Books
(6 rows)
```

`Tea` already exists and failed. The categories before and after it were saved.

## Two at the same time {#concurrency}

Many people use a real program at once. The most common mistake is called a **lost update**: both read the same value, both calculate, and the second one overwrites the first. Here there is one piece of honey left:

| Time | Transaction A | Transaction B |
| --- | --- | --- |
| 1 | reads stock: 1 | |
| 2 | | reads stock: 1 |
| 3 | sets stock = 0 | |
| 4 | | sets stock = 0 |

Both customers were promised the last jar. There are three solutions:

1. **Calculate in the `UPDATE`**: `SET stock = stock - 1 WHERE id = 8 AND stock >= 1`. The second one waits for the first and then checks again with the new value. This is the simplest solution, and usually enough.
2. **Lock while reading**: `SELECT ... FOR UPDATE` reserves the rows until the end of the transaction. Whoever else wants to change them must wait.
3. **`SERIALIZABLE`**, and repeat on an error.

```sql title="for-update.sql" runnable
BEGIN;
SELECT stock FROM products WHERE id = 8 FOR UPDATE;
-- The program calculates here. Nobody else can change the row.
UPDATE products SET stock = stock - 1 WHERE id = 8;
COMMIT;

SELECT stock FROM products WHERE id = 8;
```

```text title="result"
BEGIN
stock
-----
   25
(1 row)
UPDATE 1
COMMIT
stock
-----
   24
(1 row)
```

The database in your browser has only one connection. That is why you cannot see the waiting here. With a server, open two terminals and try the table above.

:::note[Coming from JavaScript]
- Without `BEGIN`, every command is its own transaction. This is called autocommit.
- In a program, all commands of a transaction must go through the **same connection**. With `pg`, get one from the pool with `pool.connect()`, and do not use `pool.query()` in between.
- A transaction undoes only changes in the database. An email that was sent stays sent.
:::

## In a real program {#uses}

An order writes into three tables: the order itself, its items and the stock. In code, the pattern always looks like this:

```js title="order.js"
const client = await pool.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query(
    "INSERT INTO orders (customer_id) VALUES ($1) RETURNING id",
    [customerId],
  );
  await client.query(
    "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES ($1, $2, $3, $4)",
    [rows[0].id, productId, quantity, price],
  );
  await client.query("UPDATE products SET stock = stock - $1 WHERE id = $2", [quantity, productId]);
  await client.query("COMMIT");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally {
  client.release();
}
```

If the stock is not enough, the `CHECK` of the table stops the third step, and no order without goods is left behind.

## Common mistakes {#mistakes}

:::mistake[Long transactions]
Do not wait for a person or another server inside a transaction. All its locks stay in place, and others must wait. Prepare everything first, then `BEGIN`, write quickly, `COMMIT`.
:::

:::mistake[Forgetting COMMIT]
If the connection ends without `COMMIT`, everything is discarded. In a tool where you type by hand, it looks as if the change were there, but only for you.
:::

:::mistake[Reading and writing separately]
`SELECT stock` followed by `UPDATE ... SET stock = 4` is not safe, even inside a transaction with the default level. Calculate in the `UPDATE` or lock with `FOR UPDATE`.
:::

## Practice {#practice}

::exercise{slug="sql-safe-transfer"}

::exercise{slug="sql-choose-transaction"}

::exercise{slug="sql-fix-import"}

::exercise{slug="sql-return-order"}

::exercise{slug="sql-place-order"}

## Check your knowledge {#check}

::knowledge-check
