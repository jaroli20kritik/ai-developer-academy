#:property PublishAot=false
// Reference solutions with tests. Run: dotnet run Challenges.cs
// <chunk>
static List<string> Chunk(string text, int size, int overlap)
{
    if (size <= 0 || overlap < 0 || overlap >= size)
        throw new ArgumentException("Need size > 0 and 0 <= overlap < size.");
    var words = text.Split(' ', StringSplitOptions.RemoveEmptyEntries);
    var result = new List<string>();
    for (var start = 0; start < words.Length; start += size - overlap)
    {
        result.Add(string.Join(' ', words.Skip(start).Take(size)));
        if (start + size >= words.Length) break;   // avoids a tail that is only overlap
    }
    return result;
}
// </chunk>
// <cosine>
static double Cosine(float[] a, float[] b)
{
    if (a.Length != b.Length) throw new ArgumentException("Dimensions differ.");
    double dot = 0, na = 0, nb = 0;
    for (var i = 0; i < a.Length; i++)
    {
        dot += a[i] * b[i];
        na += a[i] * a[i];
        nb += b[i] * b[i];
    }
    return na == 0 || nb == 0 ? 0 : dot / (Math.Sqrt(na) * Math.Sqrt(nb));
}
// </cosine>
// <retry>
static async Task<T> RetryAsync<T>(Func<CancellationToken, Task<T>> call,
    Func<Exception, bool> isTransient, int maxAttempts, TimeSpan baseDelay, CancellationToken ct = default)
{
    for (var attempt = 1; ; attempt++)
    {
        try { return await call(ct); }
        catch (Exception ex) when (attempt < maxAttempts && isTransient(ex))
        {
            var ceiling = baseDelay.TotalMilliseconds * Math.Pow(2, attempt - 1);
            await Task.Delay(TimeSpan.FromMilliseconds(Random.Shared.NextDouble() * ceiling), ct);
        }
    }
}
// </retry>
// <usage>
static List<(string Tenant, int Tokens, double Share)> TopTenants(IEnumerable<(string Tenant, int Tokens)> calls, int n)
{
    var totals = calls.GroupBy(c => c.Tenant)
        .Select(g => (Tenant: g.Key, Tokens: g.Sum(c => c.Tokens)))
        .ToList();
    var all = totals.Sum(t => t.Tokens);
    return totals.OrderByDescending(t => t.Tokens).ThenBy(t => t.Tenant, StringComparer.Ordinal)
        .Take(n)
        .Select(t => (t.Tenant, t.Tokens, all == 0 ? 0 : Math.Round(100.0 * t.Tokens / all, 1)))
        .ToList();
}
// </usage>
// <latest>
static Dictionary<string, string> LatestVersions(IEnumerable<(string Doc, int Version, string Status)> rows) =>
    rows.Where(r => r.Status == "published")
        .GroupBy(r => r.Doc)
        .ToDictionary(g => g.Key, g => $"v{g.MaxBy(r => r.Version).Version}");
// </latest>
// <rrf>
static List<string> Fuse(IEnumerable<IReadOnlyList<string>> rankings, int k = 60)
{
    var scores = new Dictionary<string, double>();
    foreach (var ranking in rankings)
        for (var i = 0; i < ranking.Count; i++)
            scores[ranking[i]] = scores.GetValueOrDefault(ranking[i]) + 1.0 / (k + i + 1);
    return scores.OrderByDescending(s => s.Value).ThenBy(s => s.Key, StringComparer.Ordinal)
        .Select(s => s.Key).ToList();
}
// </rrf>
var failed = 0;
void Test(string name, bool ok) { Console.WriteLine($"{(ok ? "ok  " : "FAIL")} {name}"); if (!ok) failed++; }

Test("chunk overlap", Chunk("a b c d e f g", 4, 2).SequenceEqual(["a b c d", "c d e f", "e f g"]));
Test("chunk short text", Chunk("a b", 4, 1).SequenceEqual(["a b"]));
Test("chunk empty", Chunk("", 4, 1).Count == 0);
Test("cosine same direction", Math.Abs(Cosine([1, 2], [2, 4]) - 1) < 1e-6);
Test("cosine orthogonal", Cosine([1, 0], [0, 1]) == 0);
Test("cosine zero vector", Cosine([0, 0], [1, 1]) == 0);
var n = 0;
var got = await RetryAsync(_ => ++n < 3 ? throw new TimeoutException() : Task.FromResult("done"), e => e is TimeoutException, 4, TimeSpan.FromMilliseconds(5));
Test("retry succeeds third time", got == "done" && n == 3);
n = 0;
try { await RetryAsync<int>(_ => { n++; throw new ArgumentException(); }, e => e is TimeoutException, 4, TimeSpan.FromMilliseconds(5)); } catch (ArgumentException) { }
Test("retry skips permanent errors", n == 1);
var top = TopTenants([("acme", 300), ("globex", 100), ("acme", 200), ("initech", 400)], 2);
Test("usage top 2", top is [("acme", 500, 50), ("initech", 400, 40)]);
var latest = LatestVersions([("hr", 1, "published"), ("hr", 3, "draft"), ("hr", 2, "published"), ("it", 1, "draft")]);
Test("latest published", latest.Count == 1 && latest["hr"] == "v2");
Test("rrf prefers agreement", Fuse([["a", "b", "c"], ["b", "d", "a"]]).SequenceEqual(["b", "a", "d", "c"]));
return failed;
