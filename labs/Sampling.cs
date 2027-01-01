#:property PublishAot=false
var logits = new Dictionary<string, double>
    { ["approved"] = 4.0, ["pending"] = 3.0, ["rejected"] = 2.0, ["banana"] = -1.0 };

foreach (var t in new[] { 0.2, 1.0, 1.8 })
    Console.WriteLine($"T={t}: " + string.Join("  ", Softmax(logits, t).Select(p => $"{p.Key} {p.Value:P1}")));

var nucleus = TopP(Softmax(logits, 1.0), 0.9);
Console.WriteLine("top-p 0.9 keeps: " + string.Join(", ", nucleus.Select(p => $"{p.Key} {p.Value:P1}")));

var rng = new Random(42);
var draws = Enumerable.Range(0, 1000).Select(_ => Draw(nucleus, rng)).CountBy(x => x);
Console.WriteLine("1000 draws: " + string.Join(", ", draws.OrderByDescending(d => d.Value).Select(d => $"{d.Key}={d.Value}")));

static Dictionary<string, double> Softmax(Dictionary<string, double> logits, double temperature)
{
    if (temperature <= 0) throw new ArgumentOutOfRangeException(nameof(temperature));
    var max = logits.Values.Max();
    var e = logits.ToDictionary(p => p.Key, p => Math.Exp((p.Value - max) / temperature));
    var sum = e.Values.Sum();
    return e.ToDictionary(p => p.Key, p => p.Value / sum);
}

static Dictionary<string, double> TopP(Dictionary<string, double> probs, double p)
{
    var kept = new Dictionary<string, double>();
    var total = 0.0;
    foreach (var (token, prob) in probs.OrderByDescending(x => x.Value))
    {
        kept[token] = prob;
        total += prob;
        if (total >= p) break;                      // the token that crosses p stays in
    }
    return kept.ToDictionary(x => x.Key, x => x.Value / total);  // renormalise
}

static string Draw(Dictionary<string, double> probs, Random rng)
{
    var r = rng.NextDouble();
    foreach (var (token, prob) in probs)
        if ((r -= prob) <= 0) return token;
    return probs.Last().Key;                        // guards against rounding
}
