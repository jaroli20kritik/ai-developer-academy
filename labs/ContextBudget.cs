#:property PublishAot=false
var history = new List<Msg>
{
    new("user", "My employee id is 4411. How many leaves do I have?"),
    new("assistant", "You have 12 days of earned leave remaining."),
    new("user", new string('x', 2400)),                 // a pasted email
    new("assistant", "That email asks you to confirm dates."),
    new("user", "Can I take 5 days in March?")
};

var fitted = Fit("You are an HR assistant. Answer only from policy.", history,
                 contextWindow: 900, reserveForOutput: 300);
foreach (var m in fitted) Console.WriteLine($"{m.Role,-9} ~{Estimate(m.Text),4} tokens");

static List<Msg> Fit(string system, List<Msg> history, int contextWindow, int reserveForOutput)
{
    var budget = contextWindow - reserveForOutput - Estimate(system);
    var kept = new List<Msg>();
    for (var i = history.Count - 1; i >= 0; i--)        // newest first
    {
        var cost = Estimate(history[i].Text);
        if (cost > budget) break;                       // stop, so no gaps appear
        budget -= cost;
        kept.Insert(0, history[i]);
    }
    while (kept.Count > 0 && kept[0].Role == "assistant") kept.RemoveAt(0);
    if (kept.Count == 0) throw new InvalidOperationException("Latest message alone exceeds the budget.");
    kept.Insert(0, new("system", system));
    return kept;
}

// Rough rule for English only. Use a real tokenizer when the number matters.
static int Estimate(string text) => (int)Math.Ceiling(text.Length / 4.0) + 4;

record Msg(string Role, string Text);
