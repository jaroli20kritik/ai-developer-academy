id: transformer
title: Transformers and attention
module: 2
mins: 75
code: Attention.cs
## intro
The transformer, introduced in 2017, is the network design behind almost every modern LLM. Its key idea is **attention**: for each token, the model works out which other tokens matter and mixes in their information.

You will not build one at work. You will be asked to explain one, and understanding it makes context limits, cost and embeddings easier to reason about.
## why
- "Explain attention" is a standard GenAI interview question, even for application roles.
- It explains why long inputs cost more, why output is sequential and why word order needs special handling.
- Embedding models, which you use for search, are transformers too.
## hinglish
Sentence lo: "Invoice manager ko bheja, lekin **woh** reject ho gaya." Yahan "woh" ka matlab invoice hai ya manager? Aap poora sentence dekh kar samajh jaate ho. Attention model ke liye wahi kaam karta hai.

Har token teen cheezein banata hai:

- **Query**: "mujhe kya chahiye?"
- **Key**: "mere paas kis type ki information hai?"
- **Value**: "meri asli information yeh hai."

Query ko sab Keys se match karte hain. Jiska match achha, uska weight zyada. Phir Values ko weights ke hisaab se mila dete hain. Bas yahi attention hai: **weighted average**, jisme weights model khud seekhta hai.
## technical
**Before transformers**, recurrent networks read text one step at a time. That was slow to train and lost information over long distances. Attention connects any two positions directly and processes them in parallel.

**Scaled dot-product attention:**

`Attention(Q, K, V) = softmax(Q * K^T / sqrt(d_k)) * V`

- `Q * K^T` scores each pair of tokens.
- Dividing by `sqrt(d_k)` keeps scores from growing with vector size, which would push softmax towards a single winner and make training harder.
- Softmax turns scores into weights that add up to 1.
- Multiplying by `V` mixes the information.

**Causal mask.** In a text generator, a token may not look at later tokens, so those scores are set to minus infinity and their weights become 0.

**Multi-head attention** runs several attentions in parallel with different learned projections, so heads can pick up different relationships.

**A transformer block** has attention, then a feed-forward network applied to each token, with residual connections and normalisation around both. Models stack dozens of blocks.

**Position.** Attention alone ignores order, so position information is added. Many current LLMs use rotary position embeddings.

**Families.** *Encoder* models see the whole text and suit embeddings and classification (BERT). *Decoder* models use the causal mask and generate (GPT). *Encoder-decoder* models suit translation (T5).

**Cost.** Basic attention compares every pair, so work grows with the square of the length. During generation, a **KV cache** stores the keys and values of earlier tokens so they are not recomputed; it saves time and uses GPU memory. Many models add optimised variants to cut this cost.
## analogy
A meeting where you must write one line of summary. Your question is the query. Each colleague has a badge saying what they know about (key) and has the knowledge itself (value). You listen mostly to those whose badge matches your question, and a little to others. Multi-head attention is several note-takers, each with a different question.
## diagram
flowchart TD
  X[Token embeddings + position] --> Q[Query]
  X --> K[Key]
  X --> V[Value]
  Q --> S[Scores: Q x K, scaled]
  K --> S
  S --> M[Causal mask]
  M --> SM[Softmax = weights]
  SM --> W[Weighted sum]
  V --> W
  W --> AN[Add and normalise]
  X --> AN
  AN --> FF[Feed-forward network]
  FF --> AN2[Add and normalise]
  AN --> AN2
  AN2 --> N[Next block, repeated many times]
## steps
1. Each token becomes a vector, with position information.
2. Learned matrices produce a query, key and value for each token.
3. Each query is compared with the keys it may see.
4. Scores are scaled, masked and passed through softmax.
5. The values are combined using those weights.
6. A feed-forward network processes each token's result.
7. After the last block, the final vector of the last token gives the scores for the next token.
## lines
- `q`, `k` and `v` are set by hand here so that you can follow them. In a real model they come from learned matrices and have hundreds of dimensions or more.
- `j <= i` is the causal mask: later tokens get minus infinity, so their weight is 0.
- `/ Math.Sqrt(k[j].Length)` is the scaling term.
- `Softmax` subtracts the maximum first. The result is the same and `Math.Exp` cannot overflow.
- The inner loop over `d` builds the weighted sum of values.
- In the output, "it" gives weight 0.81 to "invoice". That is attention linking a pronoun to its noun. The first row can see only itself, so its weight is 1.00.
## usecase
You will use this knowledge indirectly. When a RAG prompt with 30 chunks is slow, you know why length costs time. When a team suggests a generative chat model for similarity search, you can explain that an embedding model is the right tool. When self-hosting, you know that the KV cache limits how many users fit on a GPU.
## mistakes
- Saying attention "understands" text. It computes learned weights.
- Reading attention weights as a complete explanation of an answer.
- Saying all transformers generate text. Encoders do not.
- Forgetting position: without it, "A approved B" and "B approved A" look alike.
- Claiming that softmax is used because it is fast. It is used because it gives positive weights that sum to 1.
## practices
- Be able to explain it in 30 seconds, in 3 minutes, and with a drawing.
- Connect each part to an engineering effect: length to cost, KV cache to memory, causal mask to sequential output.
- Be honest about depth. "I use these models and understand the mechanism; I do not train them" is a good answer for this role.
## iq
Q[B]: Explain a transformer without mathematics.
A: It is a network that reads all tokens together and lets each one gather information from the others that matter. Many such layers in a row build up an understanding of context. A generator then predicts the next token from the result.
X: In "The bank approved the loan", nearby words tell the model that "bank" is a company and not a river bank.
F: What did it replace? (Mostly recurrent networks such as LSTMs.)
E: A clear picture in under a minute.
Q[B]: Why did transformers replace RNNs?
A: RNNs read step by step, so training could not be parallelised well, and distant information faded. Attention links any two positions directly and runs in parallel on GPUs, which made very large models practical.
X: A pronoun on page 2 can connect to a name on page 1 in one step.
F: Is generation parallel too? (No. Training and reading the prompt are; output is one token at a time.)
E: Parallelism and long-range links.
Q[I]: What are query, key and value?
A: Three vectors made from each token by learned matrices. The query says what the token is looking for, the key what it can offer, and the value what it passes on. Query-key similarity gives the weights used to mix the values.
X: A search engine comparison helps: search text, index entry, document content.
F: Why separate key and value? (What makes a token relevant can differ from the information it should contribute.)
E: Roles explained, not only names.
Q[I]: Why divide by the square root of d_k?
A: Dot products tend to grow with the number of dimensions. Large scores make softmax almost one-hot, gradients become tiny, and learning slows. Scaling keeps the scores in a useful range.
X: Remove the division in `Attention.cs` and the weights become more extreme.
F: Does it change which token scores highest? (No, only how sharp the distribution is.)
E: The link between size, softmax and gradients.
Q[I]: What is the causal mask?
A: It stops a token from attending to later tokens by setting those scores to minus infinity before softmax. Training can then predict every position at once without seeing the answers.
X: In the lab's output, the upper-right part of the weights is all zeros.
F: Do encoder models use it? (No, they look both ways.)
E: That it prevents cheating during training.
Q[A]: Why use multiple heads?
A: One attention gives one set of weights. Several heads with their own projections can capture different relationships at once, and their outputs are joined and projected. Each head works in a smaller dimension, so total cost stays similar to one large head.
X: One head may link pronouns to nouns while another follows verb and object, although many heads are not so easy to interpret.
F: Are heads assigned roles by people? (No, the roles are learned.)
E: No overclaiming about what each head means.
Q[A]: What is the KV cache and why should an application developer care?
A: It stores keys and values for tokens already processed, so each new token needs only its own computation. It makes generation practical, and it takes GPU memory for every active conversation. It is why long context lowers the number of simultaneous users on your own GPU, and it is the idea behind provider prompt caching.
X: A self-hosted model serves 40 short chats but only a few with full documents attached.
F: Is this the same as caching responses? (No. The output is still generated each time.)
E: A connection to capacity and price.
Q[A]: How do encoder and decoder models differ in use?
A: Encoders read the full text in both directions and produce representations, which suits embeddings, classification and reranking. Decoders use a causal mask and generate text. Encoder-decoders read one sequence and generate another.
X: A RAG system often uses both: an encoder-style model to embed and rerank, and a decoder to answer.
F: Which is GPT? (Decoder-only.)
E: The right tool for each step.
Q[E]: How does attention explain the cost of long prompts?
A: In basic attention each token is compared with all others, so work grows roughly with the square of the length. Optimised methods reduce this, but long prompts still raise time to first token, memory use and price.
X: Cutting retrieved context from 20 chunks to 6 reduced waiting time and removed distracting text.
F: Does the API price grow with the square? (No. Pricing is usually per token, sometimes with a higher rate for very long input.)
E: You keep computational cost and billing apart.
Q[S]: A colleague proposes training our own transformer on company documents. What do you say?
A: Training from scratch needs huge data, GPUs and specialists, and the result would still lack permissions and citations. Try prompting, then RAG, then fine-tuning an existing model if behaviour is the problem. Agree on a measured gap before spending on each step.
X: The real need was "answer from our manuals", which a RAG prototype can test quickly.
F: When would training make sense? (A special domain or data type, large scale, and a team to maintain it.)
E: A respectful route from idea to measured decision.
## mcq
Q: What does attention compute for each token?
* A weighted mix of information from other tokens
- The dictionary meaning of the token
- A random sample of the earlier tokens
- The number of times the token has appeared
= Weights come from query-key similarity, and the values are mixed with them.
Q: What does the causal mask prevent?
* A token from using later tokens
- A token from using itself
- Two heads from learning the same pattern
- The model from repeating a sentence
= Without it, the model would see the answer during training.
Q: Why is softmax applied to the scores?
* To get positive weights that add up to 1
- To sort the tokens in alphabetical order
- To reduce the number of model parameters
- To convert the tokens back into text
= Those weights define how much each value contributes.
Q: Attention on its own ignores word order. What fixes this?
* Position information added to the tokens
- A larger vocabulary for the tokenizer
- A higher temperature at inference time
- Sorting tokens before they are processed
= Rotary embeddings are a common method today.
Q: Which model type is the natural choice for semantic search vectors?
* An embedding model, typically encoder-style
- A decoder with a very high temperature
- An image diffusion model
- A tokenizer with a large vocabulary
= Embedding models are trained to place similar meanings close together.
Q: What does the KV cache store?
* Keys and values of tokens already processed
- Finished answers to repeated questions
- API keys and their configuration values
- The training documents of the model
= It avoids recomputing earlier tokens at each generation step.
Q: What would removing the sqrt(d_k) scaling tend to do?
* Make the attention weights more extreme
- Make every attention weight exactly equal
- Remove the need for the softmax function
- Let tokens attend to future positions
= Larger scores push softmax towards a single winner.
Q: In the lab output, the first token has weight 1.00 on itself. Why?
* It has no earlier token it may attend to
- It is the most important word in the text
- Its value vector has the largest numbers
- The softmax function failed for that row
= The mask hides everything after it, so only one score remains.
Q: What is the role of the feed-forward network in a block?
* To process each token's vector after attention
- To send the output to the user's browser
- To choose which model the request will use
- To compare each token with all the others
= Attention moves information between tokens; the feed-forward part transforms each one.
Q: Which statement about attention weights is most accurate?
* They are a clue, not a full explanation of the answer
- They prove which document the answer came from
- They are set by engineers for each language
- They stay the same for every possible input
= For real traceability use citations and checks on the source text.
## assignment
In `Attention.cs`, change the query of "it" to `[0, 2]` and predict which word it will now attend to. Then draw a transformer block from memory and explain it aloud in three minutes, recording yourself. **Done when** your drawing includes residual connections, and your explanation mentions scaling and the mask.
## revision
- Attention = weighted average with learned weights.
- Q: what I need. K: what I offer. V: what I pass on.
- Scale, mask, softmax, mix.
- Block: attention + feed-forward, each with residual and normalisation.
- Encoder for embeddings, decoder for generation.
- KV cache: faster output, more GPU memory.
## sources
- [Attention Is All You Need (Vaswani et al., 2017)](https://arxiv.org/abs/1706.03762)
- [RoFormer: rotary position embedding (Su et al., 2021)](https://arxiv.org/abs/2104.09864)
- [BERT (Devlin et al., 2018)](https://arxiv.org/abs/1810.04805)
