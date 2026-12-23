using System.Diagnostics;
using System.Reflection;
using System.Reflection.Metadata;
using System.Reflection.Metadata.Ecma335;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Loader;
using System.Text;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;
using Microsoft.CodeAnalysis.CSharp.Syntax;
using Microsoft.CodeAnalysis.Emit;

// Nothing to do at the start: JavaScript calls Runner.WarmUp and Runner.Run.
return;

/// <summary>Compiles and runs lesson snippets and the tests of exercises with Roslyn, the real C# compiler.</summary>
public static partial class Runner
{
    const string Usings = """
        global using System;
        global using System.Collections.Generic;
        global using System.IO;
        global using System.Linq;
        global using System.Net.Http;
        global using System.Threading;
        global using System.Threading.Tasks;
        """;

    const int MaxEntries = 500;
    const int MaxText = 4000;
    const int MaxErrors = 10;

    static readonly CSharpParseOptions Parse = new(LanguageVersion.Latest);
    static readonly List<MetadataReference> References = LoadReferences();
    static Type? kit;
    static MetadataReference? kitReference;
    static int counter;

    static Stream Resource(string name) => typeof(Runner).Assembly.GetManifestResourceStream(name)!;

    static List<MetadataReference> LoadReferences() =>
        [.. typeof(Runner).Assembly.GetManifestResourceNames().Where(n => n.StartsWith("ref/"))
            .Select(n => (MetadataReference)MetadataReference.CreateFromStream(Resource(n)))];

    /// <summary>The first compilation takes seconds. This makes it part of loading, not of the time of a program.</summary>
    [JSExport]
    internal static async Task WarmUp()
    {
        await Run("""{"code":"var a = new List<int> { 1, 2 }; foreach (var x in a.Where(n => n > 1)) Console.WriteLine($\"{x}\");","tests":[{"id":"","name":"","kind":"unit","code":"ExpectEqual(Output, \"2\");"}]}""");
    }

    [JSExport]
    internal static async Task<string> Run(string requestJson)
    {
        var request = JsonNode.Parse(requestJson)!;
        var code = ((string)request["code"]!).Replace("\r\n", "\n");
        var tests = request["tests"]?.AsArray().Select(t => new Test(
            (string)t!["id"]!, (string)t["name"]!, (string?)t["kind"] ?? "unit", (string)t["code"]!)).ToList();
        var response = new JsonObject();
        var console = new Log();
        var watch = Stopwatch.StartNew();

        var folder = Directory.CreateTempSubdirectory("run").FullName;
        var (oldOut, oldError, oldFolder) = (Console.Out, Console.Error, Directory.GetCurrentDirectory());
        Directory.SetCurrentDirectory(folder);
        try
        {
            await Execute(code, tests, response, console);
        }
        finally
        {
            Console.SetOut(oldOut);
            Console.SetError(oldError);
            Directory.SetCurrentDirectory(oldFolder);
            Directory.Delete(folder, true);
        }
        response["console"] = console.Result();
        response["durationMs"] = watch.ElapsedMilliseconds;
        return response.ToJsonString();
    }

    record Test(string Id, string Name, string Kind, string Code);

    static async Task Execute(string code, List<Test>? tests, JsonObject response, Log console)
    {
        var files = Split(code);
        var trees = files.Select(f => Tree(f.Text, f.Name)).ToList();
        var program = Compile(trees, tests is null ? OutputKind.ConsoleApplication : null);
        // Exercises often ask for a function that only the tests call.
        foreach (var warning in program.Warnings.Where(w => tests is null || !w.Contains(" CS8321:"))) console.Add("warn", warning);

        var outcomes = new Dictionary<string, JsonObject>();
        var input = InputLines(code);
        if (program.Errors.Count > 0)
        {
            var first = program.Errors[0];
            response["error"] = new JsonObject
            {
                ["name"] = first.Id,
                ["message"] = first.GetMessage(),
                ["line"] = first.Location.GetMappedLineSpan().StartLinePosition.Line + 1,
                ["traceback"] = string.Join("\n", program.Errors.Take(MaxErrors).Select(Describe)),
            };
        }
        else if (tests is null)
        {
            if (await Start(Load(program), input, console) is { } error) response["error"] = Describe(error);
        }

        if (tests is null) return;
        LoadKit();
        SetKit("Source", code);
        SetKit("Nodes", (Func<string, int>)(kind => trees.Sum(t => t.GetRoot().DescendantNodes().Count(n => n.Kind().ToString() == kind))));

        foreach (var test in tests.Where(t => t.Kind == "static"))
            outcomes[test.Id] = await RunTest(Compile([TestTree([test], false)], OutputKind.DynamicallyLinkedLibrary, true), 0, test);

        var units = tests.Where(t => t.Kind != "static").ToList();
        if (response["error"] is JsonObject failure)
        {
            foreach (var test in units) outcomes[test.Id] = Outcome(test, $"{failure["name"]}: {failure["message"]} (line {failure["line"]})");
        }
        else if (units.Count > 0)
        {
            // Functions of the main file become methods, so that tests can call them.
            var lifted = trees.SelectMany((t, i) => Lift(t, files[i])).ToList();
            var usable = Compile(lifted, null).Errors.Count == 0 ? lifted : trees;
            var together = Compile([.. usable, TestTree(units, true), .. ProgramClass(usable)], null, true);
            if (together.Errors.Count == 0)
            {
                await RunUnits(together, units, input, console, response, outcomes, true);
            }
            else
            {
                // One test does not compile, for example because a method is missing. The others still count.
                for (var i = 0; i < units.Count; i++)
                {
                    var alone = Compile([.. usable, TestTree([units[i]], true), .. ProgramClass(usable)], null, true);
                    if (alone.Errors.Count > 0) outcomes[units[i].Id] = Outcome(units[i], alone.Errors[0].GetMessage());
                    else await RunUnits(alone, [units[i]], input, console, response, outcomes, console.Count == 0);
                }
            }
        }
        response["tests"] = new JsonArray([.. tests.Select(t => outcomes[t.Id])]);
    }

    static async Task RunUnits(Compiled compiled, List<Test> units, string[] input, Log console,
        JsonObject response, Dictionary<string, JsonObject> outcomes, bool log)
    {
        var assembly = Load(compiled);
        var shown = !log;
        async Task<string> Again(string[] lines)
        {
            // The output panel shows the first run of a program that is started by its tests.
            var own = new Log();
            var error = await Start(assembly, lines, own);
            if (!shown) { console.AddAll(own); shown = true; }
            // Later output of the test itself is not part of the program.
            Quiet();
            if (error is not null) System.Runtime.ExceptionServices.ExceptionDispatchInfo.Throw(error);
            return own.Text();
        }
        SetKit("Runner", (Func<string[], Task<string>>)Again);

        // A program that waits for input is only started by its tests.
        if (!units.Any(t => t.Code.Contains("RunWith(")))
        {
            var own = new Log();
            var error = await Start(assembly, input, own);
            if (log) console.AddAll(own);
            SetKit("Output", own.Text());
            if (error is not null)
            {
                var info = Describe(error);
                response["error"] ??= info.DeepClone();
                foreach (var test in units) outcomes[test.Id] = Outcome(test, Message(error));
                return;
            }
        }
        Quiet();
        for (var i = 0; i < units.Count; i++) outcomes[units[i].Id] = await RunTest(compiled, i, units[i], assembly);
    }

    static void Quiet()
    {
        Console.SetOut(TextWriter.Null);
        Console.SetError(TextWriter.Null);
    }

    static JsonObject Outcome(Test test, string? message = null)
    {
        var outcome = new JsonObject { ["id"] = test.Id, ["name"] = test.Name, ["passed"] = message is null };
        if (message is not null) outcome["message"] = message;
        return outcome;
    }

    static async Task<JsonObject> RunTest(Compiled compiled, int index, Test test, Assembly? assembly = null)
    {
        if (compiled.Errors.Count > 0) return Outcome(test, compiled.Errors[0].GetMessage());
        try
        {
            await (Task)(assembly ?? Load(compiled)).GetType("Tests__")!.GetMethod("Run" + index)!.Invoke(null, null)!;
            return Outcome(test);
        }
        catch (Exception thrown)
        {
            var error = Unwrap(thrown);
            if (error.GetType().FullName != "TestKit+Failed") return Outcome(test, Message(error));
            var outcome = Outcome(test, error.Message);
            foreach (var name in new[] { "Expected", "Actual" })
                if (error.GetType().GetProperty(name)!.GetValue(error) is string value) outcome[name.ToLowerInvariant()] = value;
            return outcome;
        }
    }

    // Compiling ---------------------------------------------------------------

    record Compiled(byte[] Image, byte[] Symbols, List<Diagnostic> Errors, List<string> Warnings);

    [GeneratedRegex(@"^// file: ([\w./-]+\.cs)[ \t]*$", RegexOptions.Multiline)]
    private static partial Regex FileMark();

    [GeneratedRegex(@"^// input: ?(.*)$", RegexOptions.Multiline)]
    private static partial Regex InputMark();

    static string[] InputLines(string code) => [.. InputMark().Matches(code).Select(m => m.Groups[1].Value)];

    /// <summary>The files of a program. Blank lines keep the line numbers of the editor.</summary>
    static List<(string Name, string Text)> Split(string code)
    {
        var marks = FileMark().Matches(code);
        if (marks.Count == 0) return [("Program.cs", code)];
        return [.. marks.Select((mark, i) =>
        {
            var end = i + 1 < marks.Count ? marks[i + 1].Index : code.Length;
            return (mark.Groups[1].Value, new string('\n', code.AsSpan(0, mark.Index).Count('\n')) + code[mark.Index..end]);
        })];
    }

    /// <summary>
    /// The checksum is made up. Without it, the compiler calculates one in another thread,
    /// which does not exist here, and waits for it forever.
    /// </summary>
    static SyntaxTree Tree(string text, string name) => CSharpSyntaxTree.ParseText(
        $"#pragma checksum \"{name}\" \"{{8829d00f-11b8-4213-878b-770e8597ac16}}\" \"{new string('0', 64)}\"\n#line 1 \"{name}\"\n{text}", Parse);

    static Compiled Compile(List<SyntaxTree> trees, OutputKind? kind, bool withKit = false)
    {
        kind ??= trees.Any(HasEntryPoint) ? OutputKind.ConsoleApplication : OutputKind.DynamicallyLinkedLibrary;
        var options = new CSharpCompilationOptions(kind.Value, concurrentBuild: false, allowUnsafe: true,
            optimizationLevel: OptimizationLevel.Debug, nullableContextOptions: NullableContextOptions.Enable);
        var compilation = CSharpCompilation.Create($"Program{counter++}", [CSharpSyntaxTree.ParseText(Usings, Parse), .. trees],
            withKit ? [.. References, kitReference!] : References, options);
        using var image = new MemoryStream();
        using var symbols = new MemoryStream();
        var result = compilation.Emit(image, symbols, options: new EmitOptions(debugInformationFormat: DebugInformationFormat.PortablePdb));
        var all = result.Diagnostics.OrderBy(d => d.Location.GetMappedLineSpan().Path).ThenBy(d => d.Location.SourceSpan.Start).ToList();
        return new(image.ToArray(), symbols.ToArray(),
            [.. all.Where(d => d.Severity == DiagnosticSeverity.Error)],
            [.. all.Where(d => d.Severity == DiagnosticSeverity.Warning).Select(Describe)]);
    }

    static string Describe(Diagnostic diagnostic)
    {
        var place = diagnostic.Location.GetMappedLineSpan();
        var kind = diagnostic.Severity == DiagnosticSeverity.Error ? "error" : "warning";
        var where = place.IsValid ? $"{place.Path}({place.StartLinePosition.Line + 1},{place.StartLinePosition.Character + 1}): " : "";
        return $"{where}{kind} {diagnostic.Id}: {diagnostic.GetMessage()}";
    }

    static bool HasTopLevel(SyntaxTree tree) => tree.GetCompilationUnitRoot().Members.OfType<GlobalStatementSyntax>().Any();

    static bool HasEntryPoint(SyntaxTree tree) => HasTopLevel(tree) || tree.GetRoot().DescendantNodes().OfType<MethodDeclarationSyntax>()
        .Any(m => m.Identifier.Text == "Main" && m.Modifiers.Any(SyntaxKind.StaticKeyword));

    /// <summary>Tests contain `using static Program`, so this class must exist.</summary>
    static IEnumerable<SyntaxTree> ProgramClass(List<SyntaxTree> trees)
    {
        var exists = trees.Any(t => HasTopLevel(t) ||
            t.GetCompilationUnitRoot().Members.OfType<ClassDeclarationSyntax>().Any(c => c.Identifier.Text == "Program"));
        if (!exists) yield return CSharpSyntaxTree.ParseText("static class Program { }", Parse);
    }

    /// <summary>
    /// Moves the functions between the top-level statements into the class Program. Everything keeps its line.
    /// </summary>
    static IEnumerable<SyntaxTree> Lift(SyntaxTree tree, (string Name, string Text) file)
    {
        var root = tree.GetCompilationUnitRoot();
        var functions = root.Members.OfType<GlobalStatementSyntax>().Select(g => g.Statement).OfType<LocalFunctionStatementSyntax>().ToList();
        if (functions.Count == 0) return [tree];
        var offset = tree.Length - file.Text.Length;
        var rest = new StringBuilder(file.Text);
        var moved = new StringBuilder();
        var usings = string.Concat(root.Usings.Select(u => u.ToString().Replace("\n", " ")));
        moved.Append(usings).Append("partial class Program {");
        var line = 0;
        foreach (var function in functions)
        {
            var start = function.Span.Start - offset;
            for (var i = start; i < function.Span.End - offset; i++)
                if (rest[i] != '\n') rest[i] = ' ';
            var startLine = file.Text.AsSpan(0, start).Count('\n');
            moved.Append('\n', startLine - line);
            moved.Append(" internal ").Append(function.Modifiers.Any(SyntaxKind.StaticKeyword) ? "" : "static ").Append(function);
            line = startLine + function.ToString().AsSpan().Count('\n');
        }
        moved.Append(" }");
        // The main file needs at least one statement.
        if (root.Members.OfType<GlobalStatementSyntax>().Count() == functions.Count)
        {
            var end = functions[^1].Span.End - offset;
            (rest[end - 2], rest[end - 1]) = ('{', '}');
        }
        var second = CSharpSyntaxTree.ParseText($"#line 1 \"{file.Name}\"\n{moved}", Parse);
        return [Tree(rest.ToString(), file.Name), second];
    }

    static SyntaxTree TestTree(List<Test> tests, bool withProgram)
    {
        var text = new StringBuilder("using static TestKit;\n");
        if (withProgram) text.Append("using static Program;\n");
        text.Append("#pragma warning disable\npublic static class Tests__ {\n");
        for (var i = 0; i < tests.Count; i++)
            text.Append($"public static async Task Run{i}() {{\n{tests[i].Code}\n}}\n");
        return CSharpSyntaxTree.ParseText(text.Append('}').ToString(), Parse);
    }

    static Assembly Load(Compiled compiled)
    {
        if (compiled.Errors.Count > 0) throw new InvalidOperationException(compiled.Errors[0].ToString());
        var assembly = AssemblyLoadContext.Default.LoadFromStream(new MemoryStream(compiled.Image));
        symbols[assembly] = compiled.Symbols;
        return assembly;
    }

    static void LoadKit()
    {
        if (kit is not null) return;
        var image = new MemoryStream();
        Resource("TestKit.dll").CopyTo(image);
        kitReference = MetadataReference.CreateFromImage(image.ToArray());
        image.Position = 0;
        kit = AssemblyLoadContext.Default.LoadFromStream(image).GetType("TestKit")!;
    }

    static void SetKit(string name, object value)
    {
        if (kit!.GetField(name) is { } field) field.SetValue(null, value);
        else kit.GetProperty(name)!.SetValue(null, value);
    }

    // Running -----------------------------------------------------------------

    /// <summary>Runs the program. Returns the exception that ended it, if any.</summary>
    static async Task<Exception?> Start(Assembly assembly, string[] input, Log log)
    {
        if (assembly.EntryPoint is not { } entry) return null;
        // The entry point of an async program waits for its task, which would block the only thread.
        var main = entry.DeclaringType!.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
            .FirstOrDefault(m => typeof(Task).IsAssignableFrom(m.ReturnType) && m.Name is "Main" or "<Main>$") ?? entry;
        Console.SetOut(new LineWriter(log, "log"));
        Console.SetError(new LineWriter(log, "error"));
        Console.SetIn(new StringReader(string.Join("\n", input)));
        try
        {
            if (main.Invoke(null, main.GetParameters().Length == 0 ? null : [Array.Empty<string>()]) is Task task) await task;
            return null;
        }
        catch (Exception error)
        {
            return Unwrap(error);
        }
        finally
        {
            Console.Out.Flush();
            Console.Error.Flush();
        }
    }

    static Exception Unwrap(Exception error) => error is TargetInvocationException { InnerException: { } inner } ? inner : error;

    /// <summary>The runtime in the browser does not read symbols, so stack traces have no line numbers of their own.</summary>
    static readonly Dictionary<Assembly, byte[]> symbols = [];

    static (string File, int Line)? Place(MethodBase method, int offset)
    {
        if (!symbols.TryGetValue(method.Module.Assembly, out var bytes)) return null;
        using var provider = MetadataReaderProvider.FromPortablePdbStream(new MemoryStream(bytes));
        var reader = provider.GetMetadataReader();
        var handle = MetadataTokens.MethodDefinitionHandle(method.MetadataToken & 0xFFFFFF).ToDebugInformationHandle();
        var points = reader.GetMethodDebugInformation(handle).GetSequencePoints().Where(p => !p.IsHidden && !p.Document.IsNil).ToList();
        if (points.Count == 0) return null;
        var point = points.LastOrDefault(p => p.Offset <= Math.Max(offset, 0), points[0]);
        var file = reader.GetString(reader.GetDocument(point.Document).Name);
        return file.EndsWith(".cs") ? (file, point.StartLine) : null;
    }

    /// <summary>
    /// The name of a method as it stands in the program. The compiler renames local functions, lambdas and
    /// async methods, for example to Program.&lt;&lt;Main&gt;$&gt;g__Divide|0_0.
    /// </summary>
    static string NameOf(MethodBase method)
    {
        var name = method.Name;
        var type = method.DeclaringType;
        var parameters = string.Join(", ", method.GetParameters().Select(p => $"{p.ParameterType.Name} {p.Name}"));
        if (name == "MoveNext" && type!.Name.StartsWith('<'))
        {
            // An async method or an iterator is a class of its own, called <Name>d__0.
            (name, parameters) = (type.Name[1..type.Name.LastIndexOf('>')], "");
            type = type.DeclaringType;
        }
        while (type is { DeclaringType: not null } && type.Name.StartsWith('<')) type = type.DeclaringType;
        if (LocalFunction().Match(name) is { Success: true } local) name = local.Groups[1].Value;
        else if (name.Contains(">b__")) name = "(lambda)";
        name = name switch { "<Main>$" => "Main", ".ctor" => "constructor", _ => name };
        return $"{type?.Name.Split('`')[0]}.{name}({parameters})";
    }

    [GeneratedRegex(@"g__(\w+)\|")]
    private static partial Regex LocalFunction();

    static List<(string Method, string File, int Line)> Frames(Exception error)
    {
        var frames = new List<(string, string, int)>();
        foreach (var frame in new StackTrace(error, false).GetFrames())
        {
            if (frame.GetMethod() is not { } method || Place(method, frame.GetILOffset()) is not { } place) continue;
            frames.Add((NameOf(method), place.File, place.Line));
        }
        return frames;
    }

    static string Message(Exception error)
    {
        var frames = Frames(error);
        return $"{error.GetType().Name}: {error.Message}{(frames.Count > 0 ? $" (line {frames[0].Line})" : "")}";
    }

    static JsonObject Describe(Exception error)
    {
        var frames = Frames(error);
        var text = new StringBuilder($"Unhandled exception. {error.GetType().FullName}: {error.Message}");
        for (var inner = error.InnerException; inner is not null; inner = inner.InnerException)
            text.Append($"\n ---> {inner.GetType().FullName}: {inner.Message}");
        foreach (var (method, file, line) in frames.Take(20)) text.Append($"\n   at {method} in {file}:line {line}");
        var info = new JsonObject { ["name"] = error.GetType().Name, ["message"] = error.Message, ["traceback"] = text.ToString() };
        if (frames.Count > 0) info["line"] = frames[0].Line;
        return info;
    }

    /// <summary>The entries of the output panel, one for each line.</summary>
    sealed class Log
    {
        readonly List<(string Level, string Text)> entries = [];
        public int Count => entries.Count;
        public void Add(string level, string text)
        {
            if (entries.Count < MaxEntries) entries.Add((level, text.Length > MaxText ? text[..MaxText] : text));
        }
        public void AddAll(Log other)
        {
            foreach (var (level, text) in other.entries) Add(level, text);
        }
        public string Text() => string.Join("\n", entries.Where(e => e.Level == "log").Select(e => e.Text)).TrimEnd('\n');
        public JsonArray Result() => new([.. entries.Select(e => new JsonObject { ["level"] = e.Level, ["text"] = e.Text })]);
    }

    sealed class LineWriter(Log log, string level) : TextWriter
    {
        readonly StringBuilder line = new();
        public override Encoding Encoding => Encoding.UTF8;
        public override void Write(char value)
        {
            if (value == '\r') return;
            if (value != '\n') { line.Append(value); return; }
            log.Add(level, line.ToString());
            line.Clear();
        }
        public override void Flush()
        {
            if (line.Length == 0) return;
            log.Add(level, line.ToString());
            line.Clear();
        }
    }
}
