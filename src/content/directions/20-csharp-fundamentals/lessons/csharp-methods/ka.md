---
title: მეთოდები
summary: დაარქვი კოდის ნაწილს სახელი და გამოიყენე, რამდენჯერაც გინდა. დაწერ მეთოდებს პარამეტრებითა და შედეგებით, დააყენებ ნაგულისხმევ მნიშვნელობებს, დააბრუნებ რამდენიმე მნიშვნელობას და გაიგებ, რომელ ცვლადებს ხედავს მეთოდი.
objectives:
  - პარამეტრებიანი მეთოდების დაწერა და გამოძახება
  - შედეგის დაბრუნება, ან რამდენიმესი ერთად tuple-ით
  - არასავალდებულო და სახელიანი არგუმენტების გამოყენება
  - ცვლადების ხილვადობისა და არგუმენტების გადაცემის გაგება
---

## რატომ მეთოდები {#why}

თუ ფასდაკლების გამოთვლა ხუთ ადგილას წერია, ცვლილებაც ხუთჯერ უნდა შეიტანო და ერთი აუცილებლად დაგავიწყდება. **მეთოდი** გამოთვლას ერთხელ შეიცავს, სახელით, რომელიც ამბობს, რას აკეთებს. მისი ცალკე შემოწმება შეიძლება, დანარჩენი პროგრამა კი ნაბიჯების სიასავით იკითხება.

:::beginner
ეს მეთოდი ფასს გადასახადს უმატებს:

```csharp title="method.cs" runnable
decimal AddTax(decimal price)
{
    return price * 1.18m;
}

Console.WriteLine(AddTax(100m)); // 118.00
Console.WriteLine(AddTax(50m)); // 59.00
```

მარცხნიდან მარჯვნივ:

- `decimal` შედეგის ტიპია.
- `AddTax` სახელია. C#-ში მეთოდების სახელები დიდი ასოთი იწყება.
- `decimal price` **პარამეტრია**, ცვლადი, რომელიც მნიშვნელობას გამოძახებიდან იღებს.
- `return` მეთოდს ამთავრებს და შედეგს აბრუნებს.

მეთოდს, რომელიც მხოლოდ რაღაცას აკეთებს და შედეგი არ აქვს, `void` ტიპი აქვს:

```csharp title="void.cs" runnable
void Greet(string name, string greeting)
{
    Console.WriteLine($"{greeting}, {name}!");
}

Greet("Nino", "Hello"); // Hello, Nino!
Greet("Luka", "Good morning"); // Good morning, Luka!
```

რამდენიმე პარამეტრი მძიმით გამოიყოფა. მნიშვნელობების თანმიმდევრობა უნდა ემთხვეოდეს.
:::

:::deep

## ლოკალური ფუნქციები და მეთოდები {#local-functions}

მკაცრად რომ ვთქვათ, მეთოდები კლასს ეკუთვნის. რაც პროგრამის ბრძანებებს შორის წერია, **ლოკალური ფუნქციებია** და კომპილატორი მათ მეთოდებად აქცევს. ამ გვერდზე ყველაფერი ორივეს ეხება, ერთი გამონაკლისით: **გადატვირთვა**, ანუ რამდენიმე მეთოდი ერთი სახელითა და სხვადასხვა პარამეტრით, მხოლოდ კლასში მუშაობს:

```csharp runnable
Console.WriteLine(Area.Of(3)); // 9
Console.WriteLine(Area.Of(3, 4)); // 12

static class Area
{
    public static int Of(int side) => side * side;

    public static int Of(int width, int height) => width * height;
}
```

ლოკალურ ფუნქციას თავის ირგვლივ არსებული პროგრამის ცვლადების გამოყენებაც შეუძლია. თუ წინ `static` უწერია, კომპილატორი ამას კრძალავს და ფუნქცია გარემოსგან დამოუკიდებელი ხდება.

## გამომძახებლის ცვლადის შეცვლა: ref და out {#ref-out}

ჩვეულებრივ მეთოდი მნიშვნელობის ასლს იღებს. `ref`-ით ის თავად ცვლადთან მუშაობს. `out` მსგავსია, მაგრამ მეთოდმა მნიშვნელობა აუცილებლად უნდა მიანიჭოს. ეს `TryParse`-დან იცი:

```csharp runnable
void Swap(ref int a, ref int b)
{
    (a, b) = (b, a);
}

int first = 1;
int second = 2;
Swap(ref first, ref second);
Console.WriteLine($"{first} {second}"); // 2 1
```

იშვიათად გამოიყენე. დაბრუნებული მნიშვნელობა უფრო ადვილი გასაგებია.

## რეკურსია {#recursion}

მეთოდს შეუძლია საკუთარი თავი გამოიძახოს, თუ არსებობს შემთხვევა, როცა ის ჩერდება:

```csharp runnable
int Factorial(int n) => n <= 1 ? 1 : n * Factorial(n - 1);

Console.WriteLine(Factorial(5)); // 120
```

ყოველი გამოძახება ცოტა მეხსიერებას იკავებს. თუ დასასრული არ არის, გამოძახებების მეხსიერება იწურება და პროგრამა წყდება. ამ `StackOverflowException`-ის დაჭერა შეუძლებელია.
:::

## მოკლე მეთოდები =>-ით {#expression-bodied}

თუ მეთოდი ერთი გამოსახულებისგან შედგება, `=>` ფიგურულ ფრჩხილებსა და `return`-ს ცვლის:

```csharp title="short.cs" runnable
double ToFahrenheit(double celsius) => celsius * 9 / 5 + 32;
bool IsEven(int number) => number % 2 == 0;

Console.WriteLine(ToFahrenheit(20)); // 68
Console.WriteLine(IsEven(7)); // False
```

## ადრე გამოსვლა {#early-return}

`return` მეთოდს მაშინვე ამთავრებს. თუ განსაკუთრებულ შემთხვევებს ჯერ შეამოწმებ, დანარჩენი მარტივი რჩება:

```csharp title="early-return.cs" runnable
string Describe(int stock)
{
    if (stock <= 0)
    {
        return "sold out";
    }
    if (stock < 5)
    {
        return "only a few left";
    }
    return "available";
}

Console.WriteLine(Describe(0)); // sold out
Console.WriteLine(Describe(3)); // only a few left
Console.WriteLine(Describe(20)); // available
```

შედეგიან მეთოდში ყოველმა გზამ რაღაც უნდა დააბრუნოს. ამას კომპილატორი ამოწმებს:

```csharp title="missing-return.cs" runnable
Console.WriteLine(Sign(5));

string Sign(int number) // error
{
    if (number < 0)
    {
        return "negative";
    }
}
```

"Not all code paths return a value" ნიშნავს, რომ 5-ისთვის შედეგი არ იქნებოდა.

## არასავალდებულო და სახელიანი არგუმენტები {#optional}

ნაგულისხმევმნიშვნელობიანი პარამეტრი გამოძახებაში შეგიძლია გამოტოვო. თუ წინ სახელს დაწერ, გამოძახება თავად ამბობს, რას ნიშნავს მნიშვნელობა:

```csharp title="optional.cs" runnable
string Price(decimal amount, string currency = "GEL", bool withTax = false)
{
    decimal total = withTax ? amount * 1.18m : amount;
    return $"{total:F2} {currency}";
}

Console.WriteLine(Price(10m)); // 10.00 GEL
Console.WriteLine(Price(10m, "EUR")); // 10.00 EUR
Console.WriteLine(Price(10m, withTax: true)); // 11.80 GEL
```

არასავალდებულო პარამეტრები ბოლოში დგას. `params` ნებისმიერი რაოდენობის მნიშვნელობას იღებს:

```csharp title="params.cs" runnable
int Sum(params int[] numbers) => numbers.Sum();

Console.WriteLine(Sum(1, 2, 3)); // 6
Console.WriteLine(Sum()); // 0
```

## რამდენიმე შედეგი: tuple {#tuples}

**Tuple** რამდენიმე მნიშვნელობას მრგვალ ფრჩხილებში აერთიანებს. გამომძახებელს მისი მაშინვე დაშლა შეუძლია:

```csharp title="tuple.cs" runnable
(int Min, int Max) Range(int[] numbers) => (numbers.Min(), numbers.Max());

var range = Range([14, 9, 21]);
Console.WriteLine(range.Max); // 21

(int low, int high) = Range([5, 3]);
Console.WriteLine($"{low} to {high}"); // 3 to 5
```

## რომელი ცვლადები ჩანს {#scope}

ცვლადი იმ ბლოკში ცოცხლობს, რომელშიც შეიქმნა, ანუ ფიგურულ ფრჩხილებს შორის. გარეთ ის არ არსებობს:

```csharp title="scope.cs" runnable
int Double(int number)
{
    int result = number * 2;
    return result;
}

Console.WriteLine(Double(4));
Console.WriteLine(result); // error
```

ეს უპირატესობაა: მეთოდს ცვლადების სახელების არჩევა ისე შეუძლია, რომ სხვებს ხელი არ შეუშალოს.

## რისი შეცვლა შეუძლია მეთოდს {#passing}

რიცხვი გადაცემისას **კოპირდება**. სიის შემთხვევაში მეთოდი იმავე სიაზე წვდომას იღებს:

```csharp title="passing.cs" runnable
void Change(int number, List<int> list)
{
    number = 100;
    list.Add(100);
}

int count = 1;
List<int> values = [1];
Change(count, values);

Console.WriteLine(count); // 1
Console.WriteLine(values.Count); // 2
```

მეთოდმა, რომელიც თავის არგუმენტებს ცვლის, ეს სახელით უნდა თქვას, მაგალითად `AddTo...` ან `Remove...`. ხშირად სჯობს ახალი სიის დაბრუნება.

:::note[თუ JavaScript იცი]
- პარამეტრებსა და შედეგებს ტიპები აქვს და არგუმენტების რაოდენობაც მოწმდება. გამოტოვებული არგუმენტი კომპილატორის შეცდომაა და არა `undefined`.
- სახელიანი არგუმენტები options ობიექტს ცვლის: `Price(10m, withTax: true)`.
- Tuple იმას აკეთებს, რასაც `return { min, max }`-ით ან `[min, max]`-ით გააკეთებდი.
- `params` შეესაბამება rest პარამეტრს `...numbers`.
- მეთოდების სახელები დიდი ასოთი იწყება: `AddTax` და არა `addTax`.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="checkout.cs" runnable
decimal[] basket = [24.90m, 60m, 32.50m];

decimal subtotal = basket.Sum();
decimal discount = Discount(subtotal, isMember: true);
decimal shipping = Shipping(subtotal - discount);

PrintLine("Subtotal", subtotal);
PrintLine("Discount", -discount);
PrintLine("Shipping", shipping);
PrintLine("Total", subtotal - discount + shipping);

decimal Discount(decimal amount, bool isMember = false)
{
    decimal rate = amount >= 100 ? 0.10m : 0m;
    return amount * (isMember ? rate + 0.05m : rate);
}

decimal Shipping(decimal amount) => amount >= 100 ? 0m : 7m;

void PrintLine(string label, decimal amount) => Console.WriteLine($"{label,-10}{amount,8:F2}");
```

ზედა ნაწილი შეჯამებასავით იკითხება, დეტალები კი ქვემოთაა. კომპილატორისთვის თანმიმდევრობას მნიშვნელობა არ აქვს: ფუნქციების გამოძახება მანამდეც შეიძლება, სანამ ისინი ფაილში გამოჩნდება.

## ხშირი შეცდომები {#mistakes}

:::mistake[შედეგის უგულებელყოფა]
`AddTax(price);` ითვლის და შედეგს აგდებს. დაწერე `decimal total = AddTax(price);`.
:::

:::mistake[დაბეჭდვა დაბრუნების ნაცვლად]
მეთოდს, რომელიც შედეგს ბეჭდავს, შემდეგ გამოთვლებში ვერ გამოიყენებ. დააბრუნე მნიშვნელობა და დაბეჭდვა გამომძახებელს მიანდე.
:::

:::mistake[ზედმეტად ბევრი საქმე]
თუ მეთოდის აღსაწერად სიტყვა "და" გჭირდება, მასში ალბათ ორი მეთოდია.
:::

:::mistake[ორი არეული პარამეტრი]
`Transfer(from, to)` ორი ტექსტით არასწორი თანმიმდევრობითაც კომპილირდება. სახელიანი არგუმენტები ასეთ გამოძახებებს უსაფრთხოს ხდის.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-shipping-method"}

::exercise{slug="cs-predict-passing"}

::exercise{slug="cs-refactor-greeting"}

::exercise{slug="cs-fill-method"}

::exercise{slug="cs-statistics-tuple"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
