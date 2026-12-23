---
title: ფაილები და JSON
summary: მონაცემები, რომლებიც პროგრამის დასრულების შემდეგაც რჩება. ტექსტურ ფაილებს წაიკითხავ და ჩაწერ, ყველა სისტემაზე მომუშავე ბილიკებს ააწყობ და ობიექტებს JSON-ად აქცევ და პირიქით.
objectives:
  - ტექსტური ფაილების წაკითხვა და ჩაწერა File-ით
  - ბილიკების აწყობა Path-ით და საქაღალდეების ჩამოთვლა Directory-ით
  - ობიექტების JSON-ად გარდაქმნა და პირიქით JsonSerializer-ით
  - არარსებულ ფაილებსა და არასწორ მონაცემებთან გამკლავება
---

## რატომ ფაილები {#why}

ცვლადები პროგრამის დასრულებისთანავე ივიწყება. პარამეტრები, საყიდლების სია ან ბუღალტრისთვის განკუთვნილი ანგარიში სადმე უნდა შეინახოს. უმარტივესი ადგილი ფაილია, სტრუქტურირებული მონაცემების ყველაზე გავრცელებული ფორმატი კი **JSON**: ის ადამიანისთვის წასაკითხია და ყველა პროგრამირების ენას ესმის.

:::beginner
კლასი `File` მთელ ფაილს ერთი ხაზით კითხულობს და წერს:

```csharp title="text.cs" runnable
File.WriteAllText("note.txt", "Buy tea");
File.AppendAllText("note.txt", "\nBuy cake");

string text = File.ReadAllText("note.txt");
Console.WriteLine(text.Length); // 16

string[] lines = File.ReadAllLines("note.txt");
Console.WriteLine(lines[1]); // Buy cake
```

`WriteAllText` ფაილს ქმნის ან **ცვლის**. `AppendAllText` ბოლოში ამატებს. `\n` ახალი ხაზია.

სიები თითო ხაზზე თითო ჩანაწერით იწერება:

```csharp title="lines.cs" runnable
string[] cities = ["Tbilisi", "Batumi"];
File.WriteAllLines("cities.txt", cities);

foreach (string city in File.ReadAllLines("cities.txt"))
{
    Console.WriteLine(city.ToUpper());
}
```

აქ, ბრაუზერში, ყოველი გაშვება ცარიელი საქაღალდით იწყება. შენს კომპიუტერზე ფაილები რჩება.
:::

:::deep

## დიდი ფაილები {#streams}

`ReadAllText` მთელ ფაილს მეხსიერებაში ათავსებს. რამდენიმეგიგაბაიტიანი ჟურნალისთვის ეს ზედმეტია. `File.ReadLines` ხაზებს სათითაოდ იძლევა, ამიტომ LINQ-ს ადრე გაჩერება შეუძლია:

```csharp runnable
File.WriteAllLines("log.txt", Enumerable.Range(1, 1000).Select(i => i % 250 == 0 ? $"ERROR {i}" : $"ok {i}"));

string firstError = File.ReadLines("log.txt").First(line => line.StartsWith("ERROR"));
Console.WriteLine(firstError); // ERROR 250
```

თუ ნაწილ-ნაწილ წერ, გამოიყენე `StreamWriter` `using`-თან ერთად. მხოლოდ დახურვის შემდეგ არის ყველაფერი ნამდვილად ფაილში:

```csharp runnable
using (var writer = new StreamWriter("report.txt"))
{
    writer.WriteLine("Report");
    writer.WriteLine($"Total: {12.5m}");
}

Console.WriteLine(File.ReadAllLines("report.txt").Length); // 2
```

## ასინქრონულად {#async-files}

სერვერზე ან ფანჯრიან პროგრამაში გამოიყენე `Async` ვერსიები, რომ დისკს არავინ ელოდოს:

```csharp runnable
await File.WriteAllTextAsync("a.txt", "hello");
Console.WriteLine(await File.ReadAllTextAsync("a.txt")); // hello
```

## უსაფრთხო ჩანაცვლება {#atomic}

თუ კომპიუტერი ჩაწერისას გაითიშა, ნახევარი ფაილი რჩება. ამიტომ მნიშვნელოვანი მონაცემები ჯერ მეორე ფაილში იწერება, რომელიც შემდეგ პირველის ადგილს იკავებს:

```csharp runnable
File.WriteAllText("data.json", "old");

File.WriteAllText("data.json.tmp", "new");
File.Move("data.json.tmp", "data.json", overwrite: true);

Console.WriteLine(File.ReadAllText("data.json")); // new
```

## JSON კლასის გარეშე {#json-node}

თუ დიდი JSON ტექსტიდან მხოლოდ ერთი მნიშვნელობა გჭირდება, `JsonNode` საკმარისია:

```csharp runnable
using System.Text.Json.Nodes;

JsonNode? root = JsonNode.Parse("""{"user": {"name": "Nino", "tags": ["a", "b"]}}""");
Console.WriteLine(root?["user"]?["name"]); // Nino
Console.WriteLine(root?["user"]?["tags"]?.AsArray().Count); // 2
```
:::

## ბილიკები და საქაღალდეები {#paths}

Windows საქაღალდეებს `\`-ით გამოყოფს, Linux და macOS კი `/`-ით. `Path.Combine` სწორს იყენებს:

```csharp title="paths.cs" runnable
string folder = Path.Combine("data", "2026");
Directory.CreateDirectory(folder);

string file = Path.Combine(folder, "report.csv");
File.WriteAllText(file, "name,price");

Console.WriteLine(Path.GetFileName(file)); // report.csv
Console.WriteLine(Path.GetExtension(file)); // .csv
Console.WriteLine(Path.GetFileNameWithoutExtension(file)); // report
Console.WriteLine(File.Exists(file)); // True
Console.WriteLine(Directory.GetFiles(folder, "*.csv").Length); // 1
```

`CreateDirectory` ყველა არარსებულ საქაღალდეს ქმნის და არ წუწუნებს, თუ ისინი უკვე არსებობს.

## როცა რაღაც აკლია {#errors}

ფაილი ნებისმიერ დროს შეიძლება არ არსებობდეს, დაბლოკილი ან დაზიანებული იყოს. ამიტომ ფაილთან ყოველ მიმართვას გამონაკლისები ახლავს:

```csharp title="missing.cs" runnable
try
{
    Console.WriteLine(File.ReadAllText("settings.txt"));
}
catch (FileNotFoundException)
{
    Console.WriteLine("no settings yet, using the defaults"); // no settings yet, using the defaults
}
```

თუ ფაილის არარსებობა სრულიად ჩვეულებრივია, ჯერ `File.Exists`-ით შეამოწმე. `catch` მაინც სასარგებლოა, რადგან ფაილი ამასობაში შეიძლება გაქრეს.

## ობიექტებიდან JSON-ში {#serialize}

`JsonSerializer` `System.Text.Json`-შია. `Serialize` ობიექტიდან ტექსტს ქმნის, `Deserialize` კი ტექსტიდან ობიექტს:

```csharp title="json.cs" runnable
using System.Text.Json;

var product = new Product("tea", 3.50m, ["hot", "green"]);

string json = JsonSerializer.Serialize(product);
Console.WriteLine(json); // {"Name":"tea","Price":3.50,"Tags":["hot","green"]}

Product? copy = JsonSerializer.Deserialize<Product>(json);
Console.WriteLine(copy?.Tags.Length); // 2

record Product(string Name, decimal Price, string[] Tags);
```

`Deserialize`-მა შეიძლება `null` დააბრუნოს, რადგან JSON ტექსტი შეიძლება `null` იყოს. ამიტომ კომპილატორი შემოწმებას გთხოვს.

## სახელები ვებში {#options}

JSON-ში სახელები ჩვეულებრივ პატარა ასოთი იწყება. ვებისთვის განკუთვნილი პარამეტრები ამაზე ზრუნავს, `WriteIndented` კი ტექსტს უფრო წასაკითხს ხდის:

```csharp title="options.cs" runnable
using System.Text.Json;

var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = true };

string json = JsonSerializer.Serialize(new Settings("dark", 14), options);
Console.WriteLine(json);

Settings? settings = JsonSerializer.Deserialize<Settings>("""{"theme": "light", "fontSize": 12}""", options);
Console.WriteLine(settings); // Settings { Theme = light, FontSize = 12 }

record Settings(string Theme, int FontSize);
```

პარამეტრები ერთხელ შექმენი და ყველგან გამოიყენე. ყოველი გამოძახებისას მათი ხელახლა შექმნა ნელია.

თუ ტექსტი სწორი JSON არ არის ან ტიპი არ ემთხვევა, ხდება `JsonException`. ის ამბობს, სად არის პრობლემა:

```csharp title="invalid.cs" runnable
using System.Text.Json;

try
{
    JsonSerializer.Deserialize<int[]>("[1, 2, \"three\"]");
}
catch (JsonException exception)
{
    Console.WriteLine(exception.Path); // $[2]
}
```

:::note[თუ JavaScript იცი]
- `File.ReadAllText` შეესაბამება `fs.readFileSync(path, "utf8")`-ს, `ReadAllTextAsync` კი `fs.promises.readFile`-ს.
- `JsonSerializer.Serialize` არის `JSON.stringify`, `Deserialize<T>` კი `JSON.parse`, ოღონდ ტიპით: ტექსტად ჩაწერილი რიცხვები ჩუმად არ მიიღება.
- `JSON.parse` სახელებს უცვლელად ტოვებს. C#-ში სახელები თვისებებს უნდა ემთხვეოდეს. ვებ პარამეტრების გარეშე დიდ და პატარა ასოებსაც კი აქვს მნიშვნელობა.
:::

## რეალურ პროგრამაში {#uses}

```csharp title="settings.cs" runnable
using System.Text.Json;

var store = new SettingsStore("settings.json");
Settings settings = store.Load();
Console.WriteLine(settings.Theme); // light

store.Save(settings with { Theme = "dark" });
Console.WriteLine(store.Load().Theme); // dark

File.WriteAllText("settings.json", "{ damaged");
Console.WriteLine(store.Load().Theme); // light

record Settings(string Theme = "light", int FontSize = 14);

class SettingsStore(string path)
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web) { WriteIndented = true };

    public Settings Load()
    {
        if (!File.Exists(path))
        {
            return new Settings();
        }
        try
        {
            return JsonSerializer.Deserialize<Settings>(File.ReadAllText(path), Options) ?? new Settings();
        }
        catch (JsonException)
        {
            return new Settings();
        }
    }

    public void Save(Settings settings) => File.WriteAllText(path, JsonSerializer.Serialize(settings, Options));
}
```

პროგრამის დანარჩენმა ნაწილმა არც ფაილი იცის და არც ფორმატი. თუ პარამეტრები ერთ დღეს მონაცემთა ბაზაში გადავა, მხოლოდ ეს კლასი შეიცვლება.

## ხშირი შეცდომები {#mistakes}

:::mistake[ბილიკების აწყობა +-ით]
`folder + "\\" + name` მხოლოდ Windows-ზე მუშაობს. `Path.Combine(folder, name)` ყველგან მუშაობს.
:::

:::mistake[using-ის დავიწყება]
`using`-ის გარეშე `StreamWriter`-მა ბოლო ხაზები შეიძლება მეხსიერებაში დატოვოს, ფაილი კი სხვებისთვის დაბლოკილი რჩება.
:::

:::mistake[თვისებები, რომლებიც ცარიელი რჩება]
თუ `Deserialize`-ის შემდეგ ყველა მნიშვნელობა `null` ან 0-ია, სახელები ალბათ არ ემთხვევა. ვებიდან მიღებული JSON-ისთვის გამოიყენე `JsonSerializerDefaults.Web`.
:::

:::mistake[გარედან მოსული ფაილის სახელების ნდობა]
სახელს `../../secret.txt` შენი საქაღალდის გარეთ გავყავართ. მომხმარებლის შეყვანილი ტექსტი შემოწმების გარეშე არასდროს ჩართო ბილიკში; `Path.GetFileName(input)` საქაღალდეებს აშორებს.
:::

## პრაქტიკა {#practice}

::exercise{slug="cs-expense-totals"}

::exercise{slug="cs-predict-files"}

::exercise{slug="cs-fix-json-names"}

::exercise{slug="cs-choose-file-method"}

::exercise{slug="cs-todo-store"}

## შეამოწმე ცოდნა {#check}

::knowledge-check
