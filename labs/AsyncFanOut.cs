#:property PublishAot=false
using System.Diagnostics;
using System.Runtime.CompilerServices;

using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(5));
var chunks = Enumerable.Range(1, 12).Select(i => $"chunk-{i}").ToArray();

var clock = Stopwatch.StartNew();
var vectors = await EmbedAllAsync(chunks, maxParallel: 4, cts.Token);
Console.WriteLine($"{vectors.Length} embedded, about {Math.Round(clock.ElapsedMilliseconds / 100.0) * 100} ms");

await foreach (var token in StreamAsync("Leave policy allows 24 days", cts.Token))
    Console.Write(token + "|");
Console.WriteLine();

static async Task<int[]> EmbedAllAsync(string[] items, int maxParallel, CancellationToken ct)
{
    using var gate = new SemaphoreSlim(maxParallel);
    var tasks = items.Select(async item =>
    {
        await gate.WaitAsync(ct);
        try
        {
            await Task.Delay(200, ct);   // stands in for one HTTP call
            return item.Length;
        }
        finally { gate.Release(); }
    });
    return await Task.WhenAll(tasks);    // results keep input order
}

static async IAsyncEnumerable<string> StreamAsync(
    string text, [EnumeratorCancellation] CancellationToken ct = default)
{
    foreach (var word in text.Split(' '))
    {
        await Task.Delay(20, ct);
        yield return word;
    }
}
