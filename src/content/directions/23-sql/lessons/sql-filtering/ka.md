---
title: სტრიქონების გაფილტვრა
summary: მიიღე მხოლოდ საჭირო სტრიქონები. გააერთიანებ პირობებს, მოძებნი ტექსტებსა და თარიღებში და გაიგებ, რატომ აქვს გამოტოვებულ მნიშვნელობებს საკუთარი წესები.
objectives:
  - სტრიქონების არჩევა WHERE-ით
  - პირობების გაერთიანება AND, OR, NOT, IN და BETWEEN-ით
  - ტექსტში ძებნა LIKE-ითა და ILIKE-ით
  - გამოტოვებულ მნიშვნელობებთან მუშაობა IS NULL-ითა და coalesce-ით
---

## რატომ ფილტრები {#why}

შეკვეთების ცხრილს შეიძლება მილიონობით სტრიქონი ჰქონდეს, გვერდი კი მათგან ათს აჩვენებს. საჭიროებს `WHERE` ირჩევს, თანაც პირდაპირ ბაზაში. ყველაფრის ჩატვირთვა და შენს პროგრამაში გაფილტვრა ათასჯერ ნელი იქნებოდა.

:::beginner
`WHERE` `FROM`-ის შემდეგ დგას და პირობას შეიცავს. შედეგში მხოლოდ ის სტრიქონები ხვდება, რომლებისთვისაც პირობა ჭეშმარიტია:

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

შედარებებია `=`, `<>` (არ უდრის), `<`, `<=`, `>` და `>=`. მიაქციე ყურადღება: „უდრის“ ერთი `=`-ით იწერება.

ტექსტი ზუსტად დარდება, დიდი და პატარა ასოების ჩათვლით:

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

ორი პირობა ერთიანდება `AND`-ით (ორივე ჭეშმარიტი უნდა იყოს) ან `OR`-ით (ერთი საკმარისია):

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

## ორის ნაცვლად სამი პასუხი {#three-valued-logic}

SQL-ში პირობა შეიძლება იყოს ჭეშმარიტი, მცდარი ან **უცნობი**. როგორც კი შედარებაში `NULL` მონაწილეობს, პასუხი უცნობია, რადგან მნიშვნელობა არავინ იცის:

```sql runnable
SELECT 1 = 1 AS a, 1 = 2 AS b, 1 = NULL AS c, NULL = NULL AS d;
```

```text title="result"
a    | b     | c    | d
-----+-------+------+-----
true | false | NULL | NULL
(1 row)
```

`WHERE` მხოლოდ იმ სტრიქონებს ტოვებს, რომლებისთვისაც პირობა **ჭეშმარიტია**. „უცნობი“ საკმარისი არ არის. ამიტომ სტრიქონი `NULL`-ით შეიძლება გაქრეს როგორც `city = 'Tbilisi'`-დან, ისე `city <> 'Tbilisi'`-დან.

## NOT IN და NULL {#not-in}

`x NOT IN (1, 2, NULL)` ნიშნავს `x <> 1 AND x <> 2 AND x <> NULL`. ბოლო ნაწილი ყოველთვის უცნობია, ამიტომ მთელი პირობა არასდროს არის ჭეშმარიტი:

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

არც ერთი სტრიქონი, თუმცა პროდუქტი ათია. ეს ხაფანგი უფრო მაშინ ჩნდება, როცა სია სხვა მოთხოვნიდან მოდის.

## ჯერ AND, შემდეგ OR {#precedence}

`AND` უფრო მტკიცედ აკავშირებს, ვიდრე `OR`, ისევე როგორც გამრავლება შეკრებასთან შედარებით. `a OR b AND c` ნიშნავს `a OR (b AND c)`-ს. როგორც კი ორივე გვხვდება, ფრჩხილები გამოიყენე. მაშინ ამაზე ფიქრი არავის დასჭირდება.
:::

## სიები და შუალედები {#lists-and-ranges}

`IN` ამოწმებს, არის თუ არა მნიშვნელობა სიაში. `BETWEEN` შუალედს ამოწმებს და ორივე ბოლო მას ეკუთვნის:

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

## ძებნა ტექსტში {#like}

`LIKE`-ის შაბლონში `%` სიმბოლოების ნებისმიერ რაოდენობას ნიშნავს, `_` კი ზუსტად ერთს. `ILIKE` დიდ და პატარა ასოებს არ ანსხვავებს. ის მხოლოდ PostgreSQL-ში არსებობს:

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

`NOT` პირობას აბრუნებს: `NOT LIKE`, `NOT IN`, `NOT BETWEEN`.

## თარიღები {#dates}

თარიღი ტექსტად იწერება, ფორმით წელი-თვე-დღე, და რიცხვივით შეიძლება შედარდეს. თვისთვის ყველაზე საიმედო ნახევრად ღია შუალედია: პირველი დღიდან შემდეგი თვის პირველ დღემდე, მის ჩაუთვლელად:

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

არ გჭირდება იცოდე, რამდენი დღეა თებერვალში. ხოლო თუ სვეტი დროსაც შეიცავს, ბოლო დღე მაინც სრულია.

## გამოტოვებული მნიშვნელობები {#null}

`NULL` ნიშნავს, რომ მნიშვნელობა უცნობია ან არ არსებობს. ის არც 0-ია და არც ცარიელი ტექსტი. მას `IS NULL`-ით პოულობ და არასდროს `= NULL`-ით:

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

- `coalesce(a, b)` აბრუნებს პირველ მნიშვნელობას, რომელიც `NULL` არ არის.
- `IS DISTINCT FROM` `<>`-ივით ადარებს, მაგრამ `NULL`-ს ჩვეულებრივ მნიშვნელობად თვლის. `<>`-ით Sandro აქ არ გამოჩნდებოდა.

:::note[თუ JavaScript იცი]
- `WHERE` შეესაბამება `filter`-ს.
- `coalesce(city, 'unknown')` შეესაბამება `city ?? 'unknown'`-ს.
- `NULL = NULL` ჭეშმარიტი არ არის, განსხვავებით `null === null`-ისგან. ის უფრო `NaN`-ს ჰგავს.
:::

## ნამდვილ პროგრამაში {#uses}

მაღაზიის საძიებო გვერდი რამდენიმე ფილტრს აერთიანებს. ყველაფერი, რასაც ვიზიტორი წერს, მოთხოვნამდე **პარამეტრად** (`$1`, `$2`) მიდის და არასდროს პროგრამის მიერ შეწებებულ ტექსტად. სხვაგვარად ვიზიტორს მოთხოვნაში SQL-ის შეპარება შეეძლებოდა. ამ შეტევას **SQL injection** ჰქვია:

```js
const { rows } = await db.query(
  `SELECT id, name, price
   FROM products
   WHERE name ILIKE '%' || $1 || '%' AND price <= $2
   ORDER BY price, id`,
  [search, maxPrice],
);
```

## ხშირი შეცდომები {#mistakes}

:::mistake[= NULL]
`WHERE city = NULL` ვერაფერს პოულობს და შეცდომის შეტყობინებაც არ არის. დაწერე `IS NULL`.
:::

:::mistake[OR ფრჩხილების გარეშე]
`WHERE city = 'Tbilisi' OR city = 'Batumi' AND email IS NULL` თბილისელებს ელფოსტის მისამართით **მაინც** აბრუნებს. გამოიყენე ფრჩხილები ან `IN`.
:::

:::mistake[BETWEEN დროისთვის]
თუ სვეტი დროს შეიცავს, `BETWEEN '2026-02-01' AND '2026-02-28'` შუაღამის შემდეგ მთელ ბოლო დღეს კარგავს. გამოიყენე `>=` და `<`.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-available-tea"}

::exercise{slug="sql-choose-null-conditions"}

::exercise{slug="sql-fix-or-condition"}

::exercise{slug="sql-march-orders"}

::exercise{slug="sql-contact-list"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
