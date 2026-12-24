---
title: ცხრილების დაკავშირება join-ით
summary: მონაცემები რამდენიმე ცხრილშია განაწილებული და join მათ ისევ აერთიანებს. დააკავშირებ ცხრილებს გასაღებებით, შეინარჩუნებ სტრიქონებს წყვილის გარეშე და ორჯერ დათვლას აირიდებ.
objectives:
  - ცხრილების დაკავშირება JOIN-ითა და ON-ით
  - უწყვილო სტრიქონების შენარჩუნება LEFT JOIN-ით
  - ორზე მეტი ცხრილის და ცხრილის საკუთარ თავთან დაკავშირება
  - დაკავშირებული ცხრილების დაჯგუფება ორჯერ დათვლის გარეშე
---

## რატომ რამდენიმე ცხრილი {#why}

შეკვეთას მომხმარებლის სახელი და ქალაქი პირდაპირ შეიძლებოდა შეეცვა. მაგრამ თუ ნინო სხვა ქალაქში გადავა, მისი ყველა შეკვეთა შესაცვლელი გახდება, და ერთი დავიწყებული სტრიქონიც კი მონაცემებს ერთმანეთთან წინააღმდეგობაში მოიყვანს. ამიტომ ყოველი ფაქტი **ერთხელ** ინახება: ქალაქი მომხმარებელთან, შეკვეთაში კი მხოლოდ მომხმარებლის ნომერი. როცა კითხვას სვამ, **join** ორივეს ისევ აერთიანებს.

:::beginner
`orders`-ში სვეტი `customer_id` მომხმარებლის `id`-ს შეიცავს. `JOIN` ორივე ცხრილს აკავშირებს, `ON` კი ამბობს, რომელი სტრიქონებია ერთმანეთის წყვილი:

```sql title="join.sql" runnable
SELECT orders.id, orders.ordered_on, customers.name
FROM orders
JOIN customers ON customers.id = orders.customer_id
WHERE orders.status = 'shipped';
```

```text title="result"
id | ordered_on | name
---+------------+------------------
 9 | 2026-03-21 | Luka Kapanadze
 8 | 2026-03-15 | Mariam Gelashvili
(2 rows)
```

სვეტი `id` ორივე ცხრილშია. ამიტომ მის წინ ცხრილის სახელი დაწერე. მოკლე სახელები, ეგრეთ წოდებული **alias**-ები, წერას გიმარტივებს:

```sql title="aliases.sql" runnable
SELECT p.name AS product, c.name AS category
FROM products AS p
JOIN categories AS c ON c.id = p.category_id
WHERE p.price > 15;
```

```text title="result"
product        | category
---------------+---------
Espresso Beans | Coffee
Filter Coffee  | Coffee
Decaf Coffee   | Coffee
(3 rows)
```
:::

:::deep

## რა არის join სინამდვილეში {#cross-join}

თეორიულად join ჯერ ორივე ცხრილის სტრიქონების **ყველა** წყვილს ქმნის. შემდეგ რჩება მხოლოდ ის წყვილები, რომლებისთვისაც `ON`-ის პირობა ჭეშმარიტია. პირობის გარეშე ყველა რჩება. სწორედ ამას აკეთებს `CROSS JOIN`:

```sql runnable
SELECT count(*) AS pairs
FROM orders CROSS JOIN customers;
```

```text title="result"
pairs
-----
   70
(1 row)
```

10 შეკვეთა გამრავლებული 7 მომხმარებელზე 70 წყვილია. აქ ჩანს, რა ხდება, თუ პირობა დაგავიწყდება: ასი ათასი შეკვეთითა და ათი ათასი მომხმარებლით მილიარდი გამოვიდოდა.

სინამდვილეში ყველა წყვილს არც ერთი ბაზა არ ქმნის. დიდი ცხრილებისთვის ის აგებს hash table-ს, JavaScript-ის `Map`-ის მსგავსად, ან ინდექსს იყენებს.

## ON თუ WHERE? {#on-or-where}

Inner join-ისთვის მნიშვნელობა არ აქვს, სად დგას პირობა. `LEFT JOIN`-ისთვის აქვს. `ON` წყვეტს, ვინ არის წყვილი. `WHERE` მზა შედეგს ფილტრავს და უწყვილო სტრიქონებსაც შლის:

```sql runnable
SELECT c.name, o.id AS order_id
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id AND o.status = 'shipped'
WHERE c.city = 'Batumi';
```

```text title="result"
name              | order_id
------------------+---------
Luka Kapanadze    |        9
Eka Kvaratskhelia |     NULL
(2 rows)
```

`o.status = 'shipped'` რომ `WHERE`-ში იდგეს, Eka აღარ გამოჩნდებოდა, რადგან მისი `status` `NULL`-ია.

## სტრიქონები წყვილის გარეშე {#anti-join}

„რომელ მომხმარებელს არასდროს შეუკვეთავს?“ `LEFT JOIN` `IS NULL`-თან ერთად ზუსტად იმ სტრიქონებს პოულობს, რომლებმაც წყვილი ვერ იპოვა. ამას **anti join** ჰქვია:

```sql runnable
SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
WHERE o.id IS NULL;
```

```text title="result"
name
-----------------
Eka Kvaratskhelia
(1 row)
```
:::

## უწყვილო სტრიქონების შენარჩუნება {#left-join}

ჩვეულებრივი join (`INNER JOIN`) მხოლოდ იმ სტრიქონებს აჩვენებს, რომლებსაც წყვილი აქვს. ღია ბარათს კატეგორია არ აქვს, ამიტომ ის გაქრებოდა. `LEFT JOIN` მარცხენა ცხრილის ყველა სტრიქონს ტოვებს, დანარჩენს კი `NULL`-ით ავსებს:

```sql title="left-join.sql" runnable
SELECT p.name AS product, c.name AS category
FROM products AS p
LEFT JOIN categories AS c ON c.id = p.category_id
WHERE p.stock >= 60
ORDER BY p.id;
```

```text title="result"
product     | category
------------+---------
Black Tea   | Tea
Churchkhela | Sweets
Postcard    | NULL
(3 rows)
```

| Join | სტრიქონები შედეგში |
| --- | --- |
| `JOIN` | მხოლოდ წყვილები |
| `LEFT JOIN` | მარცხენა ცხრილის ყველა სტრიქონი, წყვილით ან `NULL`-ით |
| `RIGHT JOIN` | იგივე მარჯვენა ცხრილისთვის |
| `FULL JOIN` | ორივე ცხრილის ყველა სტრიქონი |

პრაქტიკაში `JOIN` და `LEFT JOIN` თითქმის ყოველთვის საკმარისია.

## რამდენიმე ცხრილი {#several}

პროდუქტი ბევრ შეკვეთაში შეიძლება იყოს, შეკვეთა კი ბევრ პროდუქტს შეიცავდეს. ასეთ **many-to-many** კავშირს შუალედური ცხრილი სჭირდება, აქ `order_items`. Join-ები ერთმანეთის მიყოლებით იწერება:

```sql title="three-tables.sql" runnable
SELECT o.id, c.name AS customer, p.name AS product, i.quantity
FROM orders AS o
JOIN customers AS c ON c.id = o.customer_id
JOIN order_items AS i ON i.order_id = o.id
JOIN products AS p ON p.id = i.product_id
WHERE o.ordered_on < '2026-02-01'
ORDER BY o.id, p.name;
```

```text title="result"
id | customer       | product        | quantity
---+----------------+----------------+---------
 1 | Nino Beridze   | Black Tea      |        2
 1 | Nino Beridze   | Churchkhela    |        3
 2 | Luka Kapanadze | Espresso Beans |        1
(3 rows)
```

## ცხრილი საკუთარ თავთან {#self-join}

`employees`-ში `manager_id` იმავე ცხრილის სხვა სტრიქონზე მიუთითებს. ორი alias-ით ერთი ცხრილი ორ როლს ასრულებს:

```sql title="self-join.sql" runnable
SELECT e.name AS employee, m.name AS manager
FROM employees AS e
LEFT JOIN employees AS m ON m.id = e.manager_id
ORDER BY e.id;
```

```text title="result"
employee | manager
---------+--------
Tamar    | NULL
Irakli   | Tamar
Keti     | Tamar
Levan    | Irakli
Salome   | Irakli
Zura     | Keti
(6 rows)
```

## დაკავშირება და დაჯგუფება {#join-and-group}

Join-ის შემდეგ ჩვეულებრივად შეგიძლია დააჯგუფო. „ყველა მომხმარებელი მისი შეკვეთების რაოდენობით“ `LEFT JOIN`-სა და `count(o.id)`-ს საჭიროებს:

```sql title="orders-per-customer.sql" runnable
SELECT c.name, count(o.id) AS orders
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id
ORDER BY orders DESC, c.name;
```

```text title="result"
name              | orders
------------------+-------
Nino Beridze      |      3
Ana Lomidze       |      2
Luka Kapanadze    |      2
Giorgi Maisuradze |      1
Mariam Gelashvili |      1
Sandro Tsiklauri  |      1
Eka Kvaratskhelia |      0
(7 rows)
```

`count(*)` Eka-სთვის 1-ს აჩვენებდა: მას შედეგში ერთი სტრიქონი აქვს, უბრალოდ შეკვეთის გარეშე. `count(o.id)` `NULL`-ს არ ითვლის. დაჯგუფება `c.id`-ით და არა სახელით ერთი და იმავე სახელის ორ ადამიანს ერთმანეთისგან განასხვავებს.

:::note[თუ JavaScript იცი]
- Join ცვლის ნიმუშს `const byId = new Map(customers.map((c) => [c.id, c]))`, რომელსაც `orders.map(...)` მოჰყვება.
- თუ ციკლში ყოველი შეკვეთის მომხმარებელს ცალკე ტვირთავ, ერთის ნაცვლად ას მოთხოვნას აგზავნი. ეს არის **N+1 პრობლემა** და მას join აგვარებს.
:::

## ნამდვილ პროგრამაში {#uses}

შეკვეთის გვერდს მომხმარებელი, თანამშრომელი და ჯამი სჭირდება. თანამშრომელი შეიძლება არ იყოს, რადგან საიტიდან გაკეთებულ შეკვეთებს ის არ აქვს:

```sql title="order-page.sql" runnable
SELECT
  o.id,
  c.name AS customer,
  coalesce(e.name, 'online') AS sold_by,
  sum(i.quantity * i.price) AS total
FROM orders AS o
JOIN customers AS c ON c.id = o.customer_id
LEFT JOIN employees AS e ON e.id = o.employee_id
JOIN order_items AS i ON i.order_id = o.id
WHERE o.status = 'delivered'
GROUP BY o.id, c.name, e.name
ORDER BY o.id;
```

```text title="result"
id | customer          | sold_by | total
---+-------------------+---------+------
 1 | Nino Beridze      | Levan   | 33.00
 2 | Luka Kapanadze    | Salome  | 24.00
 3 | Nino Beridze      | online  | 32.00
 5 | Ana Lomidze       | online  | 36.00
 6 | Giorgi Maisuradze | Salome  | 44.00
 7 | Nino Beridze      | Levan   | 16.00
(6 rows)
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ორჯერ დათვლა]
`order_items`-თან join-ის შემდეგ ყოველი შეკვეთა იმდენჯერ ჩანს, რამდენი პროდუქტიც აქვს. `count(o.id)` მაშინ პოზიციებს ითვლის და არა შეკვეთებს. გამოიყენე `count(DISTINCT o.id)`.
:::

:::mistake[WHERE LEFT JOIN-ს JOIN-ად აქცევს]
მარჯვენა ცხრილის პირობა `WHERE`-ში ყველა უწყვილო სტრიქონს შლის. თუ ისინი უნდა დარჩეს, პირობა `ON`-ში იწერება.
:::

:::mistake[ორაზროვანი სვეტები]
`SELECT id FROM orders JOIN customers ...` მთავრდება შეცდომით `column reference "id" is ambiguous`. როგორც კი ორი ცხრილი მონაწილეობს, ყოველი სვეტის წინ alias დაწერე.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-products-with-category"}

::exercise{slug="sql-choose-join"}

::exercise{slug="sql-fix-missing-customers"}

::exercise{slug="sql-never-ordered"}

::exercise{slug="sql-category-revenue"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
