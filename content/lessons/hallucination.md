id: hallucination
title: Hallucinations and how to control them
module: 2
mins: 70
code: GroundingCheck.cs
## intro
A hallucination is output that sounds right and is false or unsupported. It is a result of how models work, so you do not fix it once. You design for it with context, clear permission to refuse, citations, checks and measurement.
## why
- It is the main reason companies hesitate to put AI in front of customers.
- "How do you prevent hallucinations?" comes up in almost every GenAI interview. A layered answer stands out.
- In HR, finance and health, one confident invention can have legal consequences.
## hinglish
Aapne kisi se raasta poocha. Usko pata nahi tha, par usne confidence se bol diya "left le lo". Jhooth bolna uska irada nahi tha; "pata nahi" bolna use awkward laga. LLM bhi aisa hi karta hai. Uska kaam agla **probable** token dena hai, **sach** check karna nahi.

Ilaaj ek nahi, layers mein hai:

1. Sahi document do (**RAG**).
2. Bolo: "jawab document mein na ho to saaf mana kar do."
3. Har line ke saath source maango (**citation**).
4. Code se check karo ki source sach mein wahi kehta hai.
5. Kitni baar galti hoti hai, uska **number** nikaalo.

Interview mein "100% khatam kar sakte hain" kabhi mat bolna. Bolo: "kam karte hain, pakadte hain, aur naapte hain."
## technical
**Why it happens.** Training rewards plausible continuations. Rare facts are weakly represented, training data has errors and a cut-off date, and a wrong early token steers the rest. Research published by OpenAI in 2025 also argues that common benchmarks reward guessing over admitting uncertainty.

**Two kinds.**
- *Factuality*: the claim contradicts the real world.
- *Faithfulness*: the claim is not supported by the context you supplied. This is the one you can test in RAG, because you hold the source.

**Layers of control.**
1. *Input*: retrieve the right passages and filter out old versions.
2. *Instruction*: answer only from sources; say so when they do not contain the answer.
3. *Output form*: a schema with claims and source ids.
4. *Deterministic checks*: do the ids exist, do numbers and dates appear in the cited text, do totals add up?
5. *Model checks*: a second call judges whether each claim is supported. Useful, and fallible itself.
6. *Human review* for high-impact results.
7. *Measurement*: faithfulness, correct refusals and false refusals on a fixed test set, plus sampled production traffic.

**The trade-off.** Stricter rules cause more refusals of questions that could have been answered. Track both rates and agree on the balance with the business.
## analogy
A new lawyer in a good firm. They receive the case file (context), must cite the page for each statement (citations), a clerk checks that the pages exist and say that (code checks), and a partner signs important letters (human review). The firm does not rely on the lawyer being brilliant.
## diagram
flowchart TD
  Q[Question] --> R[Retrieve passages]
  R --> E{Good enough<br/>evidence?}
  E -->|no| N[Say: not found in the documents]
  E -->|yes| G[Generate with source ids]
  G --> C{Code checks:<br/>ids, numbers, rules}
  C -->|fail| X[Retry once, then refuse]
  C -->|pass| H{High impact?}
  H -->|yes| P[Human review]
  H -->|no| A[Answer with citations]
  P --> A
## steps
1. Retrieve passages and give each an id such as S1.
2. If the best match is too weak, stop and say so.
3. Ask for an answer in which each statement carries a source id.
4. Parse the answer and check each citation with code.
5. On failure, retry once with the reason, or return a safe message.
6. Send high-impact answers to a person.
7. Log the question, sources, answer and check result for evaluation.
## lines
- `sources` stands for retrieved passages with ids.
- `Regex.Split(answer, @"(?<=\.)\s+")` splits into sentences after each full stop. It is enough for a lab; abbreviations such as "Dr." need a proper splitter.
- The first check fails any sentence without a citation.
- The second catches invented ids such as `S9`, a common model error.
- The third takes each number in the sentence and looks for it in the cited text. "30 days" fails because the source says 24.
- It is a narrow check. It misses "24 days of sick leave" cited to a passage about earned leave, because the number matches. Meaning needs a model-based check or a person.
## usecase
An HR assistant answers "How many leaves can I carry forward?". It retrieves the policy section and answers "10 days [S2]". The code confirms that S2 exists and contains 10. The interface shows the paragraph beside the answer. If nothing relevant is found, it offers to raise a ticket with HR instead of guessing.
## mistakes
- Claiming that RAG removes hallucination. The model can misread or ignore good context.
- Writing "do not hallucinate" in the prompt and nothing else.
- Showing citations without checking them. Users trust a link more than they should.
- Trusting a confidence score that the model wrote about itself.
- Measuring only wrong answers and not unnecessary refusals.
## practices
- Give the model an easy way out: an explicit "not found" result in the schema.
- Use code for numbers, dates and ids, and model judges for meaning.
- Show the source text in the interface.
- Turn each reported error into a permanent test case.
- Match effort to risk: a slogan and a medicine dose need different controls.
## iq
Q[B]: What is a hallucination?
A: Output that is fluent but false or unsupported by the given sources. It includes invented facts, citations, functions and numbers.
X: A model recommends a NuGet package that does not exist. An attacker could register that name, so it is also a security risk.
F: Is it the same as a bug? (Not in the usual sense; it comes from probabilistic generation.)
E: A definition that includes "unsupported", not only "false".
Q[B]: Why do LLMs hallucinate?
A: They are trained to produce likely text, not verified truth. Rare, recent or private facts are weakly represented or absent, and training has often rewarded an answer over "I don't know".
X: It knows how refund policies generally read, so it writes a plausible one for your company.
F: Would a bigger model solve it? (It reduces some errors, not the cause.)
E: The mechanism, in a few sentences.
Q[I]: How do you reduce hallucinations in a RAG system?
A: In layers: improve retrieval, instruct the model to use only the sources and allow "not found", require citations, verify ids and numbers in code, add a support check for risky answers, show sources, and measure with a test set.
X: In many failures the right passage was never retrieved, so better chunking helped more than prompt changes.
F: Which layer comes first? (Retrieval. Without evidence, nothing later can succeed.)
E: Order and verification. This is the most common question on the topic.
Q[I]: What is the difference between factuality and faithfulness?
A: Factuality compares a claim with the real world. Faithfulness compares it with the supplied context. An answer can be faithful to an outdated document and still be factually wrong.
X: The 2022 policy says 20 days and the 2026 one says 24. Quoting the old file is faithful and wrong.
F: How do you handle that? (Document versions, effective dates and filters at retrieval.)
E: The outdated document example shows real understanding.
Q[I]: How do you make a model say "I don't know"?
A: Allow it clearly in the instructions, include an example, add a `found: false` option in the output schema, and check retrieval strength before calling the model. Then test with questions that have no answer.
X: A test set with 20% unanswerable questions showed a bot inventing answers to half of them.
F: What is the risk? (Too many refusals, so measure both.)
E: Unanswerable questions in the test set.
Q[A]: Can one LLM check another LLM's answer?
A: Yes. A judge model can rate whether claims are supported, and it scales. It can share blind spots, prefer longer answers and make mistakes. Compare it with human ratings, give it a clear rubric and the sources, and keep code checks for exact facts.
X: The judge agreed with two human reviewers on 88 of 100 samples, which the team accepted for monitoring but not for approvals.
F: Should it be the same model? (A different one reduces shared errors, and agreement must still be measured.)
E: Calibration against people.
Q[A]: How do you verify citations automatically?
A: Check that the id exists in this request's sources. Check that quoted text, numbers and dates occur in that passage. Then use an entailment or judge model to test whether the passage supports the claim. Reject or flag failures.
X: The answer cites the correct page but changes "may" to "must". Only the third check can catch that.
F: What does it cost? (Code checks are almost free; judge calls add latency, so use them by risk.)
E: Existence, match and meaning as separate levels.
Q[E]: A customer got a wrong answer from your bot. What are your next steps?
A: Contain it: correct the customer and limit the topic if the risk is high. Use the trace to see which passages were retrieved, which prompt and model ran, and what the checks said. Decide whether it was retrieval, generation or an outdated document. Fix that layer, add the case to the test set, and review similar past answers.
X: The trace showed that an archived PDF was still in the index. The model had done its job.
F: What must you have logged? (Question, document ids and versions, prompt version, model, answer, checks, with personal data protected.)
E: Incident handling, not only prompt changes.
Q[E]: How do you measure the hallucination rate?
A: Build a labelled set of real questions with expected facts, including unanswerable ones. Split answers into claims, mark each as supported or not, and report the share of unsupported claims, correct refusals and false refusals. Run it on each change, and sample production every week.
X: Version 12 cut unsupported claims from 9% to 3% but raised false refusals from 4% to 11%, so it was not released.
F: How big should the set be? (Start with 50 to 100 well-chosen cases and let incidents add more.)
E: Numbers that show a trade-off.
Q[S]: The business wants a guarantee that the AI is never wrong. What do you offer?
A: Say honestly that no one can guarantee that. Then offer control: a defined scope, answers only with verified sources, human approval for high-impact cases, an agreed target error rate, monitoring, and a quick way to correct mistakes. Compare with today's human error rate. Where no error is acceptable, use deterministic code.
X: For statutory tax amounts, a rules engine calculates and the model only explains the result.
F: Who decides the acceptable error rate? (The process owner, with legal and risk, based on your measurements.)
E: Honesty, options and ownership.
## mcq
Q: Which statement about RAG and hallucination is correct?
* RAG reduces it but does not remove it
- RAG removes it if the chunks are small
- RAG has no effect on factual errors
- RAG works only at temperature zero
= The model can still misread, combine or ignore passages.
Q: An answer repeats an outdated policy document exactly. It is:
* Faithful to the source but factually wrong
- Factually right but unfaithful to the source
- Both faithful and factually right
- Neither faithful nor related to the source
= The fix is document versioning, not a better prompt.
Q: What catches an invented source id most cheaply?
* A lookup in the list of supplied sources
- A second call to a larger language model
- A manual review of every single answer
- A lower temperature on the same call
= It is an exact check, so code does it instantly.
Q: Why include unanswerable questions in a test set?
* To see whether the system refuses correctly
- To lower the average cost of each test run
- To train the model on the missing answers
- To make the accuracy figure look better
= Without them you never measure invented answers to gaps.
Q: GroundingCheck.cs passes "24 days of sick leave [S1]", though S1 is about earned leave. Why?
* It compares numbers, not meaning
- It ignores every sentence with a citation
- It checks only the first source in the list
- It treats sick and earned as synonyms
= Meaning requires an entailment check, a judge model or a person.
Q: A model reports "confidence: 95%" in its answer. How should you treat it?
* As generated text that needs calibration
- As a measured probability of being right
- As proof that the sources were checked
- As the top-p value used for that answer
= It is more output. Use it only if you have compared it with real outcomes.
Q: Most wrong answers trace back to missing passages. What do you improve first?
* Retrieval
- Temperature
- The wording of the refusal
- The colour of the citation links
= Generation cannot use evidence it never received.
Q: Stricter grounding rules usually increase which other problem?
* Refusing questions that could be answered
- The number of tokens in the vocabulary
- The size of the embedding vectors
- The chance of invented source ids
= Track false refusals next to unsupported claims.
Q: Which output design best supports checking?
* A list of claims, each with source ids
- One long paragraph with links at the end
- A poem that mentions the document title
- A yes or no without any explanation
= Structured claims can be verified one at a time.
Q: Tax must be computed with no errors. What is the right role for the LLM?
* Explain a result computed by code
- Compute the tax at temperature zero
- Compute it twice and take the average
- Decide which tax law should apply today
= Exact rules belong in deterministic code. The model handles language.
## assignment
Extend `GroundingCheck.cs` in two ways: support dates such as "31 March", and return a structured result (claim, source ids, status, reason) instead of text. Add three new test answers, one of which your check wrongly passes, and explain why. Then take the **Week 1 test**. **Done when** you can name the limits of your own checker.
## revision
- Likely is not the same as true.
- Factuality: the world. Faithfulness: the context.
- Layers: retrieve, instruct, cite, check, review, measure.
- Code for ids and numbers, judge for meaning, people for high impact.
- Test unanswerable questions; track false refusals.
- Never promise zero. Promise control and measurement.
## sources
- [Why Language Models Hallucinate (Kalai et al., 2025)](https://arxiv.org/abs/2509.04664)
- [Retrieval-Augmented Generation (Lewis et al., 2020)](https://arxiv.org/abs/2005.11401)
- [Evaluation libraries for .NET AI apps](https://learn.microsoft.com/dotnet/ai/evaluation/libraries)
