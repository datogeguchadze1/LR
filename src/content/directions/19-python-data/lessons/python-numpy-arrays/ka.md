---
title: NumPy მასივები
summary: მასივი მილიონ რიცხვს ერთ ხაზში, ციკლის გარეშე ითვლის. შექმნი მასივებს, ელემენტებს slice-ებითა და პირობებით ამოარჩევ და გაიგებ, რატომ არის მასივი სწრაფი და როდის იზიარებს ორი მასივი მონაცემებს.
objectives:
  - მასივების შექმნა და მათი ფორმისა და ტიპის წაკითხვა
  - ციკლების ნაცვლად მთელ მასივებთან ანგარიში
  - ელემენტების ამორჩევა ინდექსებით, slice-ებითა და პირობებით
  - View-ის ასლისგან გარჩევა
---

## რატომ არ არის სია საკმარისი {#why}

ერთი წლის ტემპერატურები, ფოტოს პიქსელები, ათი ათასი პროდუქტის ფასი: მონაცემები ხშირად ერთნაირი ტიპის ბევრი რიცხვისგან შედგება. სიის შემთხვევაში ყოველ გამოთვლას ციკლი სჭირდება. NumPy მთელ კოლექციას ერთიანად ითვლის. მას ეფუძნება pandas, მანქანური სწავლება და სამეცნიერო ხელსაწყოები.

:::beginner
NumPy-ს ჩვეულებრივ მოკლე სახელით `np` აიმპორტებენ. `np.array` სიიდან **მასივს** ქმნის:

```python title="first-array.py" runnable
import numpy as np

prices = np.array([10, 20, 30])

print(prices * 2)  # [20 40 60]
print(prices + 5)  # [15 25 35]
print(prices.sum(), prices.max(), prices.mean())  # 60 30 20.0
```

გამოთვლა ყველა ელემენტზე ვრცელდება. სია სხვანაირად იქცევა: `[10, 20, 30] * 2` სიას იმეორებს.

ერთი და იმავე სიგრძის ორი მასივი ელემენტ-ელემენტ ერთიანდება:

```python title="two-arrays.py" runnable
import numpy as np

prices = np.array([10, 20, 30])
quantities = np.array([3, 1, 2])

print(prices * quantities)  # [30 20 60]
print((prices * quantities).sum())  # 110
```

ამ გვერდზე პირველ გაშვებას რამდენიმე წამი სჭირდება, რადგან NumPy შენს ბრაუზერში უნდა ჩაიტვირთოს.
:::

:::deep

## რატომ არის მასივი სწრაფი {#speed}

სია ინახავს მითითებებს ობიექტებზე, რომლებიც მეხსიერებაში მიმოფანტულია და თითოეულს საკუთარი ტიპი აქვს. მასივი ერთი ტიპის რიცხვების ერთიანი ბლოკია. მასზე ციკლი კომპილირებულ კოდში სრულდება, რომელიც ტიპს ყოველ ჯერზე არ ამოწმებს და ერთ ნაბიჯში რამდენიმე მნიშვნელობის დამუშავება შეუძლია.

ამის ფასი მოქნილობაა. ყველა ელემენტს ერთი და იგივე **dtype** აქვს, სიგრძე კი ფიქსირებულია. `np.append` ყოველ ჯერზე მთელ მასივს აკოპირებს, ამიტომ მნიშვნელობები ჯერ სიაში შეაგროვე და ერთხელ გარდაქმენი.

## რიცხვის ტიპების ზღვრები {#dtype-limits}

Python-ის `int`-ისგან განსხვავებით, NumPy-ის ტიპებს ფიქსირებული ზომა აქვს. შედეგი, რომელიც ვერ ეტევა, მასივების გამოთვლისას შეცდომის გარეშე მეორე ბოლოდან გრძელდება:

```python runnable
import numpy as np

small = np.array([100, 120], dtype=np.int8)
print(small + small)  # [-56 -16]
print(np.iinfo(np.int8).max)  # 127
print(np.array([1, 2.5]).dtype)  # float64
```

ჩვეულებრივ კომპიუტერებზე მთელი რიცხვების ნაგულისხმევი ტიპი `int64`-ია. სურათები ხშირად `uint8`-ს იყენებს, ამიტომ სიკაშკაშის მნიშვნელობების შეკრებამდე ტიპი გარდაქმენი.

## საზიარო მეხსიერება {#strides}

Slice ახალ მასივ-ობიექტს ქმნის, რომელიც მეხსიერების იმავე ბლოკს აღწერს: სხვა დასაწყისით, სხვა ფორმითა და სხვა ბიჯით (**strides**). ამიტომ slice-ის აღება ზომაზე დამოკიდებული არ არის. `np.shares_memory(a, b)` გეტყვის, იკვეთება თუ არა ორი მასივი. პირობით ან პოზიციების სიით ამორჩევა ყოველთვის აკოპირებს, რადგან შედეგი აღარ არის თანაბრად განლაგებული.
:::

## მასივების შექმნა {#creating}

```python title="creating.py" runnable
import numpy as np

print(np.zeros(3))  # [0. 0. 0.]
print(np.arange(0, 10, 2))  # [0 2 4 6 8]
print(np.linspace(0, 1, 5))  # [0.   0.25 0.5  0.75 1.  ]

rng = np.random.default_rng(seed=1)
print(rng.integers(1, 7, size=5).size)  # 5
```

`arange` `range`-ივით მუშაობს, `linspace` კი შუალედს მნიშვნელობების მითითებულ რაოდენობად ყოფს. შემთხვევითი რიცხვების გენერატორი ფიქსირებული `seed`-ით ყოველ ჯერზე ერთსა და იმავე რიცხვებს იძლევა, რაც შედეგს გამეორებადს ხდის.

## ფორმა და ტიპი {#shape}

მასივს რამდენიმე განზომილება შეიძლება ჰქონდეს. ცხრილს სტრიქონები და სვეტები აქვს:

```python title="shape.py" runnable
import numpy as np

table = np.array([[1, 2, 3], [4, 5, 6]])

print(table.shape)  # (2, 3)
print(table.ndim, table.size)  # 2 6
print(table.dtype.kind)  # i
print(np.array([1.5, 2]).dtype)  # float64

print(np.arange(6).reshape(3, 2))
```

`shape` ჯერ სტრიქონებს იძლევა, შემდეგ სვეტებს. `reshape` იმავე მნიშვნელობებს ახალ ფორმაში ალაგებს. ელემენტების რაოდენობა უცვლელი უნდა დარჩეს.

## ამორჩევა {#selecting}

ინდექსები და slice-ები ისე მუშაობს, როგორც სიებში. ცხრილში სტრიქონი და სვეტი ერთ წყვილ ფრჩხილში ერთად იწერება:

```python title="indexing.py" runnable
import numpy as np

table = np.array([[1, 2, 3], [4, 5, 6], [7, 8, 9]])

print(table[0, 2])  # 3
print(table[1])  # [4 5 6]
print(table[:, 0])  # [1 4 7]
print(table[1:, 1:])
```

მხოლოდ ორწერტილი ნიშნავს "ყველას". `table[:, 0]` პირველი სვეტია.

## ამორჩევა პირობით {#masks}

შედარება `True`-სა და `False`-ის მასივს იძლევა, რომელსაც **mask** ჰქვია. ფრჩხილებში ის შესაბამის ელემენტებს ირჩევს:

```python title="masks.py" runnable
import numpy as np

temperatures = np.array([12, 25, 8, 31, 19])

print(temperatures > 20)  # [False  True False  True False]
print(temperatures[temperatures > 20])  # [25 31]
print((temperatures > 20).sum())  # 2

mild = (temperatures >= 10) & (temperatures <= 20)
print(temperatures[mild])  # [12 19]

print(np.where(temperatures > 20, "warm", "cool"))
```

პირობები ერთიანდება ნიშნებით `&` (და), `|` (ან) და `~` (არა), თითოეული ფრჩხილებში. `np.where` ორ მნიშვნელობას შორის ირჩევს.

## View მონაცემებს იზიარებს {#views}

სიის slice ასლია. მასივის slice კი იმავე მონაცემების **view**, ანუ ხედია:

```python title="views.py" runnable
import numpy as np

data = np.array([1, 2, 3, 4])

part = data[:2]
part[0] = 99
print(data)  # [99  2  3  4]

safe = data[:2].copy()
safe[0] = 0
print(data)  # [99  2  3  4]
```

ეს დიდ მონაცემებზე დროსა და მეხსიერებას ზოგავს. თუ ნაწილის დამოუკიდებლად შეცვლა გინდა, გამოიძახე `copy()`.

:::note[თუ JavaScript იცი]
- ყველაზე ახლო ნათესავი typed array-ა, მაგალითად `Float64Array`, მაგრამ NumPy-ს განზომილებებიც აქვს და ოპერატორებით ანგარიშიც.
- `map` საჭირო არ არის: `prices * 1.18` ცვლის `prices.map((p) => p * 1.18)`-ს.
- Typed array-ს `subarray`-იც ხედია, `slice` კი აკოპირებს. NumPy-ში ხედი ჩვეულებრივი slice-ია.
- `&&`-ისა და `||`-ის შესატყვისი აქ არ არის. მასივებისთვის `&` და `|` იწერება.
:::

## რეალურ პროგრამაში {#uses}

```python title="temperatures.py" runnable
import numpy as np

# rows: weeks, columns: Monday to Sunday
week = np.array([
    [14, 15, 13, 17, 19, 21, 20],
    [18, 16, 15, 15, 14, 17, 22],
])

print("hottest:", week.max())  # hottest: 22
print("weekend:", week[:, 5:].mean())  # weekend: 20.0
print("days above 18:", (week > 18).sum())  # days above 18: 4
print("in Fahrenheit:", (week[0] * 9 / 5 + 32).round())
```

## ხშირი შეცდომები {#mistakes}

:::mistake[and-ისა და or-ის გამოყენება]
`(a > 1) and (a < 5)` იწვევს `ValueError`-ს, რომელიც ბუნდოვან ჭეშმარიტობაზე მიუთითებს. გამოიყენე `&` და ყოველი პირობა ფრჩხილებში ჩასვი.
:::

:::mistake[View-ის შემთხვევით შეცვლა]
ფუნქცია, რომელიც თავისი პარამეტრის slice-ს ცვლის, გამომძახებლის მასივსაც ცვლის. ჯერ `copy()` გამოიყენე.
:::

:::mistake[ციკლი ელემენტებზე]
`for x in array` სიაზე გაშვებულ ციკლზე ნელია. მოძებნე ოპერაცია, რომელიც მთელ მასივზე მუშაობს.
:::

:::mistake[მასივის აწყობა append-ით]
ყოველი `np.append` ყველაფერს აკოპირებს. შეაგროვე სიაში და ბოლოს გამოიძახე `np.array`.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-standardize"}

::exercise{slug="py-predict-view"}

::exercise{slug="py-fix-mask"}

::exercise{slug="py-choose-selection"}

::exercise{slug="py-image-brightness"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
