#:property PublishAot=false
// A toy bigram model: same loop as an LLM, with word counts instead of a neural network.
var corpus = "the invoice is approved . the invoice is pending . the order is approved . the invoice is approved .";
var words = corpus.Split(' ');

var next = words.Zip(words.Skip(1))
    .GroupBy(p => p.First)
    .ToDictionary(g => g.Key, g => g.GroupBy(p => p.Second)
        .ToDictionary(x => x.Key, x => (double)x.Count() / g.Count()));

Console.WriteLine("after 'is': " + string.Join(", ",
    next["is"].OrderByDescending(p => p.Value).Select(p => $"{p.Key} {p.Value:P0}")));

var output = new List<string> { "the" };
while (output[^1] != "." && output.Count < 10)
{
    var best = next[output[^1]].MaxBy(p => p.Value).Key;  // greedy choice
    output.Add(best);                                     // output becomes input
}
Console.WriteLine(string.Join(' ', output));
