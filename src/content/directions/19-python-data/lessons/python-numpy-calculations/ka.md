---
title: გამოთვლები NumPy-ით
summary: საშუალო თითოეულ სტრიქონში, საშუალოსგან გადახრა, მთელი ცხრილის ფასები გამრავლებული რაოდენობებზე. იანგარიშებ ღერძის გასწვრივ, გააერთიანებ სხვადასხვა ფორმის მასივებს, დაამუშავებ გამოტოვებულ მნიშვნელობებს და შემთხვევითობის სიმულაციას გააკეთებ.
objectives:
  - ცხრილის შეჯამება სტრიქონებად ან სვეტებად axis-ით
  - სხვადასხვა ფორმის მასივების გაერთიანება broadcasting-ით
  - გამოტოვებული მნიშვნელობების დამუშავება nan-ით
  - დახარისხების, მატრიცების ნამრავლისა და შემთხვევითი რიცხვების გამოყენება
---

## რატომ ვიფიქროთ მთელი ცხრილებით {#why}

კითხვა "რამდენით შორდება თითოეული მოსწავლე კლასის საშუალოს თითოეულ საგანში?" ორ ჩადგმულ ციკლს ჰგავს. NumPy-ში ეს ერთი ხაზია. ვინც სტრიქონებით, სვეტებითა და ფორმებით ფიქრს ისწავლის, უფრო მოკლე პროგრამებს წერს, რომლებიც თან ბევრად სწრაფად მუშაობს.

:::beginner
ფუნქციები, როგორიცაა `sum` და `mean`, მთელ ცხრილს აჯამებს. `axis`-ით ამას ყოველი სვეტისთვის ან ყოველი სტრიქონისთვის აკეთებს:

```python title="axis.py" runnable
import numpy as np

# rows: pupils, columns: maths, history, music
grades = np.array([
    [8, 6, 10],
    [5, 9, 7],
])

print(grades.mean())  # 7.5
print(grades.mean(axis=0))  # [6.5 7.5 8.5]
print(grades.mean(axis=1))  # [8. 7.]
```

`axis=0` სტრიქონებს ქვემოთ ჩაუყვება, ამიტომ ყოველ **სვეტზე** თითო შედეგი რჩება. `axis=1` სვეტებს მიუყვება და ყოველ **სტრიქონზე** თითო შედეგი რჩება. დასამახსოვრებლად: დასახელებული ღერძი ქრება. ფორმიდან `(2, 3)` `axis=0` სამ მნიშვნელობას ტოვებს, `axis=1` კი ორს.

`argmax` უდიდესი მნიშვნელობის ნაცვლად მის პოზიციას იძლევა:

```python title="argmax.py" runnable
import numpy as np

names = np.array(["Nino", "Luka", "Ana"])
points = np.array([14, 21, 17])

best = points.argmax()
print(best, names[best])  # 1 Luka

order = points.argsort()[::-1]
print(names[order])  # ['Luka' 'Ana' 'Nino']
```

`argsort` პოზიციებს დახარისხებული თანმიმდევრობით იძლევა, `[::-1]` კი მათ აბრუნებს.
:::

:::deep

## Broadcasting-ის წესები {#rules}

NumPy ფორმებს მარჯვნიდან მარცხნივ ადარებს. ორი განზომილება ერთმანეთს ერგება, თუ ტოლია ან ერთ-ერთი 1-ია. მარცხნივ ნაკლული განზომილებები 1-ად ითვლება. 1 ზომის განზომილება იჭიმება, მონაცემების კოპირების გარეშე.

- `(4, 3)` და `(3,)` იძლევა `(4, 3)`-ს: სტრიქონი ყველა სტრიქონზე გამოიყენება
- `(4, 3)` და `(4, 1)` იძლევა `(4, 3)`-ს: სვეტი ყველა სვეტზე გამოიყენება
- `(4, 3)` და `(4,)` არ ერგება, რადგან 3 და 4 განსხვავდება

`keepdims=True` შეჯამებულ ღერძს 1 ზომით ტოვებს, რომ შედეგი კვლავ მოერგოს:

```python runnable
import numpy as np

table = np.array([[1, 3], [10, 30]])
shares = table / table.sum(axis=1, keepdims=True)

print(shares)
print(table.sum(axis=1).shape, table.sum(axis=1, keepdims=True).shape)  # (2,) (2, 1)
```

საშიში შემთხვევა კვადრატული ცხრილია: `(3, 3)` და `(3,)` ყოველთვის ერგება, მაშინაც, როცა სტრიქონების ნაცვლად სვეტებს გულისხმობდი. შეცდომა არ გაგაფრთხილებს.

## მანძილები ციკლების გარეშე {#distances}

დამატებითი ღერძით ერთი მასივის ყოველი ელემენტი მეორის ყოველ ელემენტს ხვდება:

```python runnable
import numpy as np

points = np.array([1, 4, 9])
print(np.abs(points[:, None] - points))
```

ფორმები `(3, 1)` და `(3,)` იძლევა `(3, 3)`-ს. დიდ მონაცემებზე მეხსიერებას მიაქციე ყურადღება: 100 000 წერტილის შემთხვევაში ამ ცხრილს ათი მილიარდი ჩანაწერი ექნებოდა.

## სიზუსტე {#precision}

`float64` დაახლოებით 16 ციფრს ინახავს. შედეგები `np.isclose`-ით ან `np.allclose`-ით შეადარე და არა `==`-ით. NumPy შეკრებისას წყვილ-წყვილად კრებს და ამიტომ ჩვეულებრივ ციკლზე ზუსტია.
:::

## სხვადასხვა ფორმის მასივები {#broadcasting}

ერთი რიცხვი ყველა ელემენტზე ვრცელდება. ასევე გამოიყენებს NumPy ერთ სტრიქონს ცხრილის ყველა სტრიქონზე. ამას **broadcasting** ჰქვია:

```python title="broadcasting.py" runnable
import numpy as np

grades = np.array([
    [8, 6, 10],
    [5, 9, 7],
])
subject_means = grades.mean(axis=0)

print(grades - subject_means)

bonus = np.array([[1], [0]])
print(grades + bonus)
```

პირველ გამოთვლაში სამი საშუალო ყოველ სტრიქონს აკლდება. მეორეში `bonus` სვეტია, რომელშიც თითო მოსწავლეს თითო მნიშვნელობა აქვს: პირველი ყოველ საგანში ერთი ქულით მეტს იღებს.

## გამოტოვებული მნიშვნელობები {#nan}

გამოტოვებული გაზომვა ინახება როგორც `np.nan`, "not a number". ის გადამდებია: მასთან ყოველი გამოთვლა ისევ `nan`-ს იძლევა. ფუნქციები, რომელთა სახელშიც `nan` წერია, მას გამოტოვებს:

```python title="nan.py" runnable
import numpy as np

measured = np.array([20.5, np.nan, 22.5])

print(measured.mean())  # nan
print(np.nanmean(measured))  # 21.5
print(np.isnan(measured).sum())  # 1
print(np.nan == np.nan)  # False
```

რადგან `nan` საკუთარი თავის ტოლიც კი არ არის, მას `np.isnan`-ით უნდა ეძებდე.

## სასარგებლო გამოთვლები {#statistics}

```python title="statistics.py" runnable
import numpy as np

sales = np.array([120, 95, 130, 150, 90, 400])

print(np.median(sales))  # 125.0
print(sales.mean().round(1))  # 164.2
print(np.percentile(sales, [25, 75]))
print(np.cumsum(sales))  # [120 215 345 495 585 985]
print(np.diff(sales))  # [-25  35  20 -60 310]
print(np.unique([3, 1, 3, 2]))  # [1 2 3]
```

ერთი უჩვეულო დღე საშუალოს მაღლა სწევს, მედიანა კი მას თითქმის ვერ ამჩნევს. ორივეს შეხედე.

## მატრიცების ნამრავლი {#matrices}

`*` ელემენტ-ელემენტ ამრავლებს. `@` მატრიცების ნამრავლია: ყოველი სტრიქონი სვეტზე მრავლდება და შედეგები იკრიბება:

```python title="matrix.py" runnable
import numpy as np

# rows: customers, columns: tea, cake
quantities = np.array([[2, 1], [0, 3]])
prices = np.array([3, 7])

print(quantities @ prices)  # [13 21]
```

პირველი მყიდველი იხდის 2-ჯერ 3-ს და დამატებით 1-ჯერ 7-ს. შიდა ზომები უნდა ემთხვეოდეს: `(2, 2)` და `(2,)`.

## შემთხვევითობა {#random}

```python title="simulation.py" runnable
import numpy as np

rng = np.random.default_rng(seed=7)
dice = rng.integers(1, 7, size=(100_000, 2))

seven = (dice.sum(axis=1) == 7).mean()
print(abs(seven - 1 / 6) < 0.01)  # True
```

ორი კამათლის ასი ათასი გაგორება: `True` 1-ად ითვლება, ამიტომ mask-ის საშუალო შვიდიანების წილია. ზუსტი ალბათობა 1/6-ია.

:::note[თუ JavaScript იცი]
- რიცხვების ცხრილების ჩაშენებული შესატყვისი არ არსებობს. JavaScript-ში `map`-სა და `reduce`-ს ჩადგამდი ერთმანეთში.
- `axis` წყვეტს, ორი ციკლიდან რომელი ქრება.
- `nan` ისე იქცევა, როგორც `NaN` JavaScript-ში, საკუთარ თავთან შედარების ჩათვლით.
- `Math.random`-ს seed-ს ვერ მიუთითებ. `default_rng(seed)` სიმულაციას გამეორებადს ხდის.
:::

## რეალურ პროგრამაში {#uses}

```python title="shops.py" runnable
import numpy as np

shops = np.array(["Tbilisi", "Batumi", "Kutaisi"])
# rows: shops, columns: quarters
sales = np.array([
    [120, 135, 150, 180],
    [60, 90, 140, 70],
    [50, 55, 52, 58],
])

total = sales.sum(axis=1)
growth = (sales[:, -1] / sales[:, 0] - 1) * 100

for i in total.argsort()[::-1]:
    print(f"{shops[i]:<8}{total[i]:>5}{growth[i]:>+7.0f} %")

strongest = sales.argmax(axis=1) + 1
print("best quarter:", strongest)  # best quarter: [4 3 4]
```

## ხშირი შეცდომები {#mistakes}

:::mistake[ღერძების არევა]
`axis=0` თითო შედეგს თითო სვეტზე იძლევა და არა სტრიქონზე. თუ ეჭვი გეპარება, დაბეჭდე შედეგის `shape`.
:::

:::mistake[ფორმები, რომლებიც არ ერგება]
შეტყობინება `operands could not be broadcast together with shapes (4,3) (4,)` ნიშნავს, რომ სვეტია საჭირო. დაწერე `values[:, None]` ან გამოიყენე `keepdims=True`.
:::

:::mistake[nan-ის ძებნა ==-ით]
`values == np.nan` ყოველთვის `False`-ია. გამოიყენე `np.isnan(values)`.
:::

:::mistake[*-ისა და @-ის არევა]
ორი კვადრატული ცხრილისთვის ორივე უშეცდომოდ მუშაობს, მაგრამ სხვადასხვა შედეგს იძლევა. `*` ელემენტ-ელემენტ ნამრავლია.
:::

## პრაქტიკა {#practice}

::exercise{slug="py-grade-report"}

::exercise{slug="py-predict-axis"}

::exercise{slug="py-fix-broadcast"}

::exercise{slug="py-shapes-that-fit"}

::exercise{slug="py-fill-gaps"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
