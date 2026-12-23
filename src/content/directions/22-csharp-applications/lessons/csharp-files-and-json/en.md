---
title: Files and JSON
summary: Data that survives the end of the program. You will read and write text files, build paths that work on every system, and turn objects into JSON and back.
objectives:
  - Read and write text files with File
  - Build paths with Path and list folders with Directory
  - Convert objects to JSON and back with JsonSerializer
  - Deal with missing files and invalid data
---

## Why files {#why}

Variables are forgotten as soon as the program ends. Settings, a shopping list or the export for the accountant must be stored somewhere. The simplest place is a file, and the most common format for structured data is **JSON**: it is readable for people and understood by every programming language.

:::beginner
The class `File` reads and writes a whole file with one line:

```csharp title="text.cs" runnable
File.WriteAllText("note.txt", "Buy tea");
File.AppendAllText("note.txt", "\nBuy cake");

string text = File.ReadAllText("note.txt");
Console.WriteLine(text.Length); // 16

string[] lines = File.ReadAllLines("note.txt");
Console.WriteLine(lines[1]); // Buy cake
```

`WriteAllText` creates the file or **replaces** it. `AppendAllText` adds something at the end. `\n` is a line break.

Lists are written with one entry per line:

```csharp title="lines.cs" runnable
string[] cities = ["Tbilisi", "Batumi"];
File.WriteAllLines("cities.txt", cities);

foreach (string city in File.ReadAllLines("cities.txt"))
{
    Console.WriteLine(city.ToUpper());
}
```

Here in the browser, each run begins with an empty folder. On your computer, the files remain.
:::

:::deep

## Large files {#streams}

`ReadAllText` puts the whole file into memory. For a log of several gigabytes, that is too much. `File.ReadLines` gives the lines one by one, so that LINQ can stop early:

```csharp runnable
File.WriteAllLines("log.txt", Enumerable.Range(1, 1000).Select(i => i % 250 == 0 ? $"ERROR {i}" : $"ok {i}"));

string firstError = File.ReadLines("log.txt").First(line => line.StartsWith("ERROR"));
Console.WriteLine(firstError); // ERROR 250
```

If you write piece by piece, use a `StreamWriter` with `using`. Only when it is closed is everything certain to be in the file:

```csharp runnable
using (var writer = new StreamWriter("report.txt"))
{
    writer.WriteLine("Report");
    writer.WriteLine($"Total: {12.5m}");
}

Console.WriteLine(File.ReadAllLines("report.txt").Length); // 2
```

## Asynchronous {#async-files}

In a server or a program with a window, use the `Async` versions, so that nobody has to wait for the disk:

```csharp runnable
await File.WriteAllTextAsync("a.txt", "hello");
Console.WriteLine(await File.ReadAllTextAsync("a.txt")); // hello
```

## Replacing safely {#atomic}

If the computer crashes while writing, half a file is left. Therefore important data is first written to a second file, which then takes the place of the first:

```csharp runnable
File.WriteAllText("data.json", "old");

File.WriteAllText("data.json.tmp", "new");
File.Move("data.json.tmp", "data.json", overwrite: true);

Console.WriteLine(File.ReadAllText("data.json")); // new
```

## JSON without a class {#json-node}

If you need only one value from a large JSON text, `JsonNode` is enough:

```csharp runnable
using System.Text.Json.Nodes;

JsonNode? root = JsonNode.Parse("""{"user": {"name": "Nino", "tags": ["a", "b"]}}""");
Console.WriteLine(root?["user"]?["name"]); // Nino
Console.WriteLine(root?["user"]?["tags"]?.AsArray().Count); // 2
```
:::

## Paths and folders {#paths}

Windows separates folders with `\`, Linux and macOS with `/`. `Path.Combine` uses the right one:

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

`CreateDirectory` creates all missing folders and does not complain if they exist already.

## When something is missing {#errors}

A file can be missing, locked or damaged at any time. That is why exceptions belong to every access to a file:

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

If a missing file is quite normal, check first with `File.Exists`. The `catch` is still useful, since the file could disappear in between.

## Objects to JSON {#serialize}

`JsonSerializer` is found in `System.Text.Json`. `Serialize` makes text out of an object, and `Deserialize` an object out of text:

```csharp title="json.cs" runnable
using System.Text.Json;

var product = new Product("tea", 3.50m, ["hot", "green"]);

string json = JsonSerializer.Serialize(product);
Console.WriteLine(json); // {"Name":"tea","Price":3.50,"Tags":["hot","green"]}

Product? copy = JsonSerializer.Deserialize<Product>(json);
Console.WriteLine(copy?.Tags.Length); // 2

record Product(string Name, decimal Price, string[] Tags);
```

`Deserialize` may return `null`, because the JSON text could be `null`. The compiler therefore asks you to check.

## The names on the web {#options}

In JSON, names usually begin with a small letter. The options for the web take care of it, and `WriteIndented` makes the text easier to read:

```csharp title="options.cs" runnable
using System.Text.Json;

var options = new JsonSerializerOptions(JsonSerializerDefaults.Web) { WriteIndented = true };

string json = JsonSerializer.Serialize(new Settings("dark", 14), options);
Console.WriteLine(json);

Settings? settings = JsonSerializer.Deserialize<Settings>("""{"theme": "light", "fontSize": 12}""", options);
Console.WriteLine(settings); // Settings { Theme = light, FontSize = 12 }

record Settings(string Theme, int FontSize);
```

Create the options once and use them everywhere. Creating them again for each call is slow.

If the text is not valid JSON or a type does not fit, a `JsonException` is raised. It says where the problem is:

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

:::note[Coming from JavaScript]
- `File.ReadAllText` corresponds to `fs.readFileSync(path, "utf8")`, and `ReadAllTextAsync` to `fs.promises.readFile`.
- `JsonSerializer.Serialize` is `JSON.stringify`, and `Deserialize<T>` is `JSON.parse`, but with a type: numbers in text form are not accepted silently.
- `JSON.parse` keeps the names as they are. In C#, the names must match the properties. Without the web options, even large and small letters matter.
:::

## In a real program {#uses}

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

The rest of the program knows neither the file nor the format. If the settings move to a database one day, only this class changes.

## Common mistakes {#mistakes}

:::mistake[Paths put together with +]
`folder + "\\" + name` works only on Windows. `Path.Combine(folder, name)` works everywhere.
:::

:::mistake[Forgetting using]
Without `using`, a `StreamWriter` may keep the last lines in memory, and the file remains locked for others.
:::

:::mistake[Properties that stay empty]
If all values are `null` or 0 after `Deserialize`, the names probably do not match. Use `JsonSerializerDefaults.Web` for JSON from the web.
:::

:::mistake[Trusting file names from outside]
A name such as `../../secret.txt` leads out of your folder. Never combine a path with input from users without checking it; `Path.GetFileName(input)` removes the folders.
:::

## Practice {#practice}

::exercise{slug="cs-expense-totals"}

::exercise{slug="cs-predict-files"}

::exercise{slug="cs-fix-json-names"}

::exercise{slug="cs-choose-file-method"}

::exercise{slug="cs-todo-store"}

## Check your knowledge {#check}

::knowledge-check
