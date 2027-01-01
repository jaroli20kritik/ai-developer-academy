@@ di
**The bug story: customer B sees customer A's name.**

A singleton `GreetingService` keeps a scoped `TenantContext`. Follow three requests after the app starts:

| Request | Real tenant | What the singleton holds | Greeting shown |
|---|---|---|---|
| 1 | acme | created now: acme | Hello acme |
| 2 | globex | still acme | Hello **acme**, wrong |
| 3 | initech | still acme | Hello **acme**, wrong |

In testing only one tenant was used, so nobody noticed. Now see it happen, with validation off and then on:

```csharp run web
Console.WriteLine("Validation off:"); Run(validate: false);
Console.WriteLine("Validation on:");  Run(validate: true);

static void Run(bool validate)
{
    var services = new ServiceCollection();
    services.AddScoped<Tenant>();
    services.AddSingleton<Greeting>();
    using var root = services.BuildServiceProvider(validateScopes: validate);
    foreach (var name in new[] { "acme", "globex" })
    {
        using var scope = root.CreateScope();
        scope.ServiceProvider.GetRequiredService<Tenant>().Name = name;
        try
        {
            var greeting = scope.ServiceProvider.GetRequiredService<Greeting>();
            greeting.Tenant.Name ??= name;
            Console.WriteLine($"  request for {name}: Hello {greeting.Tenant.Name}");
        }
        catch (InvalidOperationException) { Console.WriteLine($"  request for {name}: blocked, a singleton may not use a scoped service"); }
    }
}
class Tenant { public string? Name { get; set; } }
class Greeting(Tenant tenant) { public Tenant Tenant => tenant; }
```
```out
Validation off:
  request for acme: Hello acme
  request for globex: Hello acme
Validation on:
  request for acme: blocked, a singleton may not use a scoped service
  request for globex: blocked, a singleton may not use a scoped service
```

With validation off, the second customer gets the first one's name and **no error appears**. With validation on you find the bug on your own machine. That is why those two flags matter.

**Fix it in one word:** register `Greeting` with `AddScoped` instead of `AddSingleton`.
@@ async
**Three ways to make tea for four guests.** Each cup takes 200 ms of waiting, not working:

```csharp run
using System.Diagnostics;
var sw = Stopwatch.StartNew();

for (var i = 0; i < 4; i++) await Cup();
Show("one after another");

await Task.WhenAll(Cup(), Cup(), Cup(), Cup());
Show("all together");

await Parallel.ForEachAsync(Enumerable.Range(0, 4), new ParallelOptions { MaxDegreeOfParallelism = 2 }, async (_, _) => await Cup());
Show("two at a time");

Task Cup() => Task.Delay(200);
void Show(string name) { Console.WriteLine($"{name}: about {Math.Round(sw.ElapsedMilliseconds / 100.0) * 100} ms"); sw.Restart(); }
```
```out
one after another: about 800 ms
all together: about 200 ms
two at a time: about 400 ms
```

"All together" is fastest, but if it were 500 guests and a provider with a rate limit, most cups would be refused. "Two at a time" is what production code usually looks like.

**What cancelling saves.** A user closes the page after 1 second of a 10-second answer. Without the token, the model writes for 9 more seconds and you pay for all of it. With the token, it stops. If 1 in 5 users leaves early, that is real money every month.
@@ llm
**Predict like a model.** Complete this: *"The capital of France is ..."* You thought "Paris" at once. You did not look in a database. You have seen the words together many times. A model works the same way.

Now: *"The leave policy of Nova Ltd allows ..."* You have never seen it, but you could easily write "24 days". It sounds right and is invented. **That is a hallucination, and you have just felt how it happens.**

**How one answer grows,** token by token, with example probabilities:

| Text so far | Likely next tokens |
|---|---|
| Your invoice | is 61%, has 22%, was 9% |
| Your invoice is | pending 48%, approved 31%, ready 8% |
| Your invoice is pending | . 55%, approval 27% |

At no point did the model check an invoice. If it must be right, your code has to fetch the real status and put it in the prompt:

`Invoice 7781 status from the database: APPROVED on 30 Dec. Write one friendly sentence for the customer.`

Now the likely text and the true text are the same. That one idea, *make the truth the likely answer*, is the basis of RAG and of function calling.
@@ tokens
**Count a real request.** An HR chatbot, turn 10 of a conversation, estimated at 4 characters per token:

| Part | Tokens | Share |
|---|---|---|
| Instructions | 400 | 6% |
| 6 tool descriptions | 1,200 | 18% |
| 9 earlier turns | 2,900 | 43% |
| 4 document chunks | 1,800 | 27% |
| The new question | 20 | 0.3% |
| Reserved for the answer | 400 | 6% |
| **Total** | **6,720** | |

The user typed 20 tokens and you paid for more than 6,000. **The question is almost never the expensive part.** History is the largest, so a summary of old turns saves the most.

**How a chat grows.** Each turn adds 300 tokens, and every turn sends all earlier ones again:

```csharp run
int sent = 0, history = 0;
for (var turn = 1; turn <= 20; turn++)
{
    history += 300;
    sent += history;
    if (turn is 1 or 5 or 10 or 20) Console.WriteLine($"after turn {turn,2}: this call {history,5}, total paid {sent,6}");
}
```
```out
after turn  1: this call   300, total paid    300
after turn  5: this call  1500, total paid   4500
after turn 10: this call  3000, total paid  16500
after turn 20: this call  6000, total paid  63000
```

Twice as many turns cost about four times as much. Remember this picture when someone asks "why is the bill so high?"
@@ transformer
**Attention by hand, with one sentence.** "The **laptop** did not fit in the **bag** because **it** was too big." What is "it"? The laptop. Now change one word: "...because it was too **small**." Now "it" is the bag!

Nothing else changed, yet the meaning of "it" moved. Attention makes this possible: the word "big" or "small" influences which noun "it" connects to.

Example weights for "it" in both sentences:

| | laptop | bag | other words |
|---|---|---|---|
| ...too big | 0.70 | 0.15 | 0.15 |
| ...too small | 0.12 | 0.73 | 0.15 |

(Illustrative, not measured from a real model.)

**Calculate one step yourself.** Scores for "it": laptop 2, bag 1, other 0. Softmax means: raise *e* to each score, then divide by the sum.

- e to the power 2 = 7.39, to the power 1 = 2.72, to the power 0 = 1. Sum = 11.11
- laptop 7.39 / 11.11 = **0.67**, bag = **0.24**, other = **0.09**

The weights add up to 1. The new vector for "it" is 67% laptop, 24% bag and 9% the rest. So "it" now *carries the meaning* of laptop into the next layer. That is the whole mechanism.
@@ sampling
**One prompt, three settings.** "Write a slogan for a tea shop." Typical behaviour over three runs:

| Temperature | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| 0 | Sip, relax, repeat. | Sip, relax, repeat. | Sip, relax, repeat. |
| 0.8 | Warmth in every cup. | Where mornings begin. | Sip, relax, repeat. |
| 1.6 | Steam writes your name. | Leaves of loud silence. | Kettle moon, cheap rain. |

(Written to illustrate. Your model's words will differ.) The last column shows the danger: at high values the text can lose its sense.

**Which setting for which job?** Cover the right side and answer first:

| Job | Setting | Reason |
|---|---|---|
| Invoice fields | 0 to 0.2 | One right answer |
| Support reply | 0.3 to 0.7 | Natural but stable |
| Ten slogan ideas | 0.9 to 1.2 | Variety is wanted |
| SQL from a question | 0 to 0.2 | Must be valid |

**Top-p by hand.** Chances: tea 45%, coffee 30%, milk 15%, soup 7%, sand 3%. With top-p 0.9: 45 + 30 + 15 = 90, stop. Soup and sand are out. The rest are scaled up: tea 50%, coffee 33%, milk 17%. "Sand" can no longer appear, however many times you run it.
@@ hallucination
**Spot the invention.** Source: *"Employees receive 24 days of earned leave. Up to 10 unused days may be carried forward."* Which statements are supported?

1. "You receive 24 days of earned leave." **Supported.**
2. "You can carry 10 days into next year." **Supported**, in other words.
3. "Unused days above 10 are paid out." **Invented.** The source says nothing about payment. Many companies do this, which is exactly why the model says it.
4. "You may carry forward all 24 days." **Contradicts** the source.
5. "You must ask your manager to carry days forward." **Invented.** Likely, but not stated.

Numbers 3 and 5 are the dangerous ones. They *sound* like normal company policy. Number 4 is easy to catch with code, since 24 is the wrong number. Numbers 3 and 5 need a support check or a person.

**The same question with three designs:**

| Design | "Are unused days paid out?" |
|---|---|
| No document | "Yes, usually at your basic salary." Invented |
| Document only | "Up to 10 days are carried forward, and the rest is normally paid." Half invented |
| Document, permission to say no, and checks | "The policy does not say. Please ask HR." Right |

The best answer is the one that looks least impressive. Say that in an interview, and you will be remembered.
