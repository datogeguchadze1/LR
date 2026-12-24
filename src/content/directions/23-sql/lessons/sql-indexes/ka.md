---
title: ინდექსები და მოთხოვნის გეგმა
summary: რატომ სჭირდება ერთ მოთხოვნას მილიწამი, მეორეს კი ათი წამი. წაიკითხავ ბაზის გეგმას, შექმნი შესაფერის ინდექსებს და ამოიცნობ მოთხოვნებს, რომლებიც მათ ვერ იყენებს.
objectives:
  - იმის ახსნა, როგორ პოულობს ინდექსი სტრიქონებს
  - მოთხოვნის გეგმის წაკითხვა EXPLAIN-ით
  - ინდექსების შექმნა ერთი და რამდენიმე სვეტისთვის
  - პირობების ისე გადაწერა, რომ ინდექსმა უშველოს
---

## რატომ არის ზოგი მოთხოვნა ნელი {#why}

წიგნში სიტყვის პოვნა საძიებლის გარეშე ყველა გვერდის წაკითხვას ნიშნავს. ათ გვერდზე ამას ვერავინ შეამჩნევს. მილიონზე გაგიმართლებს, თუ საერთოდ დაასრულებ. მონაცემთა ბაზას იგივე პრობლემა აქვს: დახმარების გარეშე ყოველი ძებნისთვის **მთელ ცხრილს** კითხულობს. **ინდექსი** დალაგებული სიაა სტრიქონებზე მითითებებით, როგორც საძიებელი წიგნის ბოლოს.

:::beginner
მაღაზიას მხოლოდ ათი პროდუქტი აქვს და იქ ყოველი მოთხოვნა სწრაფია. ამიტომ ვქმნით ცხრილს, რომელშიც საიტის 50 000 ვიზიტია. რიცხვებს `generate_series` იძლევა, `ANALYZE` კი განაახლებს სტატისტიკას, რომლითაც ბაზა გეგმავს:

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

`EXPLAIN` აჩვენებს **გეგმას** მოთხოვნის შესრულების გარეშე. `Seq Scan` ნიშნავს: ბაზა მთელ ცხრილს თავიდან ბოლომდე კითხულობს. 10 სტრიქონისთვის ის 50 000-ს ათვალიერებს. ახლა ინდექსით:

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

ბაზა ინდექსს სტრიქონების ადგილებს ეკითხება და შემდეგ მხოლოდ მათ იღებს. თავად მოთხოვნა არ შეცვლილა. ინდექსი შედეგს არასდროს ცვლის, მხოლოდ მისკენ მიმავალ გზას.
:::

:::deep

## B-tree შიგნიდან {#b-tree}

`CREATE INDEX` აგებს **B-tree**-ს. ეს ხეა ძალიან ფართო კვანძებით: ყოველი მათგანი 8 KB-იანი გვერდია, რომელშიც ასობით დალაგებული მნიშვნელობა და მითითებაა. ამიტომ ფესვიდან ფოთლამდე ბევრი სტრიქონის შემთხვევაშიც მხოლოდ რამდენიმე ნაბიჯია:

| სტრიქონები | ნაბიჯები ორობითი შედარებით | ხის დონეები |
| --- | --- | --- |
| 1 000 | 10 | 2 |
| 1 000 000 | 20 | 3 |
| 1 000 000 000 | 30 | 4-დან 5-მდე |

რადგან ფოთლები დალაგებულია, ხე მხოლოდ `=`-ს კი არა, `<`-ს, `BETWEEN`-ს, `LIKE 'abc%'`-სა (დალაგების წესებზეა დამოკიდებული) და `ORDER BY`-საც ეხმარება.

## რატომ უგულებელყოფს ბაზა შენს ინდექსს {#planner}

დამგეგმავი ყოველი გზის ფასს აფასებს და უიაფესს ირჩევს. თუ პირობას სტრიქონების უმეტესობა აკმაყოფილებს, ინდექსსა და ცხრილს შორის წინ და უკან ხტომა უბრალოდ ყველაფრის წაკითხვაზე ძვირია:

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

ანუ `Seq Scan` ყოველთვის ცუდი არ არის. საეჭვოა მხოლოდ მაშინ, როცა რამდენიმე სტრიქონისთვის დიდი ცხრილი იკითხება.

## განსაკუთრებული ინდექსები {#special}

- **ნაწილობრივი**: `CREATE INDEX ON orders (ordered_on) WHERE status = 'new'` მხოლოდ ღია შეკვეთებს შეიცავს და პატარა რჩება.
- **გამოსახულებაზე**: `CREATE INDEX ON customers (lower(email))` ეხმარება პირობას `WHERE lower(email) = ...`.
- **დამფარავი**: `INCLUDE (price)` ინდექსში კიდევ ერთ სვეტს ინახავს, ამიტომ ცხრილი საერთოდ აღარ არის საჭირო (`Index Only Scan`).
- **GIN**: სრულტექსტოვანი ძებნის, მასივებისა და `jsonb`-ისთვის.
:::

## რა ღირს ინდექსი {#costs}

ყოველი ინდექსი ადგილს იკავებს და ყოველ `INSERT`-ზე, `DELETE`-ზე და `UPDATE`-ების უმეტესობაზე უნდა განახლდეს. ამიტომ ყველა სვეტზე ნუ შექმნი. ღირს ესენი:

- **Primary key-სა და `UNIQUE`-ს** ინდექსი ავტომატურად აქვს.
- **Foreign key-ს** არა. ინდექსი `orders.customer_id`-ზე join-ებსა და მომხმარებლების წაშლას ეხმარება.
- **სვეტები, რომლებითაც ხშირად ეძებ ან ალაგებ**, თუ პირობას ცოტა სტრიქონი აკმაყოფილებს.

რა არსებობს უკვე, `pg_indexes`-ში ჩანს:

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

## რამდენიმე სვეტი {#several-columns}

ინდექსი `(customer_id, visited_on)`-ზე ჯერ მომხმარებლით არის დალაგებული, ყოველი მომხმარებლის შიგნით კი თარიღით, როგორც სატელეფონო წიგნი გვარითა და სახელით. ის იდეალურია კითხვისთვის „ერთი მომხმარებლის ბოლო ვიზიტები“:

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

პირველ მოთხოვნას დალაგება არ სჭირდება: მომხმარებელთან ხტება და სამ ჩანაწერს უკუღმა კითხულობს. მეორე ინდექსს არ იყენებს, რადგან სატელეფონო წიგნი ვერ გეხმარება, თუ მხოლოდ სახელი იცი. წყვეტს **სვეტების თანმიმდევრობა**. ჯერ მოდის ისინი, რომლებიც `=`-ით დარდება, შემდეგ კი დიაპაზონისა და დალაგების სვეტი.

## პირობები, რომლებიც ინდექსს მალავს {#sargable}

ინდექსი სვეტს შეიცავს და არა მასთან ჩატარებული გამოთვლის შედეგს. თუ პირობაში სვეტს ცვლი, ინდექსი უსარგებლო ხდება:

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

ორივე პირობა ერთსა და იმავეს ნიშნავს. სვეტი ერთ მხარეს მარტო დატოვე და მეორე მხარეს ითვალე. თარიღის ნაწილებისთვის დიაპაზონი გამოიყენე: `extract(year FROM visited_on) = 2026`-ის ნაცვლად დაწერე `visited_on >= '2026-01-01' AND visited_on < '2027-01-01'`.

`LIKE '%tea'` ჩვეულებრივ ინდექსს ასევე ვერ იყენებს, რადგან დასაწყისი უცნობია.

:::note[თუ JavaScript იცი]
- ინდექსის გარეშე ბაზა `array.filter(...)`-ივით ეძებს. ინდექსით უფრო `Map`-ს ჰგავს, ოღონდ დალაგებულსაც.
- ციკლში გაგზავნილი ბევრი პატარა მოთხოვნა ინდექსითაც ნელი რჩება. ჯერ N+1 პრობლემა მოაგვარე.
:::

## ნამდვილ პროგრამაში {#uses}

თუ გვერდი ნელია, სანამ რამეს შექმნი, მიზეზი გაარკვიე:

1. იპოვე ნელი მოთხოვნა, მაგალითად გაფართოებით `pg_stat_statements`.
2. გაუშვი `EXPLAIN (ANALYZE, BUFFERS)`-ით. ეს მოთხოვნას **ასრულებს** და სტრიქონების ნამდვილ რაოდენობასა და დროს აჩვენებს. `UPDATE` ტრანზაქციაში ჩასვი და გააუქმე.
3. ეძებე `Seq Scan` დიდ ცხრილზე, როცა პირობას ცოტა სტრიქონი აკმაყოფილებს, და შეფასებები, რომლებიც სინამდვილეს შორდება.
4. შექმენი ინდექსი ან გადაწერე პირობა და თავიდან გაზომე.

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

`Rows Removed by Filter` ფუჭ შრომას აჩვენებს: 49 990 სტრიქონი ტყუილად წაიკითხა.

მოქმედ სისტემაზე გამოიყენე `CREATE INDEX CONCURRENTLY`. ის უფრო დიდხანს გრძელდება, მაგრამ ჩაწერას არ ბლოკავს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ინდექსი ყველა სვეტზე]
ყოველი მათგანი ჩაწერას ანელებს, უმეტესობა კი არასდროს გამოიყენება. ინდექსი `status`-ზე, რომელსაც სამი განსხვავებული მნიშვნელობა აქვს, თითქმის არ შველის, რადგან პირობას ძალიან ბევრი სტრიქონი აკმაყოფილებს.
:::

:::mistake[შემოწმება ცოტა მონაცემზე]
ათ სტრიქონზე ბაზა ყოველთვის მთელ ცხრილს კითხულობს, რადგან ეს ყველაზე სწრაფია. შეამოწმე იმდენ მონაცემზე, რამდენიც სინამდვილეში იქნება.
:::

:::mistake[ორი ინდექსი, სადაც ერთი საკმარისია]
ინდექსი `(customer_id, visited_on)`-ზე მხოლოდ `customer_id`-ით ძებნასაც ემსახურება. დამატებითი ინდექსი `(customer_id)`-ზე ჩვეულებრივ ზედმეტია.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-create-index"}

::exercise{slug="sql-choose-index-use"}

::exercise{slug="sql-fix-hidden-index"}

::exercise{slug="sql-index-latest"}

::exercise{slug="sql-index-rules"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
