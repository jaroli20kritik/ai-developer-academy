#:property PublishAot=false
using System.Text.RegularExpressions;

var sources = new Dictionary<string, string>
{
    ["S1"] = "Employees receive 24 days of earned leave per calendar year.",
    ["S2"] = "Up to 10 unused days may be carried forward."
};

string[] answers =
[
    "You get 24 days of earned leave [S1]. You may carry forward 10 days [S2].",
    "You get 30 days of earned leave [S1].",
    "Unused leave is paid out in cash [S9].",
    "Leave is approved by your manager."
];

foreach (var a in answers)
{
    var problems = Check(a, sources).ToList();
    Console.WriteLine(problems.Count == 0 ? "PASS" : "FAIL: " + string.Join("; ", problems));
}

static IEnumerable<string> Check(string answer, Dictionary<string, string> sources)
{
    foreach (var sentence in Regex.Split(answer, @"(?<=\.)\s+"))
    {
        var ids = Regex.Matches(sentence, @"\[(S\d+)\]").Select(m => m.Groups[1].Value).ToList();
        if (ids.Count == 0) { yield return "no citation"; continue; }

        var unknown = ids.Where(id => !sources.ContainsKey(id)).ToList();
        if (unknown.Count > 0) { yield return $"unknown source {unknown[0]}"; continue; }

        var cited = string.Join(' ', ids.Select(id => sources[id]));
        var body = Regex.Replace(sentence, @"\[S\d+\]", "");
        foreach (Match n in Regex.Matches(body, @"\b\d+\b"))
            if (!Regex.IsMatch(cited, $@"\b{n.Value}\b"))
                yield return $"number {n.Value} not in cited source";
    }
}
