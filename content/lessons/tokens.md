id: tokens
title: Tokens and the context window
module: 2
mins: 65
code: ContextBudget.cs
## intro
Models do not read characters or words. They read **tokens**: pieces of text mapped to numbers. Tokens decide what you pay, how fast a reply comes, and how much the model can consider at once. That last limit is the **context window**.
## why
- Price, rate limits and maximum sizes are all measured in tokens.
- Long chats and big documents fail or get expensive without a token budget.
- "How do you handle a conversation that grows too long?" is one of the most common GenAI interview questions.
## hinglish
Token matlab text ka chhota tukda. "approval" ek token ho sakta hai, aur koi lamba ya ajeeb shabd teen-chaar tokens mein toot sakta hai. English mein roughly **1 token = 4 characters** maan sakte ho, lekin Hindi (Devanagari), code aur numbers mein hisaab alag hota hai, aksar zyada tokens lagte hain.

**Context window** ek table jaisi hai. Us par instructions, purani chat, documents, tools ki list, aur jawab likhne ki jagah, sab rakhna hai. Table bhar gayi to kuch hataana padega.

Badi table milne ka matlab yeh nahi ki sab kuch daal do. Zyada kaagaz honge to kaam ki line dhundhna bhi mushkil hoga, aur har kaagaz ka paisa lagega.
## technical
**Tokenization.** Most models use a subword method such as byte pair encoding: common sequences become single tokens, rare ones are split. This handles any input with a fixed vocabulary. Each model family has its own tokenizer, so counts differ between them. In .NET, `Microsoft.ML.Tokenizers` counts locally; the `usage` field of the response gives the real, billed number.

**What fills the window.** Instructions, tool definitions, history, retrieved documents, the user's message, and the output, including reasoning tokens. Tool schemas are easy to forget and may cost thousands of tokens on every call.

**Budgeting.**

`input allowed = window - reserved output - safety margin`

**When history grows**, you have four options:
1. *Sliding window*: keep the newest turns. Simple, but forgets early facts.
2. *Summary*: compress older turns with a model call. Keeps the gist and may lose detail.
3. *Fact store*: save key facts as data and add them when relevant.
4. *Retrieval*: search old messages like documents.

Real systems combine the first three.

**Bigger is not free.** Research on long inputs ("Lost in the Middle", 2023) found that models used information at the start or end better than in the middle. Newer models have improved, but relevant, short context is still cheaper, faster and easier to debug. Measure it on your own data.

**Prompt caching.** Providers can discount repeated prompt prefixes. Put stable content first (instructions, tools) and changing content last, because one early difference breaks the match.
## analogy
Packing cabin baggage with a 7 kg limit. Passport and medicines (instructions) always go in. You leave space for shopping on the way back (the output). You pack the clothes you will need this trip, not the whole cupboard. The airline weighs the bag whether or not you use what is inside.
## diagram
flowchart TD
  W[Context window] --> I[Instructions and tool definitions<br/>stable, put first, can be cached]
  W --> D[Retrieved documents<br/>only the best few]
  W --> H[Chat history<br/>newest turns plus a summary]
  W --> Q[Current question]
  W --> O[Reserved for the answer<br/>and reasoning tokens]
## steps
1. Take the model's window and subtract the output you need.
2. Subtract instructions and tool definitions.
3. Reserve a share for retrieved documents.
4. Add history from newest to oldest until the budget is used.
5. Make sure the kept history starts with a user turn.
6. Send the request and compare your estimate with the returned `usage`.
## lines
- `contextWindow - reserveForOutput - Estimate(system)` sets aside fixed costs before any history is added.
- The loop runs from the newest message back, because recent turns usually matter most.
- `break`, not `continue`: skipping one large message and keeping older ones would leave a gap that confuses the model.
- Removing leading assistant turns avoids a history that starts with an answer to nothing.
- `Estimate` is a rough rule for English. The `+ 4` stands for the formatting around each message.
- Look at the output: the pasted email did not fit, so everything before it went too, **including the employee id**. This is the weakness of a sliding window, and the reason to store key facts separately.
## usecase
An HR assistant uses 800 tokens for instructions and tools, up to 3,000 for policy excerpts, 2,000 for recent turns and 800 for the answer. The employee id, location and language sit in a small profile added each time, so they survive any trimming.
## mistakes
- Counting words or characters and treating the result as exact.
- Forgetting tool definitions and reasoning tokens in the budget.
- Filling the window so the answer is cut off. Check for an incomplete status.
- Trimming in the middle of a tool call and its result; most APIs reject a pair that is broken.
- Putting the current time at the top of the system prompt, which defeats prompt caching.
## practices
- Keep budgets in configuration, per feature.
- Log input, cached and output tokens with the tenant and feature name.
- Summarise at a threshold, in the background, not on every turn.
- Test with Hindi, code and tables, not only English prose.
- Reject or split very large input early, with a clear message.
## iq
Q[B]: What is a token?
A: The unit of text a model processes. A tokenizer splits text into pieces from a fixed vocabulary and maps each to a number. Common words are often one token, while rare words, other scripts and code take more.
X: The same sentence in Hindi can use noticeably more tokens than in English, so it can cost more.
F: How many tokens is 1,000 English words? (Roughly 1,300, as an estimate only.)
E: Subword units, and that the count depends on the tokenizer.
Q[B]: What is the context window?
A: The maximum number of tokens a model can handle in one request, covering input and, for most models, the generated output. Anything outside it does not exist for the model.
X: A 400-page contract may not fit, or may fit at a price nobody wants to pay per question.
F: Is there a separate output limit too? (Yes, often much smaller than the window.)
E: Output and reasoning count as well.
Q[I]: A conversation exceeds the window. What do you do?
A: Keep the system prompt, the newest turns and a summary of older turns, and store durable facts separately. Trim whole turns, keep tool calls with their results, and always reserve output space.
X: The bot still knows the employee id after 50 turns because it is stored as profile data, not as chat.
F: When do you summarise? (When a threshold is crossed, and asynchronously if possible.)
E: A combination with reasons, not only "delete old messages".
Q[I]: How do you count tokens in .NET?
A: Before the call, use `Microsoft.ML.Tokenizers` with the right model's encoding, or an estimate with a margin. After it, read `usage` from the response, which is what you are billed on.
X: A quota check uses the estimate to refuse oversized uploads; the invoice report uses `usage`.
F: Why might they differ? (Message formatting, tool schemas, and hidden reasoning tokens.)
E: You separate estimate from truth.
Q[I]: If a model has a one-million-token window, why still use RAG?
A: Cost and latency grow with input on every question, answers can suffer with much irrelevant text, and you still need permissions and citations. RAG sends the few passages that matter. Large windows help by allowing bigger, better passages.
X: 500 employees asking 10 questions a day over a 300,000-token manual means 1.5 billion input tokens a day before caching.
F: When is the full document the better choice? (One-time analysis of a single document, where missing a clause is worse than the cost.)
E: Arithmetic, and access control.
Q[A]: What is prompt caching, and how do you design for it?
A: The provider reuses work for a prompt prefix it has processed recently, at a lower price and latency. Put identical content first and variable content last. Avoid timestamps, random ids and reordered tools near the top.
X: Moving the user's name from line 1 to the end of the prompt lets a 3,000-token prefix be shared by everyone.
F: How do you verify it works? (Cached token counts in `usage`.)
E: Prefix matching, and how one early change breaks it.
Q[A]: What is "lost in the middle"?
A: A finding that models used facts placed in the middle of a long input less reliably than facts near the ends. It varies by model and has improved. In practice: send fewer passages, order them by relevance, and test.
X: With 20 retrieved chunks the right answer was missed; with the best 5 it was found.
F: How would you test it on your model? (Move a known fact through different positions and measure accuracy.)
E: A measured attitude, not superstition.
Q[E]: Your AI bill doubled and traffic did not. How do you investigate?
A: Break token usage down by feature, tenant and model, and split input, cached, output and reasoning. Typical causes: history growing without a limit, more retrieved chunks, new tool schemas, a broken cache prefix, retries, or a changed model. Fix the largest and add an alert per feature.
X: A developer added the current time to the system prompt, the cache hit rate fell to zero, and the bill rose.
F: What would have caught it earlier? (A cost-per-request metric with a threshold.)
E: Measurement first, then specific hypotheses.
Q[E]: How do you stop one user from consuming the whole budget?
A: Limit at several layers: request size, output tokens, requests per minute, and daily tokens per user and tenant. Check the quota before the call with an estimate, and record actual usage after. Return a clear 429 with the reset time.
X: A script sends 100,000-character messages in a loop. The size limit rejects each one without calling the model.
F: Where do you keep the counters? (A shared store such as Redis or SQL when there is more than one server.)
E: Enforcement before spending.
Q[S]: Design memory for an assistant that staff use for months.
A: Use three layers. Short-term: recent turns. Session: a running summary. Long-term: facts as structured rows with source, date and owner, retrieved by relevance. Let users view and delete them, set retention, and never turn guesses into facts without confirmation. Filter by user and tenant in the query.
X: "Prefers replies in Hindi" is saved after the user confirms it. A passing remark about health is not stored.
F: What can go wrong? (Stale or wrong facts, privacy, and injected text being saved as memory.)
E: Privacy, correction and poisoning, not only storage.
## mcq
Q: Which counts against the context window?
* Instructions, tools, history, question and the output
- Only the user's latest message
- Only text the user can see on screen
- Input text, but never the generated output
= For most models everything in the request and the generated tokens share the window.
Q: What is the safest source for billed token counts?
* The usage data returned with the response
- The character count divided by four
- The word count of prompt and answer
- The size of the JSON body in kilobytes
= Estimates are for planning. `usage` is the actual count.
Q: A sliding window drops old turns. What is its main weakness?
* Important early facts disappear
- It makes each request larger over time
- It needs an extra model call every turn
- It changes the parameters of the model
= That is why key facts belong in a separate store.
Q: Which prompt order helps prefix caching?
* Instructions, tools, documents, then the question
- Question, current time, instructions, then tools
- Random order, so that no section is favoured
- Current time, instructions, tools, then question
= Stable content comes first. A changing value at the top breaks the match for everything after it.
Q: Why reserve tokens for output?
* Otherwise the answer may be cut off
- The provider bills them at a lower rate
- It stops the model from hallucinating
- The tokenizer needs them as work space
= Input and output share the window, so a full input leaves no room.
Q: The same text has different token counts on two models. Why?
* They use different tokenizers
- One of the models is counting wrongly
- Temperature changes the token count
- The second model is running on a GPU
= Each model family has its own vocabulary and splitting rules.
Q: When trimming history, what should stay together?
* A tool call and its result
- All messages sent on the same day
- The longest message and the shortest
- Every message that has a question mark
= An orphaned call or result is usually rejected by the API or confuses the model.
Q: What does "lost in the middle" suggest?
* Send fewer, more relevant passages
- Always put the question in the middle
- Use the largest context window available
- Add the same passage many times over
= Long, mixed input can hide the useful part. Measure on your own model.
Q: In ContextBudget.cs, why does the loop stop at the first message that does not fit?
* Keeping older turns would leave a gap in the chat
- Messages are sorted by size, so others are larger
- The compiler does not allow continue in this loop
- Older messages have already been billed once
= A missing middle turn makes later references confusing.
Q: Which change most likely broke a working prompt cache?
* Adding a timestamp to the first line
- Adding a question at the very end
- Lowering the maximum output tokens
- Logging the usage field for each call
= The prefix now differs on each request.
## assignment
Extend `ContextBudget.cs` with a `facts` list (such as "employee id 4411") that is always added after the system message and counted in the budget. Then write a test message in Hindi and compare your estimate with the real `usage` when you have an API key, or with a public tokenizer page. **Done when** the employee id survives the long email.
## revision
- Token = subword piece; about 4 characters in English only.
- The window holds everything, including output and reasoning.
- Budget: window minus output minus fixed parts.
- History: recent turns + summary + stored facts.
- Stable first, variable last, for caching.
- Estimate before, `usage` after.
## sources
- [Understanding tokens, .NET docs](https://learn.microsoft.com/dotnet/ai/conceptual/understanding-tokens)
- [Use Microsoft.ML.Tokenizers](https://learn.microsoft.com/dotnet/ai/how-to/use-tokenizers)
- [Lost in the Middle (Liu et al., 2023)](https://arxiv.org/abs/2307.03172)
