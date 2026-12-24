---
title: დამატება, შეცვლა და წაშლა
summary: შეცვალე მონაცემები უსიამოვნო სიურპრიზების გარეშე. დაამატებ სტრიქონებს, შეცვლი და წაშლი ზუსტად საჭიროებს და ერთ ნაბიჯში ჩასვამ ან განაახლებ.
objectives:
  - სტრიქონების დამატება INSERT-ით და მათი ნომრების დაბრუნება
  - სტრიქონების შეცვლა UPDATE-ით, მათ შორის სხვა ცხრილებიდან გამოთვლილი
  - სტრიქონების წაშლა DELETE-ით ისე, რომ სხვებს არ შეეხო
  - დამატებისა და განახლების გაერთიანება ON CONFLICT-ით
---

## რატომ არის სიფრთხილე საჭირო {#why}

არასწორი მოთხოვნა არასწორ შედეგს აჩვენებს. არასწორი ცვლილება მონაცემებს ანადგურებს და „გაუქმების“ ღილაკი არ არსებობს. `UPDATE products SET price = 10` `WHERE`-ის გარეშე **ყველა** პროდუქტს ფასს 10-ად უხდის, მილიწამებში და კითხვის გარეშე. ამ გაკვეთილში ისწავლი სამ ბრძანებას და ჩვევებს, რომლებიც დაგიცავს.

:::beginner
`INSERT` სტრიქონებს ამატებს. ჯერ სვეტები დაასახელე, შემდეგ მნიშვნელობები იმავე თანმიმდევრობით:

```sql title="insert.sql" runnable
INSERT INTO categories (name)
VALUES ('Honey products'), ('Cups');

SELECT * FROM categories ORDER BY id;
```

```text title="result"
INSERT 2
id | name
---+---------------
 1 | Tea
 2 | Coffee
 3 | Sweets
 4 | Gifts
 5 | Honey products
 6 | Cups
(6 rows)
```

`UPDATE` სტრიქონებს ცვლის. რომლებს, `WHERE` წყვეტს, გამოთვლაში კი ძველი მნიშვნელობის გამოყენება შეიძლება:

```sql title="update.sql" runnable
UPDATE products
SET price = price + 1, stock = stock - 5
WHERE id = 1;

SELECT name, price, stock FROM products WHERE id = 1;
```

```text title="result"
UPDATE 1
name      | price | stock
----------+-------+------
Green Tea |  9.50 |    35
(1 row)
```

`DELETE` მთლიან სტრიქონებს შლის:

```sql title="delete.sql" runnable
DELETE FROM order_items
WHERE order_id = 1 AND product_id = 7;
```

```text title="result"
DELETE 1
```

ბრძანების შემდეგ მდგომი რიცხვი ამბობს, რამდენ სტრიქონს შეეხო ის. ყოველთვის შეხედე: თუ 1-ს ელოდებოდი და 120-ს ხედავ, რაღაც ისე არ არის.
:::

:::deep

## Upsert: დამატება ან განახლება {#upsert}

„თუ პროდუქტი არსებობს, მარაგი გაზარდე, თუ არა, შექმენი“. ორი ბრძანების შემთხვევაში მათ შორის ვიღაც ჩაერთვებოდა. `ON CONFLICT` ამას ერთ ნაბიჯში აკეთებს. კონფლიქტის ამოსაცნობად მას `UNIQUE` ან primary key სჭირდება:

```sql title="upsert.sql" runnable
INSERT INTO products (name, category_id, price, stock)
VALUES ('Green Tea', 1, 8.90, 10), ('White Tea', 1, 14.00, 5)
ON CONFLICT (name) DO UPDATE
SET stock = products.stock + EXCLUDED.stock,
    price = EXCLUDED.price
RETURNING id, name, price, stock;
```

```text title="result"
id | name      | price | stock
---+-----------+-------+------
 1 | Green Tea |  8.90 |    50
12 | White Tea | 14.00 |     5
(2 rows)
INSERT 2
```

`EXCLUDED` ის სტრიქონია, რომლის ჩასმაც ვერ მოხერხდა, `products` კი არსებული. `ON CONFLICT DO NOTHING` გამეორებებს უბრალოდ გამოტოვებს.

White Tea-მ ნომერი 12 მიიღო და არა 11: Green Tea-ს ცდამ ერთი ნომერი დახარჯა. `id`-ში გამოტოვებული ნომრები ჩვეულებრივი და უვნებელია.

## რბილი წაშლა {#soft-delete}

ბევრი პროგრამა ნამდვილად არ შლის, არამედ `deleted_at`-ის მსგავს სვეტს ავსებს. ასე მონაცემების აღდგენა შეიძლება. ფასი: ყოველ მოთხოვნას `WHERE deleted_at IS NULL` უნდა ახსოვდეს. ამ ნაწილს view აიღებს თავის თავზე:

```sql
CREATE VIEW active_products AS
SELECT * FROM products WHERE deleted_at IS NULL;
```

## ყველაფრის წაშლა {#truncate}

`TRUNCATE orders` ცხრილს `DELETE FROM orders`-ზე ბევრად სწრაფად ცლის, რადგან ცალკეულ სტრიქონებს არ ეხება. `DROP TABLE` თავად ცხრილსაც შლის. ორივეს `WHERE` არ აქვს.
:::

## შეცვლილი სტრიქონების დაბრუნება {#returning}

დამატების შემდეგ პროგრამას ჩვეულებრივ ახალი ნომერი სჭირდება. `RETURNING` ცვლილებას ამავდროულად მოთხოვნად აქცევს:

```sql title="returning.sql" runnable
INSERT INTO customers (name, city)
VALUES ('Tea Lomidze', 'Gori')
RETURNING id, joined_on = current_date AS joined_today;
```

```text title="result"
id | joined_today
---+-------------
 8 | true
(1 row)
INSERT 1
```

ის `UPDATE`-სა და `DELETE`-თანაც მუშაობს. PostgreSQL 18-იდან `old` და `new` ორივე მდგომარეობას აჩვენებს:

```sql title="old-new.sql" runnable
UPDATE products
SET price = round(price * 1.10, 2)
WHERE category_id = 1
RETURNING name, old.price AS before, new.price AS after;
```

```text title="result"
name         | before | after
-------------+--------+------
Green Tea    |   8.50 |  9.35
Black Tea    |   6.00 |  6.60
Mountain Tea |   9.80 | 10.78
(3 rows)
UPDATE 3
```

## მოთხოვნის შედეგის ჩასმა {#insert-select}

`VALUES`-ის ნაცვლად სტრიქონები მოთხოვნამ შეიძლება მოგაწოდოს. ასე მონაცემებს პროგრამაში ჩატვირთვის გარეშე აკოპირებ ან აარქივებ:

```sql title="insert-select.sql" runnable
CREATE TABLE finished_orders (id int PRIMARY KEY, customer_id int, total numeric);

INSERT INTO finished_orders (id, customer_id, total)
SELECT o.id, o.customer_id, sum(i.quantity * i.price)
FROM orders AS o
JOIN order_items AS i ON i.order_id = o.id
WHERE o.status = 'delivered'
GROUP BY o.id;
```

```text title="result"
CREATE TABLE
INSERT 6
```

## შეცვლა სხვა ცხრილების დახმარებით {#update-from}

`UPDATE ... FROM` ცხრილს მეორესთან აკავშირებს. კავშირის პირობა `WHERE`-ში წერია:

```sql title="update-from.sql" runnable
UPDATE products AS p
SET price = round(p.price * 0.8, 2)
FROM categories AS c
WHERE c.id = p.category_id AND c.name = 'Coffee'
RETURNING p.name, p.price;
```

```text title="result"
name           | price
---------------+------
Espresso Beans | 19.20
Filter Coffee  | 14.80
Decaf Coffee   | 15.92
(3 rows)
UPDATE 3
```

`DELETE`-ისთვის იგივეს `USING` ჰქვია. ხშირად ქვემოთხოვნა `IN`-ით ან `EXISTS`-ით უფრო ადვილად იკითხება.

:::note[თუ JavaScript იცი]
- `UPDATE` თავად მონაცემებს ცვლის, როგორც `Object.assign`, და არა ასლს, როგორც `map`.
- ერთი `UPDATE`-ის ყველა ცვლილება **ძველ** მნიშვნელობებს ხედავს: `SET a = b, b = a` ორივე სვეტს ადგილს უცვლის.
- პროგრამებში მნიშვნელობები ბრძანების ტექსტში არასდროს ჩასვა. გამოიყენე პარამეტრები: `INSERT INTO customers (name) VALUES ($1)`.
:::

## ნამდვილ პროგრამაში {#uses}

მოდის შეკვეთა. მარაგი უნდა შემცირდეს, მაგრამ ნულს ქვემოთ არასდროს. პირობა თავად `UPDATE`-ს ეკუთვნის და არა მანამდე გაგზავნილ მოთხოვნას. სხვაგვარად ორივე შეკვეთა დაინახავდა „დარჩა 1“ და ორივე წაიღებდა:

```sql title="take-stock.sql" runnable
UPDATE products
SET stock = stock - 5
WHERE id = 6 AND stock >= 5
RETURNING name, stock;

UPDATE products
SET stock = stock - 5
WHERE id = 6 AND stock >= 5
RETURNING name, stock;
```

```text title="result"
name         | stock
-------------+------
Decaf Coffee |     3
(1 row)
UPDATE 1
name | stock
-----+------
(0 rows)
UPDATE 0
```

მეორე ჯერზე არც ერთი სტრიქონი აღარ შეესაბამება და პროგრამა `UPDATE 0`-ს ხედავს: გაიყიდა.

## ხშირი შეცდომები {#mistakes}

:::mistake[დავიწყებული WHERE]
ჯერ `SELECT` დაწერე იმავე `WHERE`-ით და სტრიქონებს დახედე. მხოლოდ შემდეგ შეცვალე `SELECT ... FROM` `UPDATE`-ით ან `DELETE FROM`-ით.
:::

:::mistake[INSERT სვეტების სახელების გარეშე]
`INSERT INTO products VALUES (11, 'Cup', ...)` სვეტების თანმიმდევრობაზეა დამოკიდებული. შემდეგი `ALTER TABLE`-ის მერე ის გაფუჭდება, ან უარესი: მნიშვნელობებს სხვა სვეტში ჩაწერს.
:::

:::mistake[თითო ცვლილება ყოველი სტრიქონისთვის]
ციკლი ათასი `INSERT` ბრძანებით ნელია, რადგან თითოეული ქსელში მოგზაურობს. ერთ `INSERT`-ს ბევრი სტრიქონის შეცვა შეუძლია.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-insert-products"}

::exercise{slug="sql-fill-returning"}

::exercise{slug="sql-fix-price-change"}

::exercise{slug="sql-clean-customers"}

::exercise{slug="sql-delivery-upsert"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
