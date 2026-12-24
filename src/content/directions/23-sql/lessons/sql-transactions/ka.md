---
title: ტრანზაქციები
summary: რამდენიმე ცვლილება, ან ყველა ან არც ერთი. გააერთიანებ ბრძანებებს ტრანზაქციებად, უპასუხებ შეცდომებს და გაიგებ, რა ხდება, როცა ბევრი ადამიანი ერთდროულად წერს.
objectives:
  - ცვლილებების გაერთიანება BEGIN, COMMIT და ROLLBACK-ით
  - ნაწილის გაუქმება SAVEPOINT-ით
  - ოთხი თვისების, ACID-ის, ახსნა
  - ერთდროული ტრანზაქციების კონფლიქტების ამოცნობა და თავიდან აცილება
---

## რატომ ყველაფერი ან არაფერი {#why}

გადარიცხვა ორი ნაბიჯისგან შედგება: ნინოს თანხა ჩამოაკელი და ლუკას დაუმატე. თუ შუაში დენი გაითიშება, ფული გაქრა. **ტრანზაქცია** რამდენიმე ბრძანებიდან ერთ მთლიანობას ქმნის. ან ყველა მოქმედებს, ან არც ერთი. შუალედური მდგომარეობა არასდროს არავის უჩანს.

:::beginner
`BEGIN` ტრანზაქციას იწყებს, `COMMIT` კი ყველაფერს ერთად ინახავს:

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

`ROLLBACK` `BEGIN`-ის შემდეგ მომხდარ ყველაფერს აუქმებს, თითქოს არც არასდროს მომხდარა:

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

ხელით მუშაობისას ეს უსაფრთხოების ბადეცაა: `BEGIN`, შეცვალე, დახედე და მხოლოდ შემდეგ `COMMIT`.
:::

:::deep

## ACID {#acid}

ბაზებს საიმედოს ოთხი თვისება ხდის:

- **Atomicity** (ატომურობა): ყველაფერი ან არაფერი.
- **Consistency** (თანმიმდევრულობა): ყოველი ტრანზაქციის შემდეგ ყველა წესი მოქმედებს, მაგალითად `CHECK` და foreign key.
- **Isolation** (იზოლაცია): ერთდროული ტრანზაქციები ერთმანეთს რაც შეიძლება ნაკლებად უშლის ხელს.
- **Durability** (მდგრადობა): რაც `COMMIT`-ით დადასტურდა, დენის გათიშვასაც უძლებს. ბაზა ყოველ ცვლილებას ჯერ დისკზე, ჟურნალში (WAL) წერს.

## როგორ აიზოლირებს PostgreSQL: ვერსიები {#mvcc}

`UPDATE` სტრიქონს ზემოდან არ გადააწერს, არამედ მის ახალ **ვერსიას** ქმნის. სხვა ტრანზაქციები `COMMIT`-მდე ისევ ძველ ვერსიას ხედავს. ამას MVCC ჰქვია. შედეგი: კითხვა ჩაწერას არასდროს ბლოკავს და ჩაწერა კითხვას არასდროს ბლოკავს. ძველ ვერსიებს მოგვიანებით `VACUUM` ასუფთავებს.

## იზოლაციის დონეები {#isolation-levels}

რამდენად მკაცრად გაიმიჯნოს ტრანზაქციები, ამის დაყენება შეიძლება:

| დონე | რას ხედავს ტრანზაქცია |
| --- | --- |
| `READ COMMITTED` (ნაგულისხმევი) | ყოველი ბრძანება ხედავს ყველაფერს, რაც მის დაწყებამდე დადასტურდა |
| `REPEATABLE READ` | მთელი ტრანზაქცია ერთსა და იმავე მდგომარეობას ხედავს |
| `SERIALIZABLE` | შედეგი ისეთია, თითქოს ყველა რიგრიგობით შესრულდა |

ორ უფრო მკაცრ დონეს შეუძლია ტრანზაქცია შეცდომით `could not serialize access` დაასრულოს. პროგრამამ ის მაშინ თავიდან უნდა გაიმეოროს.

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

## Deadlock {#deadlocks}

ტრანზაქცია A ცვლის 1-ელ სტრიქონს და შემდეგ მე-2 უნდა. ტრანზაქცია B-მ მე-2 სტრიქონი შეცვალა და ახლა 1-ელი უნდა. ორივე სამუდამოდ დაელოდებოდა. PostgreSQL ამას ერთი წამის შემდეგ ამჩნევს და ერთ-ერთს შეცდომით `deadlock detected` ასრულებს. თავიდან რომ აიცილო, სტრიქონები ყოველთვის **ერთი და იმავე თანმიმდევრობით** შეცვალე, მაგალითად `id`-ით დალაგებული.
:::

## შეცდომა შუაში {#errors}

თუ ბრძანება ვერ სრულდება, მთელი ტრანზაქცია ფუჭდება. PostgreSQL დასრულებამდე ყველაფერ დანარჩენზე უარს ამბობს და `COMMIT`-იც მაშინ ყველაფერს აუქმებს:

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

ლუკამ 500 უკვე მიიღო, მაგრამ წესმა `balance >= 0` მეორე ნაბიჯი შეაჩერა, ამიტომ პირველიც გაუქმდა. წესები და ტრანზაქციები ერთად მუშაობს.

## ნაწილის გაუქმება {#savepoint}

`SAVEPOINT` ნიშანს სვამს, რომელთან დაბრუნებაც დანარჩენის დაკარგვის გარეშე შეგიძლია:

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

`Tea` უკვე არსებობს და ამიტომ ვერ ჩაისვა. მანამდე და მის შემდეგ მდგომი კატეგორიები შეინახა.

## ორი ერთდროულად {#concurrency}

ნამდვილ პროგრამას ერთდროულად ბევრი ადამიანი იყენებს. ყველაზე ხშირ შეცდომას **lost update** (დაკარგული განახლება) ჰქვია: ორივე ერთსა და იმავე მნიშვნელობას კითხულობს, ორივე ითვლის და მეორე პირველს ზემოდან გადააწერს. აქ ერთი ქილა თაფლი დარჩა:

| დრო | ტრანზაქცია A | ტრანზაქცია B |
| --- | --- | --- |
| 1 | კითხულობს მარაგს: 1 | |
| 2 | | კითხულობს მარაგს: 1 |
| 3 | წერს stock = 0 | |
| 4 | | წერს stock = 0 |

ბოლო ქილა ორივე მომხმარებელს დაჰპირდნენ. გამოსავალი სამია:

1. **გამოთვალე `UPDATE`-ში**: `SET stock = stock - 1 WHERE id = 8 AND stock >= 1`. მეორე პირველს ელოდება და შემდეგ ახალი მნიშვნელობით თავიდან ამოწმებს. ეს უმარტივესი გამოსავალია და ჩვეულებრივ საკმარისიც.
2. **დაბლოკე კითხვისას**: `SELECT ... FOR UPDATE` სტრიქონებს ტრანზაქციის ბოლომდე იკავებს. ვისაც მათი შეცვლა სურს, უნდა დაელოდოს.
3. **`SERIALIZABLE`** და შეცდომისას გამეორება.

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

შენი ბრაუზერის ბაზას მხოლოდ ერთი კავშირი აქვს. ამიტომ ლოდინს აქ ვერ ნახავ. სერვერთან ორი ტერმინალი გახსენი და ზემოთ მოცემული ცხრილი სცადე.

:::note[თუ JavaScript იცი]
- `BEGIN`-ის გარეშე ყოველი ბრძანება საკუთარი ტრანზაქციაა. ამას autocommit ჰქვია.
- პროგრამაში ტრანზაქციის ყველა ბრძანება **ერთ და იმავე კავშირზე** უნდა გაიგზავნოს. `pg`-ში აიღე ის pool-იდან `pool.connect()`-ით და შუაში `pool.query()` ნუ გამოიყენებ.
- ტრანზაქცია მხოლოდ ბაზის ცვლილებებს აუქმებს. გაგზავნილი წერილი გაგზავნილი რჩება.
:::

## ნამდვილ პროგრამაში {#uses}

შეკვეთა სამ ცხრილში წერს: თავად შეკვეთა, მისი პოზიციები და მარაგი. კოდში ნიმუში ყოველთვის ასე გამოიყურება:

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

თუ მარაგი არ არის საკმარისი, ცხრილის `CHECK` მესამე ნაბიჯს აჩერებს და შეკვეთა საქონლის გარეშე არ რჩება.

## ხშირი შეცდომები {#mistakes}

:::mistake[გრძელი ტრანზაქციები]
ტრანზაქციის შიგნით ადამიანს ან სხვა სერვერს ნუ დაელოდები. მისი ყველა ბლოკი ადგილზე რჩება და სხვებმა უნდა იცადონ. ჯერ ყველაფერი მოამზადე, შემდეგ `BEGIN`, სწრაფად ჩაწერე, `COMMIT`.
:::

:::mistake[დავიწყებული COMMIT]
თუ კავშირი `COMMIT`-ის გარეშე დასრულდა, ყველაფერი უქმდება. პროგრამაში, სადაც ხელით წერ, ისე ჩანს, თითქოს ცვლილება არსებობს, მაგრამ მხოლოდ შენთვის.
:::

:::mistake[ცალკე კითხვა და ცალკე ჩაწერა]
`SELECT stock`, რომელსაც `UPDATE ... SET stock = 4` მოჰყვება, უსაფრთხო არ არის, ნაგულისხმევი დონის ტრანზაქციის შიგნითაც კი. გამოთვალე `UPDATE`-ში ან დაბლოკე `FOR UPDATE`-ით.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-safe-transfer"}

::exercise{slug="sql-choose-transaction"}

::exercise{slug="sql-fix-import"}

::exercise{slug="sql-return-order"}

::exercise{slug="sql-place-order"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
