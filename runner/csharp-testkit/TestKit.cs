#nullable enable
using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Threading.Tasks;

/// <summary>What the tests of an exercise can use. Every test of an exercise is compiled against it.</summary>
public static class TestKit
{
    public sealed class Failed(string message, string? expected = null, string? actual = null) : Exception(message)
    {
        public string? Expected { get; } = expected;
        public string? Actual { get; } = actual;
    }

    // Set by the runner.
    public static Func<string[], Task<string>> Runner = _ => Task.FromResult("");
    public static Func<string, int> Nodes = _ => 0;

    /// <summary>What the program printed, with \n between the lines and no line break at the end.</summary>
    public static string Output { get; set; } = "";
    /// <summary>The code of the student.</summary>
    public static string Source { get; set; } = "";
    public static string[] OutputLines => Output.Length == 0 ? [] : Output.Split('\n');

    /// <summary>Starts the program again; Console.ReadLine gives these lines. Returns what it printed.</summary>
    public static Task<string> RunWith(params string[] lines) => Runner(lines);

    /// <summary>Counts nodes of the syntax tree by the name of their SyntaxKind, such as "ForEachStatement".</summary>
    public static int CountNodes(string kind) => Nodes(kind);
    public static bool HasNode(string kind) => Nodes(kind) > 0;

    public static void ExpectEqual(object? actual, object? expected)
    {
        if (!Same(actual, expected))
            throw new Failed($"Expected {Format(expected)}, got {Format(actual)}", Format(expected), Format(actual));
    }

    public static void ExpectClose(double actual, double expected, double tolerance = 1e-6)
    {
        if (!(Math.Abs(actual - expected) <= tolerance * Math.Max(1, Math.Abs(expected))))
            throw new Failed($"Expected about {Format(expected)}, got {Format(actual)}", Format(expected), Format(actual));
    }

    public static void ExpectTrue(bool condition, string? message = null,
        [CallerArgumentExpression(nameof(condition))] string text = "")
    {
        if (!condition) throw new Failed(message ?? $"Not true: {text}");
    }

    public static void ExpectThrows<T>(Action action, string? contains = null) where T : Exception
    {
        try { action(); }
        catch (Exception error) { Check<T>(error, contains); return; }
        throw Nothing<T>();
    }

    public static async Task ExpectThrowsAsync<T>(Func<Task> action, string? contains = null) where T : Exception
    {
        try { await action(); }
        catch (Exception error) { Check<T>(error, contains); return; }
        throw Nothing<T>();
    }

    static Failed Nothing<T>() => new($"Expected {typeof(T).Name}, but nothing was thrown", typeof(T).Name, "no exception");

    static void Check<T>(Exception error, string? contains)
    {
        if (error is not T)
            throw new Failed($"Expected {typeof(T).Name}, got {error.GetType().Name}: {error.Message}", typeof(T).Name, error.GetType().Name);
        if (contains is not null && !error.Message.Contains(contains))
            throw new Failed($"The message should contain {Format(contains)}, but it is {Format(error.Message)}", contains, error.Message);
    }

    public static string CaptureOutput(Action action)
    {
        var before = Console.Out;
        var writer = new StringWriter { NewLine = "\n" };
        Console.SetOut(writer);
        try { action(); }
        finally { Console.SetOut(before); }
        return writer.ToString().TrimEnd('\n');
    }

    static bool IsNumber(object value) =>
        value is sbyte or byte or short or ushort or int or uint or long or ulong or float or double or decimal;

    static bool Same(object? a, object? b)
    {
        if (a is null || b is null) return a is null && b is null;
        if (IsNumber(a) && IsNumber(b))
        {
            if (a.GetType() == b.GetType()) return a.Equals(b);
            if (a is float or double || b is float or double)
                return Convert.ToDouble(a, CultureInfo.InvariantCulture) == Convert.ToDouble(b, CultureInfo.InvariantCulture);
            return Convert.ToDecimal(a, CultureInfo.InvariantCulture) == Convert.ToDecimal(b, CultureInfo.InvariantCulture);
        }
        if (a is string || b is string) return a.Equals(b);
        if (a is IDictionary x && b is IDictionary y)
            return x.Count == y.Count && x.Keys.Cast<object>().All(key => y.Contains(key) && Same(x[key], y[key]));
        if (a is ITuple t && b is ITuple u)
            return t.Length == u.Length && Enumerable.Range(0, t.Length).All(i => Same(t[i], u[i]));
        if (a.Equals(b)) return true;
        if (a is IEnumerable p && b is IEnumerable q)
        {
            List<object?> left = [.. p.Cast<object?>()], right = [.. q.Cast<object?>()];
            // Sets have no order.
            if (IsSet(a) && IsSet(b)) return left.Count == right.Count && left.All(l => right.Any(r => Same(l, r)));
            return left.Count == right.Count && left.Zip(right).All(pair => Same(pair.First, pair.Second));
        }
        return false;
    }

    static bool IsSet(object value) =>
        value.GetType().GetInterfaces().Any(i => i.IsGenericType && i.GetGenericTypeDefinition() == typeof(IReadOnlySet<>));

    public static string Format(object? value) => value switch
    {
        null => "null",
        string s => "\"" + s.Replace("\r", "").Replace("\n", "\\n") + "\"",
        char c => $"'{c}'",
        bool b => b ? "true" : "false",
        IDictionary d => "{" + string.Join(", ", d.Keys.Cast<object>().Select(k => $"{Format(k)}: {Format(d[k])}")) + "}",
        ITuple t => "(" + string.Join(", ", Enumerable.Range(0, t.Length).Select(i => Format(t[i]))) + ")",
        IEnumerable e => "[" + string.Join(", ", e.Cast<object?>().Take(50).Select(Format)) + "]",
        IFormattable f => f.ToString(null, CultureInfo.InvariantCulture),
        _ => value.ToString() ?? "",
    };
}
