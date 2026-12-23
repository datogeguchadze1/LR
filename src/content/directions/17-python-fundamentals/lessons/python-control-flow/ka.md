---
title: პირობები და ციკლები Python-ში
summary: პროგრამა მაშინ ხდება სასარგებლო, როცა რეაგირებს და საქმეს იმეორებს. დაწერ პირობებს if-ით, elif-ითა და else-ით, გაიმეორებ მოქმედებებს for-ითა და while-ით და გაიგებ, რატომ აქვს Python-ში მნიშვნელობა ხაზის დასაწყისში მდგომ ჰარებს.
objectives:
  - გზის არჩევა if-ით, elif-ითა და else-ით
  - პირობების გაერთიანება and-ით, or-ითა და not-ით
  - საქმის გამეორება for-ით, range-ითა და while-ით
  - ციკლიდან გამოსვლა ან გავლის გამოტოვება break-ითა და continue-თი
---

## რატომ სჭირდება პროგრამას გადაწყვეტილებები {#why}

ბავშვისთვის ბილეთი უფრო იაფია. მაღაზია შეხსენებას ყველა მყიდველს უგზავნის და არა მხოლოდ ერთს. პირველი გადაწყვეტილებაა, მეორე კი გამეორება. ამ ორი ხელსაწყოთი და უკვე ნაცნობი მნიშვნელობებით თითქმის ნებისმიერი პროცესის აღწერა შეგიძლია.

:::beginner
`if` ხაზებს მხოლოდ მაშინ ასრულებს, როცა პირობა ჭეშმარიტია:

```python title="weather.py" runnable
temperature = 31

if temperature > 30:
    print("It is hot")
    print("Drink water")
else:
    print("Enjoy the day")

print("Done")
```

მნიშვნელოვანია ორი დეტალი:

- პირობის ხაზი **ორწერტილით** მთავრდება.
- მისი კუთვნილი ხაზები ოთხი ჰარით არის **შეწეული**. პირველი ხაზი შეწევის გარეშე უკვე გარეთაა, ამიტომ `Done` ყოველთვის იბეჭდება.

`31` `20`-ით შეცვალე და ისევ გაუშვი.

ორზე მეტი გზისთვის არსებობს `elif`, ანუ "else if"-ის მოკლე ფორმა. Python ზემოდან ქვემოთ ამოწმებს და პირველ შესაფერის გზას ირჩევს:

```python title="grade.py" runnable
points = 78

if points >= 90:
    grade = "A"
elif points >= 70:
    grade = "B"
else:
    grade = "C"

print(grade)  # B
```

ციკლი `for` რაღაცას ყველა ელემენტისთვის აკეთებს, ერთმანეთის მიყოლებით:

```python title="names.py" runnable
for name in ["Nino", "Giorgi", "Ana"]:
    print(f"Hello, {name}!")
```

ყოველ გავლაზე `name` მომდევნო ელემენტს მიმართავს. შეწეული ხაზები თითოეულისთვის ერთხელ სრულდება.
:::

:::deep

## რა ითვლება ჭეშმარიტად {#truthiness}

პირობა ნებისმიერი მნიშვნელობა შეიძლება იყოს. `False`, `None`, ნებისმიერი რიცხვითი ტიპის ნული და ყველა **ცარიელი** კოლექცია (`""`, `[]`, `{}`) მცდარად ითვლება, დანარჩენი ყველაფერი კი ჭეშმარიტად. სწორედ ამიტომ იკითხება `if items:`-ით, აქვს თუ არა სიას ელემენტები.

`and` და `or` მაშინვე ჩერდება, როცა პასუხი ცნობილია, და ერთ-ერთ ოპერანდს აბრუნებს, რომელიც აუცილებლად `bool` არ არის:

```python runnable
print("" or "guest")  # guest
print(0 and 1 / 0)  # 0
print(bool([]), bool([0]))  # False True
```

## else ციკლის შემდეგ {#loop-else}

ციკლს შეიძლება `else` ბლოკი ჰქონდეს. ის მაშინ სრულდება, როცა ციკლი `break`-ის გარეშე დამთავრდა, რაც ძებნისთვის მოსახერხებელია:

```python runnable
for number in [4, 8, 10]:
    if number % 2 == 1:
        print("found an odd number")
        break
else:
    print("no odd number")  # no odd number
```

## სტრუქტურის შედარება {#match}

`match` მნიშვნელობას შაბლონებს ადარებს. ამავე დროს მას ნაწილებად დაშლაც შეუძლია და სწორედ ამით სჯობს `elif`-ების ჯაჭვს:

```python runnable
command = "move 3 5".split()

match command:
    case ["quit"]:
        print("bye")
    case ["move", x, y]:
        print(f"to {x}, {y}")  # to 3, 5
    case _:
        print("unknown")
```

`_` ყველაფერს ემთხვევა. `break` საჭირო არ არის, რადგან მხოლოდ პირველი შესაფერისი case სრულდება.
:::

## შედარება და გაერთიანება {#conditions}

| ოპერატორი            | მნიშვნელობა                          |
| -------------------- | ------------------------------------ |
| `==`, `!=`           | ტოლია, არ არის ტოლი                  |
| `<`, `<=`, `>`, `>=` | ნაკლებია ან მეტია                    |
| `in`                 | შედის მასში                          |
| `and`                | ორივე პირობა ჭეშმარიტია              |
| `or`                 | ერთი პირობა მაინც ჭეშმარიტია         |
| `not`                | ჭეშმარიტს მცდარად აქცევს და პირიქით  |

```python runnable
age = 25
has_ticket = True

print(age >= 18 and has_ticket)  # True
print(age < 12 or age >= 65)  # False
print(not has_ticket)  # False
print(18 <= age < 65)  # True
```

შედარებების გადაბმა ისე შეიძლება, როგორც მათემატიკაში: `18 <= age < 65`.

## დათვლა range-ით {#range}

`range` მთელ რიცხვებს იძლევა. Slice-ის მსგავსად, გაჩერების მნიშვნელობა მასში არ შედის:

```python title="range.py" runnable
for i in range(3):
    print(i)

print(list(range(1, 6)))  # [1, 2, 3, 4, 5]
print(list(range(10, 0, -5)))  # [10, 5]
```

თუ პოზიციაც გჭირდება და ელემენტიც, ხელით დათვლის ნაცვლად `enumerate` გამოიყენე:

```python runnable
for number, name in enumerate(["Nino", "Ana"], start=1):
    print(f"{number}. {name}")
```

## გამეორება while-ით {#while}

`while` მანამდე იმეორებს, სანამ პირობა ჭეშმარიტია. გამოიყენე მაშინ, როცა გავლების რაოდენობა წინასწარ არ იცი:

```python title="savings.py" runnable
savings = 100
years = 0

while savings < 200:
    savings = savings * 1.1
    years += 1

print(years)  # 8
```

ციკლის შიგნით რაღაცამ პირობა უნდა შეცვალოს. სხვა შემთხვევაში ის არასდროს დამთავრდება და ეს გვერდი პროგრამას რამდენიმე წამში გააჩერებს.

## break და continue {#break}

`break` ციკლიდან მაშინვე გამოდის. `continue` მიმდინარე გავლის დარჩენილ ნაწილს ტოვებს და მომდევნოზე გადადის:

```python title="orders.py" runnable
total = 0

for price in [20, -1, 35, 0, 50]:
    if price == 0:
        break
    if price < 0:
        continue
    total += price

print(total)  # 55
```

`-1` გამოტოვებულია, `0`-ზე კი ციკლი მთავრდება, ამიტომ `50` აღარ ემატება.

:::note[თუ JavaScript იცი]
- ფიგურული ფრჩხილების ნაცვლად შეწევა გამოიყენება, პირობას კი მრგვალი ფრჩხილები არ სჭირდება.
- `&&`, `||`, `!`-ის ნაცვლად არის `and`, `or`, `not`. `elif` ერთი სიტყვაა.
- `for x in items` შეესაბამება `for (const x of items)`-ს. სამნაწილიანი მრიცხველიანი ციკლი არ არსებობს. გამოიყენე `range`.
- ცარიელი სია და dictionary მცდარად ითვლება. JavaScript-ში `[]` და `{}` truthy-ია.
- ციკლის ცვლადი ციკლის შემდეგაც ხელმისაწვდომია, რადგან საკუთარი scope მხოლოდ ფუნქციას, კლასსა და მოდულს აქვს და არა ბლოკს.
- პირობითი გამოსახულება ასე იწერება: `a if condition else b`.
:::

## რეალურ პროგრამაში {#uses}

```python title="password.py" runnable
password = "sun2026"

has_digit = False
for character in password:
    if character.isdigit():
        has_digit = True
        break

if len(password) < 8:
    print("Too short")  # Too short
elif not has_digit:
    print("Add a digit")
else:
    print("Good")
```

სტრიქონზე ციკლი ყველა სიმბოლოს გადის. პირველი ციფრის შემდეგ პასუხი უკვე ცნობილია, ამიტომ `break` ზედმეტ საქმეს ზოგავს.

## ხშირი შეცდომები {#mistakes}

:::mistake[არასწორი შეწევა]
გამოტოვებული შეწევა `IndentationError`-ს იწვევს. უარესია შემთხვევით შეწეული ხაზი: ის ციკლს ეკუთვნის და ყოველ გავლაზე სრულდება. თუ შედეგი მეორდება, ჯერ ხაზების მარცხენა კიდეს შეხედე.
:::

:::mistake[= ==-ის ნაცვლად]
`=` ანიჭებს, `==` კი ადარებს. `if x = 5:` `SyntaxError`-ია და Python თავად გეკითხება, `==` ხომ არ გქონდა მხედველობაში.
:::

:::mistake[შედარების შემოკლება or-ით]
`if color == "red" or "blue":` ყოველთვის ჭეშმარიტია, რადგან ტექსტი `"blue"` თავისთავად ჭეშმარიტად ითვლება. დაწერე `if color in ("red", "blue"):`.
:::

:::mistake[სიის შეცვლა მასზე გავლისას]
თუ იმავე სიიდან შლი ელემენტებს, რომელზეც ციკლი გადის, ზოგიერთი ელემენტი გამოტოვებული აღმოჩნდება. ამის ნაცვლად ახალი სია შექმენი.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-ticket-price"}

::exercise{slug="py-predict-loop"}

::exercise{slug="py-fix-always-true"}

::exercise{slug="py-fill-range"}

::exercise{slug="py-count-until"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
