---
title: Window ფუნქციები
summary: შეადარე ყოველი სტრიქონი მეზობლებს ისე, რომ არ დაკარგო. დანომრავ და დაალაგებ სტრიქონებს ადგილების მიხედვით, გამოითვლი მზარდ ჯამებს და წინა სტრიქონს შეხედავ.
objectives:
  - Window ფუნქციებისა და GROUP BY-ის განსხვავება
  - სტრიქონების რანჟირება row_number, rank და dense_rank-ით
  - წილებისა და მზარდი ჯამების გამოთვლა
  - წინა სტრიქონთან შედარება lag-ით
---

## რატომ ფანჯრები {#why}

`GROUP BY` ბევრ სტრიქონს ერთად აქცევს. მაგრამ ხშირად გინდა, რომ ყოველი სტრიქონი დარჩეს **და** სხვების შესახებაც რამე დაინახო: ფასი კატეგორიის საშუალოს გვერდით, ადგილი რეიტინგში ან ცვლილება წინა თვის შემდეგ. სწორედ ამას აკეთებს **window ფუნქციები**. ისინი სტრიქონების ჯგუფზე, „ფანჯარაზე“, ითვლის, მაგრამ ყოველ სტრიქონს ტოვებს.

:::beginner
აგრეგატული ფუნქცია `OVER`-თან ერთად window ფუნქცია ხდება. ცარიელი ფრჩხილებით ფანჯარა მთელი შედეგია:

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

`PARTITION BY` სტრიქონებს `GROUP BY`-ივით ჯგუფებად ყოფს, მაგრამ არც ერთი სტრიქონი არ ქრება:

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

ახლა ერთი შეხედვით ჩანს, რომელი პროდუქტია თავისი კატეგორიის საშუალოზე მაღლა.
:::

:::deep

## ჩარჩოები: ზუსტად რომელი სტრიქონები {#frames}

როგორც კი `OVER`-ში `ORDER BY` ჩნდება, ფანჯარა პირველი სტრიქონიდან **მიმდინარემდე** აღწევს. ამიტომ იქცევა `sum` მზარდ ჯამად. ამ საზღვრების დაყენება თავადაც შეგიძლია. ეს არის მიმდინარე და ორი წინა შეკვეთის საშუალო:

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

ყურადღება: `ROWS`-ის გარეშე სტრიქონები, რომლებსაც `ORDER BY`-ში **ერთნაირი** მნიშვნელობა აქვს, ერთ ნაბიჯად ითვლება (`RANGE`). ერთსა და იმავე დღეს გაკეთებული ორი შეკვეთა ორივეს შემდეგ მიღებულ ჯამს აჩვენებდა.

## როდის ითვლება ფანჯრები {#processing}

Window ფუნქციები `WHERE`-ის, `GROUP BY`-სა და `HAVING`-ის შემდეგ მოდის, მაგრამ მოთხოვნის `ORDER BY`-მდე. ამას ორი შედეგი აქვს:

- ისინი მხოლოდ იმ სტრიქონებს ხედავს, რომლებიც `WHERE`-მა დატოვა.
- მათი `WHERE`-ში გამოყენება შეუძლებელია. ადგილის მიხედვით გასაფილტრად გარშემო CTE ან ქვემოთხოვნა გჭირდება.

## ფანჯარა სახელით {#named-window}

თუ რამდენიმე ფუნქცია ერთსა და იმავე ფანჯარას იყენებს, მიეცი მას სახელი:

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

## რანჟირება {#ranking}

სტრიქონებს სამი ფუნქცია ნომრავს. ისინი მხოლოდ მაშინ განსხვავდება, როცა ორი მნიშვნელობა ტოლია:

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

- `row_number` უბრალოდ ითვლის. ტოლებს შორის ვინ იქნება პირველი, შემთხვევაზეა დამოკიდებული, თუ მეორე სვეტს არ დაამატებ.
- `rank` ტოლ ადგილებს იძლევა და შემდეგ ნომერს გამოტოვებს, როგორც სპორტში: 1, 2, 2, 4.
- `dense_rank` ნომერს არ გამოტოვებს: 1, 2, 2, 3.

`VALUES` ადგილზევე პატარა ცხრილს ქმნის, რაც სცდელად მოსახერხებელია.

## პირველები ყოველ ჯგუფში {#top-n}

კითხვას „ყოველი კატეგორიის ორი უძვირესი პროდუქტი“ `LIMIT`-ით ვერ უპასუხებ, რადგან ის მთელ შედეგს ეხება. რეცეპტი ასეთია: დანომრე ყოველი ჯგუფის შიგნით, შემდეგ გარეთ გაფილტრე:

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

ეს ნიმუში ისევ და ისევ დაგჭირდება: ყოველი მომხმარებლის ბოლო შეკვეთა, ყოველი ჩატის უახლესი შეტყობინება.

## მზარდი ჯამები და წინა სტრიქონი {#running}

`ORDER BY` `OVER`-ში მზარდ ჯამს ქმნის. `lag` მნიშვნელობას წინა სტრიქონიდან იღებს, `lead` კი შემდეგიდან:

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

პირველ თვეს წინამორბედი არ ჰყავს, ამიტომ `lag` იქ `NULL`-ს აბრუნებს.

:::note[თუ JavaScript იცი]
- `sum(x) OVER (ORDER BY day)` ცვლის ციკლს ცვლადით, რომელიც მუდმივად კრებს.
- `lag(x)` შეესაბამება `rows[i - 1]?.x`-ს.
- `row_number()` 1-ით იწყებს და არა 0-ით.
:::

## ნამდვილ პროგრამაში {#uses}

ანგარიში ხშირად წილებს აჩვენებს. საერთო ჯამი ყოველი სტრიქონის გვერდით დგას, ამიტომ ერთი გაყოფა საკმარისია:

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

`sum(sum(...)) OVER ()` უცნაურად გამოიყურება, მაგრამ შიგნიდან ადვილად იკითხება: შიდა `sum` `GROUP BY`-ს ეკუთვნის და პროდუქტის შემოსავალს იძლევა. გარე ამ შემოსავლებს ყველა სტრიქონზე კრებს.

## ხშირი შეცდომები {#mistakes}

:::mistake[Window ფუნქცია WHERE-ში]
`WHERE rank() OVER (...) = 1` შეცდომაა. ამ დროს ფანჯრები ჯერ არ არის გამოთვლილი. ჩასვი მოთხოვნა CTE-ში და გარეთ გაფილტრე.
:::

:::mistake[ორი ORDER BY-ის არევა]
`ORDER BY` `OVER`-ში წყვეტს, როგორ მიდის გამოთვლა. ის შედეგის თანმიმდევრობას **არ** იძლევა გარანტიით. ამისთვის მოთხოვნის ბოლოშიც გჭირდება ერთი.
:::

:::mistake[row_number ცალსახა თანმიმდევრობის გარეშე]
თუ ორ სტრიქონს ერთნაირი ფასი აქვს, `row_number`-მა ყოველ ჯერზე შეიძლება სხვა აირჩიოს. დაამატე უნიკალური სვეტი: `ORDER BY price DESC, id`.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-rank-in-category"}

::exercise{slug="sql-choose-ranking"}

::exercise{slug="sql-fix-window-filter"}

::exercise{slug="sql-last-order"}

::exercise{slug="sql-stock-share"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
