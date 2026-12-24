---
title: დათვლა და დაჯგუფება
summary: აქციე ბევრი სტრიქონი რამდენიმე რიცხვად. დათვლი, შეკრებ და საშუალოს გამოითვლი, შექმნი ჯგუფებს GROUP BY-ით და მთელ ჯგუფებს HAVING-ით გაფილტრავ.
objectives:
  - count, sum, avg, min და max-ის გამოყენება
  - ჯგუფების შექმნა GROUP BY-ით
  - ჯგუფების გაფილტვრა HAVING-ით
  - როგორ იქცევა გამოტოვებული მნიშვნელობები შეჯამებისას
---

## რატომ ჯგუფები {#why}

„რამდენი შეკვეთა იყო თითო თვეში?“ „რომელ კატეგორიას მოაქვს ყველაზე მეტი?“ პასუხად ცალკეული სტრიქონების ნახვა არავის სურს. **აგრეგატული ფუნქციები** ბევრი სტრიქონიდან ერთ რიცხვს აკეთებს, `GROUP BY` კი ამას თითოეული ჯგუფისთვის ცალკე ასრულებს. თითქმის ყველა ანგარიში და დიაგრამა ამას ეყრდნობა.

:::beginner
ჯგუფების გარეშე აგრეგატული ფუნქცია მთელ შედეგს ერთ სტრიქონად აჯამებს:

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

`GROUP BY` სტრიქონებს ჯერ გროვებად ანაწილებს. შემდეგ ყოველი გროვა შედეგში საკუთარ სტრიქონს იღებს:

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

ასე წაიკითხე: „ყოველი სტატუსისთვის: სტატუსი და შეკვეთების რაოდენობა“.
:::

:::deep

## რომელი სვეტებია დაშვებული {#allowed-columns}

`GROUP BY status`-ის შემდეგ ყოველ სტატუსს ერთი სტრიქონი აქვს. სვეტს `id` ჯგუფში ბევრი მნიშვნელობა აქვს და SQL არ გამოიცნობს, რომელს გულისხმობ:

```sql runnable
SELECT status, id, count(*)  -- error
FROM orders
GROUP BY status;
```

`SELECT`-ში მხოლოდ `GROUP BY`-ის სვეტები და აგრეგატული ფუნქციები შეიძლება იყოს. ერთი გამონაკლისი არსებობს: თუ ცხრილის primary key-თი აჯგუფებ, მისი ყველა სვეტი დაშვებულია, რადგან მაშინ ისინი ერთმნიშვნელოვანია.

## შესრულების თანმიმდევრობა {#order}

სრული თანმიმდევრობაა: `FROM`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, `LIMIT`. ეს ბევრ რამეს ხსნის:

- `WHERE` ვერ გამოიყენებს `count(*)`-ს: ამ დროს ჯგუფები ჯერ არ არსებობს.
- `HAVING`-ს შეუძლია, რადგან ის დაჯგუფების შემდეგ მოდის.
- `ORDER BY` `SELECT`-ის ახალ სახელებს იცნობს, `WHERE` კი არა.

## რამდენიმე შეჯამება ერთდროულად {#filter}

`FILTER` აგრეგატულ ფუნქციას საკუთარ პირობას აძლევს. ასე ერთი მოთხოვნა რამდენიმე კითხვას პასუხობს:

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

## სწორად დათვლა {#count}

დათვლის სამი გზა არსებობს და ისინი სხვადასხვა რამეს ნიშნავს:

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

- `count(*)` სტრიქონებს ითვლის.
- `count(city)` ითვლის სტრიქონებს, რომლებშიც `city` `NULL` არ არის.
- `count(DISTINCT city)` განსხვავებულ მნიშვნელობებს ითვლის.

`sum`, `avg`, `min` და `max`-იც გამოტოვებს `NULL`-ს. 10-ის, 20-ისა და `NULL`-ის საშუალო 15-ია და არა 10.

## დაჯგუფება გამოთვლილი მნიშვნელობით {#expressions}

დაჯგუფება ნებისმიერი გამოსახულებით შეიძლება. `date_trunc` თარიღს თვემდე ჭრის, `to_char` კი ტექსტად აქცევს:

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

ორი სვეტის შემთხვევაში ყოველ არსებულ კომბინაციას ერთი ჯგუფი აქვს:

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

## ჯგუფების გაფილტვრა {#having}

`WHERE` სტრიქონებს დაჯგუფებამდე ირჩევს, `HAVING` კი ჯგუფებს მის **შემდეგ**:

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

ჯერ გაყიდული პროდუქტები იშლება. შემდეგ იქმნება ჯგუფები და რჩება მხოლოდ ისინი, რომლებშიც მინიმუმ ორი პროდუქტია.

:::note[თუ JavaScript იცი]
- `GROUP BY` აგრეგატულ ფუნქციასთან ერთად შეესაბამება `Object.groupBy`-ს, რომელსაც ყოველი ჯგუფისთვის `reduce` მოჰყვება.
- `WHERE` არის `filter` მანამდე, `HAVING` კი `filter` მის შემდეგ.
- `sum` სტრიქონების გარეშე `NULL`-ია და არა 0. დაგეხმარება `coalesce(sum(price), 0)`.
:::

## ნამდვილ პროგრამაში {#uses}

მაღაზიის მთავარი პანელი ყოველი შეკვეთის ღირებულებას აჩვენებს. `order_items`-ში ყოველ სტრიქონს რაოდენობა და ფასი აქვს:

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

ბაზა ყველა სტრიქონს კითხულობს, მაგრამ მხოლოდ ოთხს აგზავნის. მილიონი შეკვეთის შემთხვევაში ეს მილიწამებსა და წუთებს შორის განსხვავებაა.

## ხშირი შეცდომები {#mistakes}

:::mistake[აგრეგატული ფუნქცია WHERE-ში]
`WHERE count(*) > 2` შეცდომაა, რადგან ამ დროს ჯგუფები ჯერ არ არსებობს. პირობები ჯგუფებზე `HAVING`-ში იწერება.
:::

:::mistake[სტრიქონების პირობა HAVING-ში]
`HAVING category_id = 1` მუშაობს, მაგრამ ბაზა ჯერ ყველა ჯგუფს ითვლის და შემდეგ უმეტესობას ყრის. თუ პირობა ცალკეულ სტრიქონებს ეხება, `WHERE` უფრო სწრაფი და გასაგებია.
:::

:::mistake[საშუალოების საშუალო]
სამი კატეგორიის საშუალოების საშუალო ყველა პროდუქტის საშუალო არ არის: პატარა კატეგორიები ისეთივე წონას მიიღებდა, როგორსაც დიდები. ის სტრიქონებიდან გამოითვალე.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-customers-per-city"}

::exercise{slug="sql-fill-having"}

::exercise{slug="sql-fix-group-filter"}

::exercise{slug="sql-monthly-report"}

::exercise{slug="sql-bestsellers"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
