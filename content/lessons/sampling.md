id: sampling
title: Inference, temperature and top-p
module: 2
mins: 60
code: Sampling.cs
## intro
After the network scores every possible next token, something must choose one. That choice is **sampling**, and temperature and top-p control it. They decide how varied the output is. They do not make a model smarter or more truthful.
## why
- Wrong settings make extraction unreliable or marketing text dull.
- Many candidates say "temperature 0 stops hallucination". It does not, and interviewers listen for that.
- Some current reasoning models reject these parameters, so code that always sends them breaks after a model change.
## hinglish
Model ne options diye: approved 66%, pending 24%, rejected 9%, banana 0.4%. Ab ek chunna hai.

**Temperature** in chances ko tez ya halka karta hai. Kam temperature (0.2): sabse upar wala lagbhag hamesha jeetega. Zyada temperature (1.8): peeche wale options ko bhi mauka milega, kabhi kabhi "banana" bhi aa sakta hai.

**Top-p** alag cheez hai. Yeh kehta hai: upar se itne options rakho ki unka total 90% ho jaaye, baaki hata do. Banana list se hi bahar.

Dhyan rahe: agar model ka sabse probable jawab hi galat hai, to temperature 0 par woh **har baar wahi galat jawab** dega. Consistent hona aur sahi hona alag baatein hain.
## technical
**Temperature (T)** divides the scores before softmax: `p_i = exp(z_i / T) / sum(exp(z_j / T))`. T below 1 sharpens the distribution and T above 1 flattens it. T = 0 cannot be computed by the formula, so APIs treat it as greedy or nearly greedy choice.

**Top-p (nucleus sampling)** sorts tokens by probability, keeps the smallest set whose total reaches p, renormalises and samples from it. The set adapts: small when the model is confident, large when it is not. **Top-k** keeps a fixed number instead; some providers offer it.

**Determinism.** Even at temperature 0, outputs can vary between calls, because of floating-point arithmetic on parallel hardware, batching and provider updates. Build tests that accept this.

**Reasoning models.** Several accept only the default or reject temperature and top-p, and offer a reasoning effort setting instead. Keep parameters per model in configuration, and send them only when set. In `Microsoft.Extensions.AI`, `ChatOptions.Temperature` and `TopP` are nullable for this reason.

**Other inference controls:** maximum output tokens (a cost and safety limit), stop sequences, and structured output, which restricts the allowed tokens to those that fit a schema. For reliable JSON, use structured output, not a low temperature.

**Latency.** Two numbers matter: *time to first token* (mostly prompt length and queueing) and *tokens per second* (output length). Total time is roughly the first plus output tokens divided by the second.
## analogy
Choosing lunch. At low temperature you order your favourite every day. At high temperature you may try anything on the menu. Top-p removes the dishes you would almost never enjoy before you choose. None of these improves the cooking.
## diagram
flowchart LR
  L[Scores] --> T[Divide by temperature]
  T --> S[Softmax]
  S --> P[Top-p: keep the top group]
  P --> R[Renormalise]
  R --> D[Draw one token]
  D --> N[Next step]
## steps
1. The network returns a score for each token.
2. Scores are divided by the temperature.
3. Softmax converts them to probabilities.
4. Top-p removes the unlikely tail.
5. The remaining probabilities are scaled to total 1.
6. One token is drawn at random by weight.
7. The process repeats for the next token.
## lines
- `(p.Value - max) / temperature` applies the temperature. Subtracting `max` avoids overflow and does not change the result.
- The guard rejects zero, because dividing by zero has no meaning here.
- At T = 0.2 "approved" has 99.3%, and at 1.8 only 50.9%. Same scores, different settings.
- `if (total >= p) break` comes after adding the token, so the one that crosses the limit is kept: 66.2% + 24.4% = 90.6%.
- `Draw` walks along the probabilities until the random number is used up. A seeded `Random` makes the lab repeatable.
- 1,000 draws gave 732 and 268, close to 73.1% and 26.9%.
## usecase
One product, three settings. Invoice extraction: low temperature with a strict schema. Customer replies: moderate. Campaign slogans: higher, generating several and letting a person pick. Each is a named profile in configuration, so changing the model does not mean editing code.
## mistakes
- Believing temperature 0 guarantees facts or identical output.
- Changing temperature and top-p together and not knowing which helped.
- Raising temperature to fix a weak prompt.
- Lowering temperature to get valid JSON instead of using structured output.
- Sending `temperature` to every model without checking support.
## practices
- Start at low values for extraction and classification, and at the default for conversation.
- Adjust one setting at a time against a test set.
- Always set a maximum for output tokens.
- Measure time to first token and tokens per second separately.
- For important decisions, validate with code instead of hoping for stable wording.
## iq
Q[B]: What does temperature do?
A: It rescales the model's scores before a token is chosen. Low values make the top choice dominate, so output is more consistent. High values spread the chances, so output varies more.
X: At 0.2, ten runs of a classifier mostly agree. At 1.2, ten slogans all differ.
F: Does it change the model's knowledge? (No.)
E: Randomness, not intelligence.
Q[B]: What is top-p?
A: It limits the choice to the smallest group of likely tokens whose probabilities add up to p. The unlikely tail is removed before sampling.
X: With 0.9 in the lab, only "approved" and "pending" remain.
F: How does top-k differ? (A fixed count, whatever the probabilities.)
E: Cumulative probability, explained simply.
Q[I]: Does temperature 0 stop hallucinations?
A: No. It makes the most likely output more consistent. If that output is wrong, you get the same wrong answer repeatedly. Reduce hallucination with good context, permission to say "I don't know", citations and validation.
X: Asked for a policy that does not exist, a model at temperature 0 can invent the same policy every time.
F: So why lower it for extraction? (For consistency, which makes testing and debugging easier.)
E: Consistency separated from correctness. Many candidates miss this.
Q[I]: What is inference?
A: Running a trained model on new input to get output. Parameters do not change. For an LLM there is a phase that reads the prompt, then a phase that generates token by token.
X: Every API call you make is inference, and it is where nearly all your cost lies.
F: What decides its speed? (Prompt length, output length, model size, load.)
E: The two phases.
Q[I]: How do you get reliable JSON from a model?
A: Use structured output with a JSON schema, so tokens that break the schema are not allowed. Then deserialize and check business rules in C#, because valid JSON can still hold wrong values. Handle refusals and cut-off output.
X: `{"total": -500}` matches the schema and must still be rejected.
F: What if the model does not support schemas? (Ask for JSON, parse defensively, retry once with the error message, then fail clearly.)
E: Structure and meaning validated separately.
Q[A]: Should you tune temperature and top-p together?
A: Usually change one and leave the other at its default. Both shape the same distribution, and changing two makes results hard to attribute. Provider documentation generally gives the same advice.
X: A team set temperature 1.5 and top-p 0.1; the second setting cancelled most of the first.
F: Which do you prefer? (Either, if you measure. Temperature is easier to explain to others.)
E: An experimental habit.
Q[A]: Why can outputs differ at temperature 0?
A: Parallel floating-point operations can add in a different order, tiny differences can flip a near tie, requests are batched with others, and providers update models. Treat identical output as likely and never as guaranteed.
X: A test comparing exact strings fails once a week. A test checking the extracted fields passes.
F: How do you write such tests? (Assert facts and structure, or grade with a rubric over many cases.)
E: Practical testing advice.
Q[E]: Users say the chatbot is slow. How do you analyse it?
A: Measure time to first token and generation speed separately, per step: retrieval, model, post-processing. A slow first token suggests a long prompt, queueing or slow retrieval. Slow completion suggests long output or a large model. Then stream, shorten context, limit output, cache the prefix or route to a smaller model.
X: Retrieval took 2.5 of 4 seconds because of a missing index, so a faster model would not have helped.
F: Does streaming reduce total time? (No, it reduces perceived waiting.)
E: Measure before optimising.
Q[E]: You switch models and calls fail with "unsupported parameter: temperature". What do you do?
A: The new model does not accept it. Make parameters optional and per model in configuration, and send only supported ones. Then run the evaluation set, because output style can change as well. Roll out behind a flag.
X: A `ModelProfile` record holds model id, nullable temperature, output limit and reasoning effort.
F: How do you avoid such surprises? (A contract test that calls every configured model in the pipeline.)
E: A design fix, not only deleting the line.
Q[S]: How would you set inference parameters for a platform used by many teams?
A: Offer named profiles such as "extract", "converse" and "create" instead of raw numbers. Each maps to a model and parameters owned centrally and versioned. Teams can propose a profile with evaluation results. Log the profile with every call so changes can be traced.
X: Moving "extract" to a cheaper model is one change, tested once, and helps 12 teams.
F: What if a team needs something special? (A reviewed override with an owner and an expiry date.)
E: Governance that does not slow teams down.
## mcq
Q: What happens when temperature goes from 1.0 to 0.2?
* The most likely token gains probability
- All tokens become equally likely
- The model gains access to more facts
- The context window becomes smaller
= Dividing by a small number widens the gaps between scores.
Q: Top-p of 0.9 means:
* Sample from the smallest top group totalling 90%
- Keep exactly 90 tokens as candidates
- Accept answers that are 90% accurate
- Remove the 90% most likely tokens
= The group's size changes with the model's confidence.
Q: A model at temperature 0 gives a wrong fact. On repeating the call you should expect:
* Very likely the same wrong fact
- A correct fact on the second attempt
- An error, since 0 is never accepted
- A longer answer with a correction
= Low randomness means repeatable, not right.
Q: What is the best tool for valid JSON?
* Structured output with a schema
- Temperature set to zero
- The word JSON in capital letters
- A larger maximum output length
= Constrained generation blocks tokens that would break the schema.
Q: Which setting directly limits the cost of a single answer?
* Maximum output tokens
- Top-p
- Temperature
- The random seed
= It caps the most expensive part of the response.
Q: Streaming mainly improves:
* The time until the user sees something
- The total number of tokens billed
- The accuracy of the final answer
- The size of the context window
= Total generation time stays about the same.
Q: Why should temperature be nullable in your configuration class?
* Some models reject the parameter
- Null is treated as maximum creativity
- The JSON format cannot store decimals
- A null value is billed at a lower rate
= Sending only what is set keeps one code path for all models.
Q: Candidates are 50%, 30%, 15% and 5%. Top-p is 0.8. Which are kept?
* The first two
- Only the first
- The first three
- All four
= 50% + 30% reaches 80%, so the group is complete.
Q: Long time to first token with fast generation afterwards suggests:
* A long prompt, queueing or slow retrieval
- An output limit that has been set too high
- A temperature that has been set too low
- A browser that renders text too slowly
= The delay happens before generation starts.
Q: What is a sound way to test an LLM feature automatically?
* Check fields and rules over many cases
- Compare one full answer as an exact string
- Run it once by hand before each release
- Set a seed and assume it never changes
= Wording varies, so test what must be true.
## assignment
Add `TopK` to `Sampling.cs` and compare the kept tokens with `TopP` for a confident distribution (scores 9, 2, 1, 0) and a flat one (1.1, 1, 0.9, 0.8). Write two sentences on why top-p adapts and top-k does not. **Done when** your output shows the difference in group size.
## revision
- Temperature rescales; top-p cuts the tail.
- Consistent is not correct.
- Change one setting at a time, with a test set.
- JSON: schema first, then business validation.
- Some reasoning models refuse these parameters.
- Latency = first token + output length / speed.
## sources
- [OpenAI API reference: create a response](https://developers.openai.com/api/reference/resources/responses/methods/create)
- [The Curious Case of Neural Text Degeneration (Holtzman et al., 2019)](https://arxiv.org/abs/1904.09751)
- [IChatClient in .NET](https://learn.microsoft.com/dotnet/ai/ichatclient)
