---
title: პირველი მოთხოვნები
summary: დაუსვი კითხვები ნამდვილ მონაცემთა ბაზას. აირჩევ სვეტებს, გამოთვლი ახლებს, დაალაგებ შედეგს და მხოლოდ პირველ სტრიქონებს აიღებ.
objectives:
  - ცხრილის სვეტების წაკითხვა SELECT-ითა და FROM-ით
  - სვეტების გამოთვლა და მათთვის სახელის მიცემა
  - დალაგება ORDER BY-ით და შემოკლება LIMIT-ით
  - სვეტის განსხვავებული მნიშვნელობების პოვნა DISTINCT-ით
---

## რატომ SQL {#why}

თითქმის ყველა საიტი და აპლიკაცია მონაცემებს მონაცემთა ბაზაში ინახავს: მომხმარებლებს, შეკვეთებს, შეტყობინებებს. **SQL** არის ენა, რომლითაც მას კითხვებს უსვამ. ის ორმოცდაათი წლისაა და პროგრამირებასთან დაკავშირებული სამუშაო, სადაც ის არ გამოგადგება, თითქმის არ არსებობს.

მისი თავისებურება: აღწერ, **რა** გინდა, და არა **როგორ** უნდა მოიძებნოს. ციკლები და ძებნა მონაცემთა ბაზის საქმეა.

:::beginner
მონაცემთა ბაზა **ცხრილებისგან** შედგება. ცხრილს აქვს სვეტები მუდმივი სახელებით, ყოველი სტრიქონი კი ერთი საგანია, მაგალითად ერთი პროდუქტი. ეს მოთხოვნა ორ სვეტს კითხულობს:

```sql title="first.sql" runnable
SELECT name, price
FROM products;
```

```text title="result"
name           | price
---------------+------
Green Tea      |  8.50
Black Tea      |  6.00
Mountain Tea   |  9.80
Espresso Beans | 24.00
Filter Coffee  | 18.50
Decaf Coffee   | 19.90
Churchkhela    |  7.00
Honey          | 15.00
Dark Chocolate |  5.50
Postcard       |  1.50
(10 rows)
```

წაიკითხე როგორც წინადადება: „აირჩიე სახელი და ფასი პროდუქტებიდან“. წერტილ-მძიმე მოთხოვნას ამთავრებს.

ვარსკვლავი ყველა სვეტს ნიშნავს. ეს მოსახერხებელია, როცა ცხრილს პირველად ეცნობი:

```sql runnable
SELECT * FROM categories;
```

```text title="result"
id | name
---+-------
 1 | Tea
 2 | Coffee
 3 | Sweets
 4 | Gifts
(4 rows)
```

დასაწყისისთვის სამი წესი საკმარისია:

- საკვანძო სიტყვებში დიდ და პატარა ასოებს მნიშვნელობა არ აქვს: `select` ისევე მუშაობს, როგორც `SELECT`. ბევრი მათ დიდი ასოებით წერს, რომ გამოირჩეოდეს.
- ხაზის გადატანასა და ცარიელ ადგილებსაც არ აქვს მნიშვნელობა.
- ტექსტი `--`-ის შემდეგ კომენტარია.
:::

:::deep

## რა თანმიმდევრობით სრულდება მოთხოვნა {#logical-order}

პირველად `SELECT`-ს წერ, მაგრამ მონაცემთა ბაზა `FROM`-ით იწყებს:

1. `FROM` ირჩევს ცხრილს.
2. `SELECT` ითვლის სვეტებს.
3. `DISTINCT` შლის გამეორებულ სტრიქონებს.
4. `ORDER BY` ალაგებს.
5. `LIMIT` ჭრის.

ამიტომ `ORDER BY`-ს შეუძლია გამოიყენოს სახელი, რომელიც `SELECT`-ში შეიქმნა, `LIMIT` კი ყოველთვის დალაგებულ შედეგს ხედავს.

ეს ლოგიკური თანმიმდევრობაა. სინამდვილეში ბაზა იმავე შედეგისკენ უსწრაფეს გზას ეძებს. მაგალითად, თუ ფასზე ინდექსია, დალაგება საერთოდ აღარ სჭირდება.

## ცხრილს თანმიმდევრობა არ აქვს {#no-order}

ცხრილი სტრიქონების **სიმრავლეა** და არა სია. `ORDER BY`-ის გარეშე ბაზას შეუძლია სტრიქონები ნებისმიერი თანმიმდევრობით დააბრუნოს, ხშირად ისე, როგორც შენახულია. ცვლილების შემდეგ ეს თანმიმდევრობა შეიძლება სხვა იყოს. თუ თანმიმდევრობა მნიშვნელოვანია, დაწერე ის.

## რა ღირს ვარსკვლავი {#star}

`SELECT *` ყველა სვეტს გზავნის, მათ შორის გრძელ აღწერებს, რომლებიც არავის სჭირდება. ხოლო თუ ვინმე მოგვიანებით სვეტს დაამატებს, შენი პროგრამა უცებ იმაზე მეტს მიიღებს, ვიდრე ელოდება. პროგრამებში სვეტები დაასახელე. დასათვალიერებლად ვარსკვლავი კარგია.
:::

## ამ გაკვეთილების მონაცემთა ბაზა {#database}

ყველა მაგალითი პატარა მაღაზიას იყენებს. ყოველ გაშვებაზე ახალ ასლს იღებ, ამიტომ ვერაფერს გააფუჭებ:

| ცხრილი | სვეტები |
| --- | --- |
| `categories` | `id`, `name` |
| `products` | `id`, `name`, `category_id`, `price`, `stock` |
| `customers` | `id`, `name`, `city`, `email`, `joined_on` |
| `employees` | `id`, `name`, `role`, `salary`, `manager_id` |
| `orders` | `id`, `customer_id`, `employee_id`, `ordered_on`, `status` |
| `order_items` | `order_id`, `product_id`, `quantity`, `price` |

ისეთი სვეტი, როგორიც `category_id`-ია, სხვა ცხრილის სტრიქონის ნომერს შეიცავს. სწორედ ამაზეა რამდენიმე გაკვეთილის შემდეგ join-ები.

## სვეტების გამოთვლა {#calculate}

სვეტების გამოთვლა შეიძლება. `AS`-ით შედეგი სახელს იღებს:

```sql title="calculate.sql" runnable
SELECT
  name,
  price * stock AS stock_value,
  round(price * 0.9, 2) AS sale_price
FROM products
LIMIT 4;
```

```text title="result"
name           | stock_value | sale_price
---------------+-------------+-----------
Green Tea      |      340.00 |       7.65
Black Tea      |      720.00 |       5.40
Mountain Tea   |        0.00 |       8.82
Espresso Beans |      840.00 |      21.60
(4 rows)
```

ტექსტები `||`-ით ერთდება. არსებობს ბევრი ფუნქციაც, მაგალითად `upper`, `length` და `round`:

```sql runnable
SELECT upper(name) || ' (' || role || ')' AS label
FROM employees
LIMIT 3;
```

```text title="result"
label
------------------------
TAMAR (Director)
IRAKLI (Sales Manager)
KETI (Warehouse Manager)
(3 rows)
```

თავად ცხრილი უცვლელი რჩება. მოთხოვნა მხოლოდ კითხულობს.

## დალაგება {#sorting}

`ORDER BY` ზრდადობით ალაგებს. `DESC` მიმართულებას აბრუნებს:

```sql title="sorting.sql" runnable
SELECT name, price
FROM products
ORDER BY price DESC
LIMIT 3;
```

```text title="result"
name           | price
---------------+------
Espresso Beans | 24.00
Decaf Coffee   | 19.90
Filter Coffee  | 18.50
(3 rows)
```

თუ სვეტი რამდენიმეა, ტოლობისას შემდეგი წყვეტს. აქ პროდუქტები კატეგორიით არის დალაგებული, კატეგორიის შიგნით კი ფასით:

```sql runnable
SELECT category_id, name, price
FROM products
ORDER BY category_id, price DESC;
```

```text title="result"
category_id | name           | price
------------+----------------+------
          1 | Mountain Tea   |  9.80
          1 | Green Tea      |  8.50
          1 | Black Tea      |  6.00
          2 | Espresso Beans | 24.00
          2 | Decaf Coffee   | 19.90
          2 | Filter Coffee  | 18.50
          3 | Honey          | 15.00
          3 | Churchkhela    |  7.00
          3 | Dark Chocolate |  5.50
       NULL | Postcard       |  1.50
(10 rows)
```

ღია ბარათს (Postcard) კატეგორია არ აქვს. `NULL` ნიშნავს „მნიშვნელობა არ არის“, და ზრდადობით დალაგებისას PostgreSQL მას ბოლოში აყენებს. `NULLS FIRST`-ით ის თავში მოდის.

## გვერდებად დაყოფა {#pages}

`LIMIT 3 OFFSET 3` სამ სტრიქონს გამოტოვებს და შემდეგ სამს იღებს. ეს სიის მეორე გვერდია:

```sql runnable
SELECT id, name
FROM customers
ORDER BY id
LIMIT 3 OFFSET 3;
```

```text title="result"
id | name
---+------------------
 4 | Giorgi Maisuradze
 5 | Mariam Gelashvili
 6 | Sandro Tsiklauri
(3 rows)
```

## ყოველი მნიშვნელობა მხოლოდ ერთხელ {#distinct}

`DISTINCT` შედეგიდან გამეორებულ სტრიქონებს შლის:

```sql runnable
SELECT DISTINCT status
FROM orders
ORDER BY status;
```

```text title="result"
status
---------
cancelled
delivered
new
shipped
(4 rows)
```

რამდენიმე სვეტის შემთხვევაში მთელი კომბინაცია ითვლება და არა მხოლოდ პირველი სვეტი.

:::note[თუ JavaScript იცი]
- `SELECT name FROM products` შეესაბამება `products.map((p) => p.name)`-ს.
- `ORDER BY price` შეესაბამება `toSorted((a, b) => a.price - b.price)`-ს, `LIMIT 3` კი `slice(0, 3)`-ს.
- ტექსტი მხოლოდ ერთმაგ ბრჭყალებში იწერება. ორმაგი ბრჭყალები სვეტებისა და ცხრილების **სახელებისთვისაა**.
:::

## ნამდვილ პროგრამაში {#uses}

მაღაზიის სია ერთი მოთხოვნაა: სვეტები, რომლებსაც გვერდი აჩვენებს, ცალსახა თანმიმდევრობა და სტრიქონების ერთი გვერდი. ბოლოში `id` თანმიმდევრობას ერთმნიშვნელოვანს ხდის. მის გარეშე ერთნაირი ფასის ორ პროდუქტს პირველ და მეორე გვერდს შორის ადგილების გაცვლა შეეძლო:

```sql title="page.sql" runnable
SELECT id, name, price
FROM products
ORDER BY price, id
LIMIT 5 OFFSET 0;
```

```text title="result"
id | name           | price
---+----------------+------
10 | Postcard       |  1.50
 9 | Dark Chocolate |  5.50
 2 | Black Tea      |  6.00
 7 | Churchkhela    |  7.00
 1 | Green Tea      |  8.50
(5 rows)
```

## ხშირი შეცდომები {#mistakes}

:::mistake[LIMIT ORDER BY-ის გარეშე]
„პირველ სამ სტრიქონს“ თანმიმდევრობის გარეშე აზრი არ აქვს. მოთხოვნა ნებისმიერ სამს აბრუნებს, ხვალ კი შეიძლება სხვები დააბრუნოს.
:::

:::mistake[ზედმეტი მძიმე]
`SELECT name, price, FROM products` სინტაქსური შეცდომაა. ბოლო სვეტის შემდეგ მძიმე არ იწერება.
:::

:::mistake[ორმაგი ბრჭყალები ტექსტისთვის]
`SELECT "Hello"` ეძებს სვეტს სახელით Hello. ტექსტი ასე იწერება: `'Hello'`, მასში აპოსტროფი კი ორმაგდება: `'It''s tea'`.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-price-list"}

::exercise{slug="sql-fill-first-query"}

::exercise{slug="sql-fix-newest-customers"}

::exercise{slug="sql-all-cities"}

::exercise{slug="sql-stock-value"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
