---
title: ქვემოთხოვნები და WITH
summary: ზოგ კითხვას შუალედური პასუხი სჭირდება. მოთხოვნებს მოთხოვნებში ჩასვამ, შეამოწმებ, არსებობს თუ არა სტრიქონი, და გრძელ მოთხოვნებს სახელიან ნაბიჯებად დაყოფ.
objectives:
  - მოთხოვნის შედეგის გამოყენება მნიშვნელობად, სიად ან ცხრილად
  - არსებობის შემოწმება EXISTS-ითა და NOT EXISTS-ით
  - მოთხოვნების ნაბიჯებად დაყოფა WITH-ით
  - ხეების გავლა რეკურსიული მოთხოვნით
---

## რატომ მოთხოვნა მოთხოვნაში {#why}

„რომელი პროდუქტი ღირს საშუალოზე მეტი?“ აქ ჯერ საშუალო გჭირდება და მხოლოდ შემდეგ შეძლებ შედარებას. შეგიძლია ორი მოთხოვნა გაგზავნო და რიცხვი ხელით გადაიტანო. უკეთესია, ერთი მეორეში ჩასვა. მაშინ ბაზა მთელ კითხვას ხედავს და ყოველთვის მიმდინარე რიცხვებით ითვლის.

:::beginner
მოთხოვნა ფრჩხილებში **ქვემოთხოვნაა**. თუ ის ზუსტად ერთ მნიშვნელობას აბრუნებს, ყველგან შეიძლება იდგეს, სადაც მნიშვნელობა დგას:

```sql title="scalar.sql" runnable
SELECT name, price
FROM products
WHERE price > (SELECT avg(price) FROM products)
ORDER BY price;
```

```text title="result"
name           | price
---------------+------
Honey          | 15.00
Filter Coffee  | 18.50
Decaf Coffee   | 19.90
Espresso Beans | 24.00
(4 rows)
```

თუ ის ერთ სვეტს რამდენიმე სტრიქონით აბრუნებს, `IN`-თან ერთად სიასავით გამოიყენე:

```sql title="in-list.sql" runnable
SELECT name
FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE status = 'shipped');
```

```text title="result"
name
-----------------
Luka Kapanadze
Mariam Gelashvili
(2 rows)
```

რჩევა: ჯერ შიდა მოთხოვნა დაწერე და გაუშვი. როცა ის სწორია, გარე მოთხოვნა მის გარშემო ააწყვე.
:::

:::deep

## ქვემოთხოვნები, რომლებიც გარეთ იყურება {#correlated}

ქვემოთხოვნას გარე მოთხოვნის სვეტების გამოყენება შეუძლია. თეორიულად ის მაშინ ყოველი სტრიქონისთვის ერთხელ სრულდება. ასეთს **კორელირებული** ქვემოთხოვნა ჰქვია:

```sql runnable
SELECT p.name, p.price
FROM products AS p
WHERE p.price = (
  SELECT max(other.price)
  FROM products AS other
  WHERE other.category_id = p.category_id
);
```

```text title="result"
name           | price
---------------+------
Mountain Tea   |  9.80
Espresso Beans | 24.00
Honey          | 15.00
(3 rows)
```

„უძვირესი პროდუქტი **თავის** კატეგორიაში“. ღია ბარათი აკლია: მისი კატეგორია `NULL`-ია, `NULL`-თან შედარება კი არასდროს არის ჭეშმარიტი.

## ანელებს თუ არა WITH მოთხოვნას? {#cte-performance}

თუ სახელიანი ნაბიჯი მხოლოდ ერთხელ გამოიყენება, PostgreSQL მას მთავარ მოთხოვნაში სვამს და ყველაფერს ერთად აოპტიმიზებს. თუ რამდენჯერმე გამოიყენება, ერთხელ ითვლის და იმახსოვრებს. `MATERIALIZED`-ითა და `NOT MATERIALIZED`-ით ამის გადაწყვეტა თავადაც შეგიძლია. ამიტომ წაკითხვადობის გაუმჯობესება `WITH`-ით არაფერი ღირს.

## ხეები რეკურსიული მოთხოვნით {#recursive}

Tamar Irakli-ს ხელმძღვანელია, ის კი Levan-ის. წინასწარ არავინ იცის, რამდენი დონეა, ამიტომ join-ების მუდმივი რაოდენობა არ გვიშველის. `WITH RECURSIVE` რამდენიმე სტრიქონით იწყებს და ნაბიჯს იმეორებს, სანამ ახალი რამე მოდის:

```sql title="recursive.sql" runnable
WITH RECURSIVE team AS (
  SELECT id, name, 1 AS level
  FROM employees
  WHERE manager_id IS NULL

  UNION ALL

  SELECT e.id, e.name, team.level + 1
  FROM employees AS e
  JOIN team ON e.manager_id = team.id
)
SELECT level, name
FROM team
ORDER BY level, name;
```

```text title="result"
level | name
------+-------
    1 | Tamar
    2 | Irakli
    2 | Keti
    3 | Levan
    3 | Salome
    3 | Zura
(6 rows)
```

პირველი ნაწილი დირექტორს პოულობს. მეორე ნაწილი ყველას პოულობს, ვისი ხელმძღვანელიც წინა რაუნდში მოიძებნა. ასევე მუშაობს საქაღალდეები, კომენტარები პასუხებით და კატეგორიები ქვეკატეგორიებით.
:::

## არსებობს თუ არა? {#exists}

`EXISTS` ჭეშმარიტია, როგორც კი ქვემოთხოვნა ერთ სტრიქონს მაინც იპოვის. ასე ბუნებრივად ისმება კითხვა „აქვს თუ არა ერთი მაინც“:

```sql title="exists.sql" runnable
SELECT c.name
FROM customers AS c
WHERE EXISTS (
  SELECT 1
  FROM orders AS o
  WHERE o.customer_id = c.id AND o.status = 'delivered'
)
ORDER BY c.name;
```

```text title="result"
name
-----------------
Ana Lomidze
Giorgi Maisuradze
Luka Kapanadze
Nino Beridze
(4 rows)
```

Nino-ს სამი მიწოდებული შეკვეთა აქვს, მაგრამ მხოლოდ ერთხელ ჩანს. Join-ით ის სამჯერ გამოჩნდებოდა. რა წერია შიდა `SELECT`-ში, მნიშვნელობა არ აქვს, ამიტომ ხშირად `1`-ს წერენ.

`NOT EXISTS` საპირისპიროს კითხულობს. `NOT IN`-ისგან განსხვავებით, მას `NULL`-თან პრობლემა არ აქვს:

```sql title="not-exists.sql" runnable
SELECT e.name
FROM employees AS e
WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.employee_id = e.id)
ORDER BY e.name;
```

```text title="result"
name
------
Irakli
Keti
Tamar
Zura
(4 rows)
```

`e.id NOT IN (SELECT employee_id FROM orders)`-ით შედეგი ცარიელი იქნებოდა, რადგან ონლაინ შეკვეთებისთვის `employee_id` `NULL`-ია.

## ნაბიჯები სახელით {#with}

`WITH` მოთხოვნას სახელს აძლევს, მთავარი მოთხოვნა კი მას ცხრილივით იყენებს. ასეთ ნაბიჯს **CTE** (common table expression) ჰქვია. ის რეცეპტივით, ზემოდან ქვემოთ იკითხება:

```sql title="with.sql" runnable
WITH order_totals AS (
  SELECT order_id, sum(quantity * price) AS total
  FROM order_items
  GROUP BY order_id
)
SELECT o.id, o.status, t.total
FROM orders AS o
JOIN order_totals AS t ON t.order_id = o.id
WHERE t.total > (SELECT avg(total) FROM order_totals)
ORDER BY t.total DESC;
```

```text title="result"
id | status    | total
---+-----------+------
 6 | delivered | 44.00
 5 | delivered | 36.00
 1 | delivered | 33.00
 3 | delivered | 32.00
 8 | shipped   | 30.00
(5 rows)
```

`order_totals` აქ ორჯერ გამოიყენება. რამდენიმე ნაბიჯი მძიმით გამოიყოფა და ყოველ მათგანს წინების გამოყენება შეუძლია.

:::note[თუ JavaScript იცი]
- CTE შუალედური შედეგის `const`-ს ჰგავს. ის მხოლოდ ამ ერთ მოთხოვნაში არსებობს.
- `EXISTS` შეესაბამება `some`-ს, `NOT EXISTS` კი `!list.some(...)`-ს.
- `IN (SELECT ...)` შეესაბამება `set.has(id)`-ს.
:::

## ნამდვილ პროგრამაში {#uses}

„შეკვეთის საშუალო ღირებულება ქალაქების მიხედვით“ ორ ნაბიჯს საჭიროებს: ჯერ ყოველი შეკვეთის ღირებულებას, შემდეგ საშუალოს. საშუალო პირდაპირ `order_items`-ზე **პოზიციების** საშუალო იქნებოდა:

```sql title="city-average.sql" runnable
WITH order_totals AS (
  SELECT o.id, o.customer_id, sum(i.quantity * i.price) AS total
  FROM orders AS o
  JOIN order_items AS i ON i.order_id = o.id
  WHERE o.status <> 'cancelled'
  GROUP BY o.id
)
SELECT
  coalesce(c.city, 'unknown') AS city,
  count(*) AS orders,
  round(avg(t.total), 2) AS average
FROM order_totals AS t
JOIN customers AS c ON c.id = t.customer_id
GROUP BY c.city
ORDER BY average DESC;
```

```text title="result"
city    | orders | average
--------+--------+--------
Kutaisi |      1 |   44.00
Tbilisi |      5 |   29.40
Batumi  |      2 |   24.95
unknown |      1 |    7.00
(4 rows)
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ერთზე მეტი სტრიქონი მნიშვნელობად]
`WHERE price = (SELECT price FROM products WHERE category_id = 1)` მთავრდება შეცდომით `more than one row returned by a subquery used as an expression`. გამოიყენე `IN` ან აგრეგატული ფუნქცია, რომელიც ზუსტად ერთ მნიშვნელობას აბრუნებს.
:::

:::mistake[NOT IN გამოტოვებული მნიშვნელობებით]
თუ ქვემოთხოვნა ერთ `NULL`-ს მაინც აბრუნებს, `NOT IN` საერთოდ ვერაფერს პოულობს, თანაც შეცდომის გარეშე. მიეჩვიე `NOT EXISTS`-ის წერას.
:::

:::mistake[რეკურსია დასასრულის გარეშე]
თუ სტრიქონები წრეზე მიუთითებს ერთმანეთზე, `UNION ALL` არასდროს ჩერდება. `UNION ALL`-ის ნაცვლად `UNION` უკვე ნაცნობ სტრიქონებს შლის და წრეს ასრულებს, თუ `level`-ის მსგავსი მთვლელი ყოველ სტრიქონს განსხვავებულს არ ხდის.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-above-average"}

::exercise{slug="sql-fill-exists"}

::exercise{slug="sql-fix-not-in"}

::exercise{slug="sql-best-customers"}

::exercise{slug="sql-whole-team"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
