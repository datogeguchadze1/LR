---
title: Generic-ები
summary: int-ების სია, string-ისა და decimal-ის ლექსიკონი, generic ტიპებს თავიდანვე იყენებდი. ახლა თავად დაწერ მეთოდებსა და კლასებს, რომლებიც ნებისმიერ ტიპთან მუშაობს და მაინც კომპილატორის მიერ მოწმდება.
objectives:
  - Generic მეთოდებისა და კლასების დაწერა
  - ტიპის პარამეტრების შეზღუდვა where-ით
  - ახსნა, რატომ არის generic-ები object-ზე უსაფრთხო
  - ამოცნობა, როდის ღირს generic გადაწყვეტა
---

## რატომ დავწეროთ ერთხელ და გამოვიყენოთ ყველასთვის {#why}

მეთოდი, რომელიც რიცხვების მასივის ბოლო ელემენტს პოულობს, ზუსტად ისე გამოიყურება, როგორც ტექსტების მასივისთვის. Generic-ების გარეშე ორი გზა გვექნებოდა: ყოველი ტიპისთვის დაგვეკოპირებინა, ან `object`-ით გვემუშავა და კომპილატორის შემოწმებები დაგვეკარგა. **Generic-ები** ტიპს ღიად ტოვებს, სანამ მეთოდს არ გამოიყენებ.

:::beginner
კუთხოვან ფრჩხილებში ტიპის ადგილმჭერი წერია, ჩვეულებრივ `T`. კომპილატორი მას მეთოდის გამოძახებისას ავსებს:

```csharp title="generic-method.cs" runnable
T Last<T>(T[] items) => items[^1];

int number = Last([3, 7, 9]);
string word = Last(["tea", "cake"]);

Console.WriteLine(number); // 9
Console.WriteLine(word); // cake
```

პირველი გამოძახებისთვის `T` არის `int`, მეორისთვის კი `string`. კომპილატორი ამას არგუმენტებიდან ხედავს. სრულად დაწერაც შეგეძლო: `Last<int>([3, 7, 9])`.

ადგილმჭერი კლასსაც შეიძლება ჰქონდეს. ეს ყუთი წინა მნიშვნელობას იმახსოვრებს:

```csharp title="generic-class.cs" runnable
var box = new Box<string>("tea");
box.Replace("coffee");
Console.WriteLine($"{box.Value}, before: {box.Previous}"); // coffee, before: tea

var counter = new Box<int>(1);
counter.Replace(2);
Console.WriteLine(counter.Value + counter.Previous); // 3

class Box<T>(T value)
{
    public T Value { get; private set; } = value;
    public T Previous { get; private set; } = value;

    public void Replace(T value)
    {
        Previous = Value;
        Value = value;
    }
}
```

`Box<string>`-ში მხოლოდ ტექსტი ეტევა. `box.Replace(5)` კომპილატორის შეცდომა იქნებოდა.
:::

:::deep

## რა ხდება მუშაობისას {#runtime}

Generic-ები მხოლოდ კომპილატორის საქმე არ არის. Runtime-მა ნამდვილი ტიპი იცის, ამიტომ `typeof(T)` მუშაობს. მნიშვნელობის ტიპებისთვის, მაგალითად `int`-ისთვის, ის ცალკე მანქანურ კოდს ქმნის, ამიტომ `List<int>` რიცხვებს პირდაპირ ინახავს, ობიექტებში შეფუთვის გარეშე. ყველა მიმთითებლის ტიპისთვის ერთი ვერსია საკმარისია.

```csharp runnable
Console.WriteLine(new List<int>().GetType() == new List<string>().GetType()); // False
Console.WriteLine(NameOf<decimal>()); // Decimal

string NameOf<T>() => typeof(T).Name;
```

## კოვარიანტობა და კონტრავარიანტობა {#variance}

`List<string>` არ არის `List<object>`. წინააღმდეგ შემთხვევაში ვიღაც მასში რიცხვს დაამატებდა. `IEnumerable<string>` კი მხოლოდ იკითხება, ამიტომ მისი `IEnumerable<object>`-ად გამოყენება შეიძლება. ინტერფეისში ეს `out`-ით აღინიშნება:

```csharp runnable
List<string> words = ["tea", "cake"];
IEnumerable<object> things = words;
Console.WriteLine(things.Count()); // 2

IProducer<object> producer = new WordProducer();
Console.WriteLine(producer.Next()); // word

interface IProducer<out T>
{
    T Next();
}

class WordProducer : IProducer<string>
{
    public string Next() => "word";
}
```

`in` საპირისპიროს აღნიშნავს: ტიპის პარამეტრს, რომელსაც მხოლოდ იღებენ. `IComparer<object>`-ს ტექსტების შედარებაც შეუძლია.

## ანგარიში ნებისმიერი რიცხვითი ტიპით {#generic-math}

`INumber<T>` აღწერს ყველაფერს, რითაც ანგარიში შეიძლება:

```csharp runnable
using System.Numerics;

Console.WriteLine(Sum([1, 2, 3])); // 6
Console.WriteLine(Sum([1.5m, 2.25m])); // 3.75

T Sum<T>(IEnumerable<T> values) where T : INumber<T>
{
    T total = T.Zero;
    foreach (T value in values)
    {
        total += value;
    }
    return total;
}
```
:::

## რატომ არა object {#object}

`object`-ში ყველა ტიპი ეტევა. მაგრამ რაც იქიდან გამოდის, უკან უნდა გარდაიქმნას და შეცდომას მხოლოდ პროგრამის მუშაობისას შეამჩნევ:

```csharp title="object.cs" runnable
var items = new List<object> { "tea", 5 };

foreach (object item in items)
{
    string text = (string)item; // error
    Console.WriteLine(text);
}
```

`List<string>`-ის შემთხვევაში 5 სიაში ვერც მოხვდებოდა. შეცდომა იქ ჩნდება, სადაც დაუშვი, და არა სადღაც მოგვიანებით.

## ტიპების შეზღუდვა: where {#constraints}

Generic მეთოდის შიგნით კომპილატორმა `T`-ზე არაფერი იცის. ამიტომ მხოლოდ იმას უშვებს, რაც ყველა ტიპს შეუძლია. თუ მეტი გჭირდება, `where`-ით მოითხოვე:

```csharp title="constraint.cs" runnable
Console.WriteLine(Largest([3, 9, 4])); // 9
Console.WriteLine(Largest(["tea", "water", "cake"])); // water

T Largest<T>(T[] items) where T : IComparable<T>
{
    T largest = items[0];
    foreach (T item in items)
    {
        if (item.CompareTo(largest) > 0)
        {
            largest = item;
        }
    }
    return largest;
}
```

შეზღუდვის გარეშე `item.CompareTo` არ დაკომპილირდებოდა. ხოლო ვინც `Largest`-ს შეუდარებელი ტიპით გამოიძახებს, შეცდომას გამოძახების ადგილას მიიღებს.

| შეზღუდვა                  | რა უნდა იყოს T                               |
| ------------------------- | -------------------------------------------- |
| `where T : IShape`        | ტიპი, რომელიც ინტერფეისს ასრულებს            |
| `where T : Employee`      | ეს კლასი ან მისი მემკვიდრე                   |
| `where T : class`         | მიმთითებლის ტიპი                             |
| `where T : struct`        | მნიშვნელობის ტიპი                            |
| `where T : new()`         | ტიპი უპარამეტრო კონსტრუქტორით                |
| `where T : notnull`       | ტიპი `null`-ის გარეშე                        |

რამდენიმე შეზღუდვა მძიმით გამოიყოფა: `where T : class, IShape, new()`.

## რამდენიმე ტიპის პარამეტრი {#several}

თუ რამდენიმე ადგილმჭერია, მათ თავისთავად გასაგები სახელები ეძლევა:

```csharp title="several.cs" runnable
var cache = new Cache<string, int>(key =>
{
    Console.WriteLine($"calculating {key}");
    return key.Length;
});

Console.WriteLine(cache.Get("coffee"));
Console.WriteLine(cache.Get("coffee"));

class Cache<TKey, TValue>(Func<TKey, TValue> create) where TKey : notnull
{
    private readonly Dictionary<TKey, TValue> _values = [];

    public TValue Get(TKey key)
    {
        if (!_values.TryGetValue(key, out TValue? value))
        {
            value = create(key);
            _values[key] = value;
        }
        return value;
    }
}
```

`calculating coffee` მხოლოდ ერთხელ იბეჭდება. მეორე გამოძახება შენახულ მნიშვნელობას იღებს. ეს კლასი ერთნაირად მუშაობს ფასებისთვის, სურათებისა თუ თარგმანებისთვის.

## default და არარსებული მნიშვნელობა {#default}

`default` ტიპის ცარიელი მნიშვნელობაა: 0 რიცხვებისთვის, `false` `bool`-ისთვის და `null` მიმთითებლის ტიპებისთვის. თუ მეთოდს შეიძლება შედეგი არ ჰქონდეს, ეს `T?`-ით მონიშნე:

```csharp title="default.cs" runnable
Console.WriteLine(FirstOr([], 7)); // 7
Console.WriteLine(Find(["tea", "cake"], word => word.Length == 4)); // cake
Console.WriteLine(Find(["tea"], word => word.Length == 4) is null); // True

T FirstOr<T>(T[] items, T fallback) => items.Length > 0 ? items[0] : fallback;

T? Find<T>(IEnumerable<T> items, Func<T, bool> matches)
{
    foreach (T item in items)
    {
        if (matches(item))
        {
            return item;
        }
    }
    return default;
}
```

:::note[თუ JavaScript იცი]
- JavaScript-ში ყველა ფუნქცია ისედაც ყველაფერს იღებს. Generic-ები ამ თავისუფლებას გიბრუნებს, ოღონდ შემოწმებებით.
- ისინი TypeScript-ის generic-ებს ჰგავს. `where T : IShape` შეესაბამება `T extends Shape`-ს.
- TypeScript-ისგან განსხვავებით, ტიპები პროგრამის მუშაობისასაც არსებობს. `typeof(T)` და `item is T` მუშაობს.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="repository.cs" runnable
var products = new Repository<Product>();
products.Add(new Product(1, "tea"));
products.Add(new Product(2, "cake"));

Result<Product> found = products.Get(2);
Result<Product> missing = products.Get(9);
Console.WriteLine(found.Success ? found.Value?.Name : found.Error); // cake
Console.WriteLine(missing.Success ? missing.Value?.Name : missing.Error); // Product 9 not found

interface IEntity
{
    int Id { get; }
}

record Product(int Id, string Name) : IEntity;

record Result<T>(bool Success, T? Value, string? Error);

class Repository<T> where T : class, IEntity
{
    private readonly Dictionary<int, T> _items = [];

    public void Add(T item) => _items[item.Id] = item;

    public Result<T> Get(int id) =>
        _items.TryGetValue(id, out T? item)
            ? new Result<T>(true, item, null)
            : new Result<T>(false, null, $"{typeof(T).Name} {id} not found");
}
```

იგივე `Repository` მომხმარებლებისა და შეკვეთებისთვისაც მუშაობს, თუ მათ `Id` აქვს.

## ხშირი შეცდომები {#mistakes}

:::mistake[ნაადრევი generic]
ჯერ მეთოდი ერთი ტიპისთვის დაწერე. თუ მეორისთვისაც დაგჭირდება, generic გახადე. ადგილმჭერი, რომელიც ყოველთვის `int`-ია, კითხვას მხოლოდ ართულებს.
:::

:::mistake[T-ს ტიპის გამოკითხვა]
Generic მეთოდში `if (typeof(T) == typeof(int))` აჩვენებს, რომ ის ყველა ტიპს ერთნაირად არ ეპყრობა. მაშინ ორი ჩვეულებრივი მეთოდი სჯობს.
:::

:::mistake[შეზღუდვის დავიწყება]
"Operator '>' cannot be applied to operands of type 'T'" ნიშნავს, რომ კომპილატორმა `T`-ზე ძალიან ცოტა იცის. დაამატე `where T : IComparable<T>` და გამოიყენე `CompareTo`.
:::

:::mistake[მოლოდინი, რომ Cat-ების სია Animal-ების სიაა]
`List<Cat>`-ს `List<Animal>`-ად ვერ გადასცემ. თუ მეთოდი მხოლოდ კითხულობს, `IEnumerable<Animal>` მიიღოს.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-generic-stack"}

::exercise{slug="cs-predict-generic"}

::exercise{slug="cs-refactor-generic"}

::exercise{slug="cs-choose-constraint"}

::exercise{slug="cs-pagination"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
