---
title: ცხრილები და შეზღუდვები
summary: დააპროექტე ცხრილები, რომლებიც არასწორ მონაცემებს არ იღებს. აირჩევ ტიპებს, დააყენებ primary და foreign key-ს, დაწერ წესებს და მონაცემებს რამდენიმე ცხრილზე გონივრულად გაანაწილებ.
objectives:
  - ცხრილების შექმნა შესაფერისი ტიპებით
  - სტრიქონების იდენტიფიკაცია primary key-თი
  - მონაცემების დაცვა NOT NULL, UNIQUE, CHECK და foreign key-თი
  - მონაცემების ისე განაწილება, რომ ყოველი ფაქტი ერთხელ ინახებოდეს
---

## რატომ წესები მონაცემთა ბაზაში {#why}

პროგრამა შეყვანილ მონაცემებს ამოწმებს, მაგრამ პროგრამებს შეცდომები აქვს და ერთ ბაზაში ხშირად რამდენიმე პროგრამა წერს. **ბაზაში** ჩაწერილი წესი ყველასთვის მოქმედებს, გამონაკლისის გარეშე. შეკვეთა მომხმარებლის გარეშე ან უარყოფითი ფასი მაშინ ვერასდროს გაჩნდება, ღამის სამ საათზე დაშვებული შეცდომითაც კი.

:::beginner
`CREATE TABLE` ცხრილის სვეტებს აღწერს, თითოეულს სახელითა და **ტიპით**:

```sql title="create.sql" runnable
CREATE TABLE books (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL,
  pages int,
  price numeric(8, 2) NOT NULL
);

INSERT INTO books (title, pages, price)
VALUES ('Data Tutashkhia', 700, 25.00);

SELECT * FROM books;
```

```text title="result"
CREATE TABLE
INSERT 1
id | title           | pages | price
---+-----------------+-------+------
 1 | Data Tutashkhia |   700 | 25.00
(1 row)
```

- `PRIMARY KEY` `id`-ს სტრიქონის უნიკალურ ნომრად აქცევს. `GENERATED ALWAYS AS IDENTITY` მის მინიჭებას ბაზას ანდობს.
- `NOT NULL` ნიშნავს, რომ მნიშვნელობა არ შეიძლება აკლდეს.

თუ მონაცემები წესს არღვევს, ბაზა მათ არ იღებს:

```sql title="refused.sql" runnable
INSERT INTO products (name, price) VALUES ('Free sample', 0);  -- error
```
:::

:::deep

## ნორმალური ფორმები ერთ წინადადებაში {#normal-forms}

„ნორმალური ფორმების“ თეორიის უკან ერთი იდეა დგას: **ყოველი ფაქტი ზუსტად ერთ ადგილას წერია, იმ საგნის ცხრილში, რომელსაც აღწერს.** შეცდომების პოვნაში სამი კითხვა გეხმარება:

- უჯრაში სია წერია, მაგალითად `'tea, coffee'`? მაშინ ცხრილი აკლია.
- ერთი და იგივე მნიშვნელობები ერთად მეორდება, მაგალითად მომხმარებელი და ქალაქი? მაშინ მათ საკუთარი ცხრილი სჭირდება.
- სვეტი გასაღების მხოლოდ ნაწილზეა დამოკიდებული? მაშინ ის არასწორ ცხრილშია.

გამონაკლისია `price` `order_items`-ში. ის `products`-ის ფასის ასლს ჰგავს, მაგრამ საკუთარი ფაქტია: რა გადაიხადა მომხმარებელმა **იმ დროს**.

## ბუნებრივი თუ ხელოვნური გასაღებები {#keys}

ადამიანს ელფოსტის მისამართი ან პასპორტის ნომერიც განსაზღვრავს. მაგრამ ისინი შეიძლება შეიცვალოს და მაშინ მათზე ყველა მითითებაც შესაცვლელი იქნებოდა. ხელოვნურ `id`-ს მნიშვნელობა არ აქვს და ამიტომ არც შეცვლის მიზეზი აქვს. ბუნებრივი გასაღები დამატებით `UNIQUE`-ით დაიცავი.

თუ ნომრების გამოცნობა არ უნდა შეიძლებოდეს, მაგალითად ვებგვერდის მისამართებში, გამოიყენე `uuid`. `uuidv7()` ქმნის მნიშვნელობებს, რომლებიც დროით იწყება, ამიტომ ისინი ასაკით არის დალაგებული და ინდექსებთან კარგად მუშაობს.

## ცხრილის მოგვიანებით შეცვლა {#alter}

`ALTER TABLE` სტრუქტურას მონაცემების დაკარგვის გარეშე ცვლის. ახალი წესი ყველა არსებულ სტრიქონზე მოწმდება:

```sql title="alter.sql" runnable
ALTER TABLE customers ADD COLUMN phone text;
ALTER TABLE customers ADD CONSTRAINT phone_length CHECK (length(phone) >= 9);

UPDATE customers SET phone = '599123456' WHERE id = 1;
SELECT name, phone FROM customers WHERE phone IS NOT NULL;
```

```text title="result"
ALTER TABLE
ALTER TABLE
UPDATE 1
name         | phone
-------------+----------
Nino Beridze | 599123456
(1 row)
```

ნამდვილი პროექტები ყოველ ასეთ ცვლილებას ფაილში, **მიგრაციაში**, წერს და Git-ში ინახავს. ასე ბაზის ყოველ ასლს ერთნაირი სტრუქტურა აქვს.
:::

## სწორი ტიპი {#types}

| ტიპი | რისთვის | შენიშვნა |
| --- | --- | --- |
| `int`, `bigint` | მთელი რიცხვები | `int` დაახლოებით 2.1 მილიარდზე მთავრდება |
| `numeric(8, 2)` | ფული | ზუსტი, 8 ციფრი, მათგან 2 წერტილის შემდეგ |
| `text` | ნებისმიერი სიგრძის ტექსტი | `varchar(50)` უფრო სწრაფი არ არის |
| `boolean` | კი ან არა | |
| `date`, `timestamptz` | დღე, დროის მომენტი | `timestamptz` დროის სარტყელს ითვალისწინებს |
| `jsonb` | მოქნილი სტრუქტურები | მხოლოდ მაშინ, როცა სვეტები არ გამოდგება |

ფული არასდროს შეინახო `real`-ად ან `double precision`-ად. ისინი ორობითი წილადებით ითვლის და 0.1-ს ზუსტად ვერ წარმოადგენს:

```sql title="money.sql" runnable
SELECT
  0.1::double precision + 0.2::double precision AS inexact,
  0.1::numeric + 0.2::numeric AS exact;
```

```text title="result"
            inexact | exact
--------------------+------
0.30000000000000004 |   0.3
(1 row)
```

## ოთხი წესი {#constraints}

```sql title="constraints.sql" runnable
CREATE TABLE members (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL UNIQUE,
  age int CHECK (age BETWEEN 6 AND 120),
  level text NOT NULL DEFAULT 'basic' CHECK (level IN ('basic', 'pro')),
  joined_on date NOT NULL DEFAULT current_date
);

INSERT INTO members (email, age) VALUES ('nino@example.com', 30);
SELECT id, email, age, level FROM members;

INSERT INTO members (email, age) VALUES ('nino@example.com', 25);  -- error
```

- `UNIQUE`: არც ერთი მნიშვნელობა არ მეორდება. `NULL` გამონაკლისია, რადგან ორი უცნობი მნიშვნელობა ტოლად არ ითვლება.
- `CHECK`: შენი საკუთარი პირობა. სტრიქონს მხოლოდ მაშინ არ იღებს, როცა პირობა **მცდარია**. უცნობი გადის, ამიტომ `age` აქ შეიძლება აკლდეს.
- `DEFAULT`: მნიშვნელობა, თუ არაფერია მითითებული.
- `NOT NULL`: მნიშვნელობა სავალდებულოა. გამოიყენე ყოველი სვეტისთვის, თუ არ იცი, რატომ შეიძლება მნიშვნელობა აკლდეს.

## Foreign key {#foreign-keys}

`REFERENCES` ამბობს: ეს ნომერი მეორე ცხრილში უნდა არსებობდეს. ეს არის **foreign key**:

```sql title="foreign-key.sql" runnable
INSERT INTO orders (customer_id) VALUES (99);  -- error
```

ის ორივე მიმართულებით იცავს. მომხმარებელს, რომელსაც შეკვეთები აქვს, უბრალოდ ვერ წაშლი. რა უნდა მოხდეს ამის ნაცვლად, `ON DELETE` წყვეტს:

- თუ არაფერია მითითებული: წაშლა არ სრულდება.
- `ON DELETE CASCADE`: დამოკიდებული სტრიქონებიც იშლება. ეს შეეფერება ნაწილებს, რომლებიც ცალკე არ არსებობს, მაგალითად შეკვეთის პოზიციებს.
- `ON DELETE SET NULL`: მითითება ცარიელდება. ეს შეეფერება თანამშრომელს, რომელიც კომპანიიდან მიდის.

```sql title="cascade.sql" runnable
SELECT count(*) AS items_before FROM order_items;
DELETE FROM orders WHERE id = 1;
SELECT count(*) AS items_after FROM order_items;
```

```text title="result"
items_before
------------
          15
(1 row)
DELETE 1
items_after
-----------
         13
(1 row)
```

## კავშირების სამი სახე {#relationships}

- **ერთი ბევრთან**: მომხმარებელს ბევრი შეკვეთა აქვს. Foreign key „ბევრის“ მხარეს დგას, აქ `orders`-ში.
- **ბევრი ბევრთან**: პროდუქტი ბევრ შეკვეთაშია, შეკვეთას კი ბევრი პროდუქტი აქვს. შუალედური ცხრილი ორივე foreign key-ს შეიცავს. ისინი ერთად მის primary key-ს ქმნის.
- **ერთი ერთთან**: მომხმარებელს ერთი პროფილი აქვს. Foreign key დამატებით `UNIQUE`-ია.

:::note[თუ JavaScript იცი]
- ცხრილი ობიექტების მასივზე მკაცრია: ყოველ სტრიქონს იგივე ველები აქვს იმავე ტიპებით, როგორც TypeScript-ში, ოღონდ გაშვებისას შემოწმებული.
- ნუ ჩაწერ სვეტში სიებს მხოლოდ იმიტომ, რომ `JSON.stringify` ამას აადვილებს. მათში ძებნა, მათი დათვლა ან დაცვა თითქმის შეუძლებელია.
:::

## ნამდვილ პროგრამაში {#uses}

ბიბლიოთეკა წიგნებს გასცემს. სამი ცხრილი საკმარისია, წესები კი ყველაზე ხშირ შეცდომებს გამორიცხავს: არ არის გაცემა მკითხველის გარეშე, დაბრუნება გაცემამდე და ერთდროულად ორჯერ გაცემული წიგნი:

```sql title="library.sql" runnable
CREATE TABLE books (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);
CREATE TABLE members (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE loans (
  id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  book_id int NOT NULL REFERENCES books (id),
  member_id int NOT NULL REFERENCES members (id),
  lent_on date NOT NULL,
  returned_on date,
  CHECK (returned_on >= lent_on)
);
CREATE UNIQUE INDEX one_open_loan ON loans (book_id) WHERE returned_on IS NULL;

INSERT INTO books (title) VALUES ('Data Tutashkhia');
INSERT INTO members (name) VALUES ('Nino'), ('Luka');
INSERT INTO loans (book_id, member_id, lent_on) VALUES (1, 1, '2026-05-01');
INSERT INTO loans (book_id, member_id, lent_on) VALUES (1, 2, '2026-05-03');  -- error
```

უნიკალური ინდექსი მხოლოდ იმ სტრიქონებზე მოქმედებს, რომლებიც დაბრუნებული არ არის. ამიტომ წიგნი ბევრჯერ შეიძლება გაიცეს, მაგრამ ერთდროულად მხოლოდ ერთხელ.

## ხშირი შეცდომები {#mistakes}

:::mistake[სიები ერთ სვეტში]
`tags = 'tea,green,new'` მოსახერხებლად გამოიყურება. მაგრამ „ყველა პროდუქტი ჭდით `new`“ მაშინ ნელია და `renewed`-საც პოულობს. შექმენი ცხრილი `product_tags`.
:::

:::mistake[დავიწყებული NOT NULL]
სვეტები `NULL`-ს უშვებს, თუ არ აკრძალავ. მოგვიანებით ყოველმა მოთხოვნამ გამოტოვებული ფასი უნდა გაითვალისწინოს.
:::

:::mistake[იმის შენახვა, რისი გამოთვლაც შეიძლება]
სვეტი `age` შემდეგი დაბადების დღის მერე არასწორია, სვეტი `total` კი პოზიციის შემდეგი ცვლილების მერე. შეინახე დაბადების თარიღი და პოზიციები, დანარჩენი კი გამოითვალე.
:::

## პრაქტიკა {#practice}

::exercise{slug="sql-create-reviews"}

::exercise{slug="sql-choose-types"}

::exercise{slug="sql-fix-event-table"}

::exercise{slug="sql-many-to-many-tags"}

::exercise{slug="sql-course-school"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
