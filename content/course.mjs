// [id, title, milestone, topics, ready lesson ids]
export const modules = [
 [1,'Advanced C# and .NET',6,'OOP principles|SOLID principles|Dependency injection>di|Delegates and events|Generics|LINQ|Collections|Async and await>async|Task and Thread>async|Exception handling|Garbage collection|Memory management|Reflection|Extension methods|Middleware|Design patterns|Repository pattern|Unit of Work|Clean Architecture|Background services|Logging'],
 [2,'AI fundamentals',6,'What is artificial intelligence?>llm|Machine learning vs deep learning>llm|Generative AI>llm|Large language models>llm|Neural networks|Transformers>transformer|Attention mechanism>transformer|Tokens>tokens|Context window>tokens|Temperature>sampling|Top-p>sampling|Inference>sampling|Training>llm|Fine-tuning>llm|Model parameters>llm|Hallucinations>hallucination|Multimodal AI|Open-source vs proprietary models>llm'],
 [3,'Prompt engineering',2,'Fundamentals|System prompts|User prompts|Assistant messages|Zero-shot prompting|Few-shot prompting|Chain-of-thought concepts|Structured prompting|JSON output|Prompt templates|Context management|Function calling|Prompt injection|Prompt security|Prompt evaluation'],
 [4,'OpenAI API with ASP.NET Core',2,'API architecture|API keys and secure configuration|Integrating OpenAI with C#|Chat completion concepts|Responses API|Sending prompts|Receiving responses|Streaming responses|Conversation history|Structured JSON output|Function calling|Tool calling|Token counting|Usage and billing|Error handling|Retry policies|Rate limits|Model selection|Cost optimization'],
 [5,'Embeddings and vector databases',3,'What are embeddings?|How embeddings work|Text embedding models|Vector representation|Vector dimensions|Cosine similarity|Euclidean distance|Semantic search|Vector indexing|Metadata filtering|Hybrid search|Vector databases|PostgreSQL pgvector|Azure AI Search|Vector storage and retrieval'],
 [6,'Retrieval-augmented generation',3,'What is RAG?|Why RAG is needed|RAG vs fine-tuning|RAG architecture|Document ingestion|PDF extraction|DOCX extraction|Text cleaning|Document chunking|Chunk size|Chunk overlap|Embedding generation|Vector storage|Similarity search|Retrieval|Reranking|Context injection|Response generation|Citation generation|Metadata filtering|Hybrid retrieval|RAG evaluation|Hallucination reduction'],
 [7,'AI agents and function calling',4,'What is an AI agent?|Agent vs chatbot|Agent architecture|Tools|Function calling|Tool selection|Planning|Multi-step execution|Agent memory|State management|Human-in-the-loop|Agent orchestration|Agent security|Multi-agent systems|Semantic Kernel agents and Agent Framework|Agent evaluation'],
 [8,'Semantic Kernel and Agent Framework',4,'What is Semantic Kernel?|Why use it?|Architecture|AI service connectors|Plugins|Functions|Native functions|Prompt functions|Function calling|Filters|Memory|Agent orchestration|ASP.NET Core integration|Comparison with direct SDK|Migrating to Microsoft Agent Framework'],
 [9,'Model Context Protocol',4,'What is MCP?|Why MCP was introduced|Architecture|Host|Client|Server|Tools|Resources|Prompts|Transports|Lifecycle and stateless HTTP|Authentication|Security|MCP vs function calling|Building a server|Connecting a client|The .NET SDK'],
 [10,'Azure AI and cloud deployment',5,'Azure fundamentals|Azure OpenAI|Azure AI Foundry|Model deployments|Azure AI Search|App Service|Azure Functions|Key Vault|Storage|Application Insights|Managed identities|Docker|CI/CD|GitHub Actions|Monitoring|Scaling|Cost management'],
 [11,'AI security and production engineering',5,'Prompt injection|Data leakage|Sensitive information protection|API security|Authentication and authorization|JWT|RBAC|Tenant isolation|Rate limiting|Input validation|Output validation|PII protection|Secure document processing|AI audit logs|Responsible AI|Cost controls|Observability|Evaluation and testing'],
 [12,'Python for AI developers',5,'Syntax|Variables|Lists and dictionaries|Functions|Classes|Modules|Virtual environments|pip|JSON|REST API integration|Basic data processing|AI ecosystem overview']
].map(([id,title,milestone,t])=>({id,title,milestone,topics:t.split('|').map(x=>{const[n,l]=x.split('>');return{name:n,lesson:l||null}})}));

export const weeks = [
 {n:1,title:'.NET for AI, and how LLMs work',milestone:1},{n:2,title:'Prompt engineering and the OpenAI API',milestone:2},
 {n:3,title:'Structured output, tools and a real chatbot',milestone:2},{n:4,title:'Embeddings and vector search',milestone:3},
 {n:5,title:'RAG from ingestion to evaluation',milestone:3},{n:6,title:'Agents, Agent Framework and MCP',milestone:4},
 {n:7,title:'Azure, deployment and security',milestone:5},{n:8,title:'Python, capstone and interview drills',milestone:5}];

// Week 1 in full: lesson, exercise (coding id), task
export const week1 = [
 ['di','quota','Find one captive dependency risk in a project you know and write how you would prove it.'],
 ['async','retry','Run AsyncFanOut.cs with limits of 1, 4 and 12 and note the times.'],
 ['llm','usage','Explain an LLM to a non-technical friend in two minutes, without the word "AI".'],
 ['tokens','latest','Write a token budget for an HR chatbot with an 8,000-token allowance per request.'],
 ['transformer','cosine','Draw a transformer block from memory, then compare it with the diagram.'],
 ['sampling','sql-running','Run the Project 1 smoke test, then read OpenAiClient.cs from top to bottom.'],
 ['hallucination','chunk','Take the 50-question Week 1 test and revise every wrong answer.']
];
// Weeks 2 to 8: one line per day (focus | practical task)
export const later = [
 'Prompt fundamentals, system and user roles|Write three versions of one HR prompt and compare them;Zero-shot and few-shot|Build a ticket classifier with 20 labelled examples;Structured prompts and templates|Turn a prompt into a versioned template class;JSON output with schemas|Extract order data into a C# record;Prompt injection and prompt security|Attack your own classifier in ten ways;Prompt evaluation|Create a 30-case test set;OpenAI API architecture, keys and configuration|Weekly test and prompt challenge',
 'Responses API and Chat Completions|Call both and compare the requests;Streaming and conversation history|Add saved conversations to Project 1;Function and tool calling|Let the model call a leave-balance function;Errors, retries and rate limits|Add a circuit breaker to Project 1;Token counting, usage and cost|Build a cost report with SQL;Model selection|Compare two models on your test set;Project 1 complete|Weekly test and a five-minute project explanation',
 'What embeddings are|Embed 50 sentences and inspect neighbours;Similarity measures|Implement cosine and Euclidean distance;PostgreSQL and pgvector|Store and query vectors with EF Core;Indexes: HNSW and IVFFlat|Measure recall and speed;Metadata filters|Filter by tenant and role;Hybrid search|Fuse keyword and vector results;Azure AI Search|Weekly test and semantic search challenge',
 'RAG architecture, RAG vs fine-tuning|Draw the full pipeline;PDF and DOCX extraction, cleaning|Extract five real documents;Chunking, size and overlap|Compare three strategies;Retrieval and reranking|Measure recall at 5;Context, generation and citations|Return page-level citations;RAG evaluation|Build a 50-question test set;Project 2: Chat With PDF|Weekly test and project review',
 'Agents, tools and planning|Build a two-tool agent;Human approval and state|Add an approval step;Semantic Kernel essentials|Read and explain an existing SK plugin;Microsoft Agent Framework|Port that plugin;MCP architecture|Inspect a server with an MCP client;Build an MCP server in .NET|Expose a read-only database tool;Projects 3 and 4|Weekly test and agent security review',
 'Azure fundamentals and Foundry|Create a model deployment;Key Vault and managed identity|Remove the last secret from configuration;Docker and App Service|Deploy Project 1;GitHub Actions|Build, test and deploy on push;Monitoring and cost alerts|Trace one request end to end;JWT, RBAC and tenant isolation|Write tests that try to cross tenants;Production readiness|Weekly test and threat model',
 'Python syntax for C# developers|Port the chunker to Python;Virtual environments, JSON and REST|Call your own API from Python;Project 5: invoice extraction|Extract and validate ten invoices;System design practice|Design three systems in 30 minutes each;Mock interview: .NET and AI basics|Review your weak answers;Mock interview: RAG and architecture|Improve your project stories;Final assessment|50-question test, CV and GitHub review'
].map(w=>w.split(';').map(d=>{const[focus,task]=d.split('|');return{focus,task}}));

export const diagrams = [
 ['enterprise','Enterprise AI application','The model is one box among many. Identity, retrieval filters, validation and logs around it make the system safe.',`flowchart TD
  U[Web client] --> G[ASP.NET Core API<br/>sign-in, limits]
  G --> O[AI orchestration service]
  O --> R[Retrieval with tenant and role filter]
  R --> V[(Vector store)]
  O --> T[Approved tools]
  T --> A{Changes data?}
  A -->|yes| H[Human approval]
  A -->|no| B[(Business systems)]
  H --> B
  O --> M[Model provider]
  M --> C[Output checks]
  C --> G
  O -.-> L[Logs, traces, cost]
  G -.-> L`],
 ['llm-arch','LLM architecture','Text goes in as token ids, passes through many identical blocks, and comes out as one new token.',`flowchart TD
  A[Text] --> B[Tokenizer: text to ids]
  B --> C[Embedding table: ids to vectors]
  C --> D[Transformer block 1]
  D --> E[Transformer block 2]
  E --> F[more blocks]
  F --> G[Output layer: one score per token]
  G --> H[Softmax and sampling]
  H --> I[Next token]
  I -->|added to the input| B`],
 ['transformer','Transformer block','Attention shares information between tokens. The feed-forward network processes each one. The skip arrows are residual connections.',`flowchart TD
  X[Input vectors] --> A[Multi-head attention<br/>causal mask]
  X -->|residual| N1[Add and normalise]
  A --> N1
  N1 --> F[Feed-forward network]
  N1 -->|residual| N2[Add and normalise]
  F --> N2
  N2 --> Y[Output vectors]`],
 ['openai','OpenAI API request lifecycle','This is what Project 1 does, including the retry before any text has been shown.',`sequenceDiagram
  participant B as Browser
  participant A as ASP.NET Core
  participant O as OpenAI
  B->>A: message
  A->>A: validate, trim history
  A->>O: POST /v1/responses, stream
  O-->>A: 429, Retry-After 1
  A->>O: same request again
  loop each piece of text
    O-->>A: response.output_text.delta
    A-->>B: event delta
  end
  O-->>A: response.completed + usage
  A->>A: save turn, log tokens
  A-->>B: event done`],
 ['embedding','Embedding generation','Similar meanings land close together, even when the words differ.',`flowchart TD
  A["How many holidays do I get?"] --> T[Tokenizer]
  B["Annual leave is 24 days"] --> T
  C["Printer is out of paper"] --> T
  T --> M[Embedding model]
  M --> VA["holidays: 0.81, 0.10, ..."]
  M --> VB["leave: 0.78, 0.14, ..."]
  M --> VC["printer: -0.20, 0.90, ..."]
  VA <-->|close| VB
  VA <-->|far apart| VC`],
 ['vector','Vector search','Permissions are applied inside the search, not afterwards.',`flowchart TD
  Q[Question] --> E[Embedding model]
  E --> V[Question vector]
  V --> S[Search index, e.g. HNSW]
  F[Tenant and role filter] --> S
  S --> K[Top candidates]
  Q --> W[Keyword search]
  F --> W
  W --> K2[Top candidates]
  K --> U[Fuse rankings]
  K2 --> U
  U --> R[Rerank, keep the best few]`],
 ['rag','RAG architecture','Two pipelines meet at the vector store. The first runs when documents change, the second on every question.',`flowchart TD
  subgraph Ingestion
    D[PDF or DOCX] --> X[Extract and clean]
    X --> C[Chunk with overlap]
    C --> E1[Embed]
  end
  E1 --> S[(Vectors + text + metadata)]
  subgraph Question time
    Q[Question] --> E2[Embed]
    E2 --> R[Retrieve and rerank]
    R --> P[Build prompt with sources]
    P --> L[LLM]
    L --> A[Answer with citations]
  end
  S --> R`],
 ['agent','AI agent execution','The model proposes and your code decides. Sensitive steps wait for a person, and the loop has a limit.',`flowchart TD
  G[Goal] --> M[Model chooses the next step]
  M --> D{Tool call?}
  D -->|no| F[Final answer]
  D -->|yes| V[Code checks the tool,<br/>arguments and permission]
  V -->|refused| O[Result or error]
  V -->|sensitive| H{Person approves?}
  H -->|no| O
  H -->|yes| T[Run tool]
  V -->|safe| T
  T --> O
  O --> L{Step limit reached?}
  L -->|no| M
  L -->|yes| F`],
 ['mcp','MCP architecture','One protocol between AI applications and tools. In the 2026-07-28 specification the HTTP transport is stateless, so any server instance can answer.',`flowchart TD
  subgraph Host application
    L[LLM] <--> H[Host logic and user consent]
    H <--> C1[MCP client 1]
    H <--> C2[MCP client 2]
  end
  C1 <-->|stdio, local process| S1[MCP server: files]
  C2 <-->|Streamable HTTP| S2[MCP server: HR system]
  S2 --> P[Tools, resources, prompts]
  S2 --> DB[(HR database)]`],
 ['sk','Semantic Kernel architecture','Semantic Kernel 1.x is still supported, but Microsoft Agent Framework is its successor and the choice for new agent projects.',`flowchart TD
  A[Your application] --> K[Kernel]
  K --> C[AI connectors<br/>OpenAI, Azure OpenAI]
  K --> P[Plugins]
  P --> N[Native functions, C#]
  P --> R[Prompt functions]
  K --> F[Filters: logging, approval]
  C --> M[Model]
  M -->|asks for a function| K
  A -.->|new projects| AF[Microsoft Agent Framework<br/>agents, sessions, workflows]
  AF --> X[Microsoft.Extensions.AI<br/>IChatClient]
  X --> M`],
 ['cloud','Cloud deployment','No secrets in the pipeline or the app: both use federated or managed identity.',`flowchart TD
  D[Git push] --> G[GitHub Actions<br/>build, test, evaluate]
  G --> I[Container registry]
  I --> W[Azure App Service]
  W -->|managed identity| K[Key Vault]
  W -->|managed identity| O[Azure OpenAI deployment]
  W --> P[(PostgreSQL + pgvector)]
  W --> B[Blob Storage: documents]
  B --> Fn[Azure Functions: ingestion]
  Fn --> P
  W -.-> AI[Application Insights]
  Fn -.-> AI`]
].map(([id,title,text,code])=>({id,title,text,code}));

export const challenges = [
 {id:'chunk',kind:'RAG',level:'Intermediate',title:'Split text into overlapping chunks',file:'Challenges.cs',tag:'chunk',problem:'Write Chunk(text, size, overlap), which splits text into word chunks of at most size words, each repeating the last overlap words of the one before. Reject settings that could never finish.',io:'"a b c d e f g", size 4, overlap 2\n-> ["a b c d", "c d e f", "e f g"]\n"a b", size 4, overlap 1 -> ["a b"]\n"" -> []',hints:['How far does the start move each time?','What happens if overlap is equal to size?','When should the loop stop, so that the last chunk is not only repeated words?'],why:'The start moves by size - overlap. If that is zero the loop never ends, so the guard is part of the solution. The break prevents a final chunk that contains only overlap. Real systems prefer to split at headings and sentences first, then apply a limit.',big:'Time O(n x size / step), where step = size - overlap, because overlapped words are copied again. Space is the same.'},
 {id:'cosine',kind:'C#',level:'Beginner',title:'Cosine similarity',file:'Challenges.cs',tag:'cosine',problem:'Write Cosine(a, b) for two vectors. It returns a value from -1 to 1. Handle different lengths and zero vectors deliberately.',io:'[1,2] and [2,4] -> 1\n[1,0] and [0,1] -> 0\n[0,0] and [1,1] -> 0 (chosen behaviour)',hints:['You need three sums, and one loop is enough.','Division by zero gives NaN, which breaks sorting later.'],why:'Cosine compares direction and ignores length. If both vectors are already normalised, as many embedding APIs return them, the dot product alone gives the same result. In production, TensorPrimitives.CosineSimilarity from System.Numerics.Tensors uses hardware acceleration.',big:'Time O(d), space O(1), for d dimensions.'},
 {id:'retry',kind:'AI integration',level:'Advanced',title:'Retry with backoff and jitter',file:'Challenges.cs',tag:'retry',problem:'Write RetryAsync, which retries only temporary failures, up to maxAttempts, waiting a random time whose ceiling doubles at each attempt. It must honour cancellation and rethrow the last error.',io:'Fails twice with a timeout, then succeeds -> returns the value, 3 calls\nThrows ArgumentException -> 1 call, exception reaches the caller',hints:['An exception filter (when) keeps the original stack trace.','Why would 500 clients that all wait exactly 2 seconds be a problem?'],why:'Jitter spreads clients out, so they do not all return at the same moment. The filter means permanent errors are never caught. In a real app also respect Retry-After, and use Microsoft.Extensions.Http.Resilience instead of maintaining your own.',big:'At most maxAttempts calls. The worst total wait is about baseDelay x 2^(attempts - 1).'},
 {id:'rrf',kind:'RAG',level:'Advanced',title:'Fuse keyword and vector rankings',file:'Challenges.cs',tag:'rrf',problem:'Implement Reciprocal Rank Fusion. Each list gives an item 1 / (k + rank), with rank starting at 1. Return ids by total score, highest first, with ties in id order.',io:'[a,b,c] and [b,d,a], k = 60\n-> [b, a, d, c]',hints:['You do not need the original scores at all.','An item missing from a list simply adds nothing.'],why:'Keyword scores and vector distances are on different scales and cannot be added safely. Ranks can. "b" wins because both searches place it high. This is the usual method behind hybrid search.',big:'Time O(n log n) for the sort, space O(n).'},
 {id:'usage',kind:'LINQ',level:'Intermediate',title:'Top tenants by token use',file:'Challenges.cs',tag:'usage',problem:'From a list of (tenant, tokens) calls, return the top n tenants with their total and their percentage of all tokens, to one decimal place. The result must be stable when totals are equal.',io:'acme 300, globex 100, acme 200, initech 400; n = 2\n-> acme 500 50%, initech 400 40%',hints:['The percentage is of everyone, not only of the top n.','What happens with an empty list?'],why:'ToList() runs the grouping once. Without it, the grand total and the final query would each group the data again. ThenBy makes reports repeatable.',big:'Time O(m + t log t) for m calls and t tenants.'},
 {id:'latest',kind:'LINQ',level:'Beginner',title:'Latest published version',file:'Challenges.cs',tag:'latest',problem:'From rows of (doc, version, status), return the highest published version of each document. Documents with no published version are left out.',io:'hr 1 published, hr 3 draft, hr 2 published, it 1 draft\n-> { hr: v2 }',hints:['Does the filter belong before or after grouping?','MaxBy returns the row, Max returns the number.'],why:'Filtering first stops draft 3 from hiding published 2. The same mistake in a RAG index means that drafts, or nothing at all, get served.',big:'Time O(n), space O(d) for d documents.'},
 {id:'sql-running',kind:'SQL',level:'Intermediate',title:'Running cost per tenant',file:'challenges.sql',tag:'running',problem:'From ai_usage, show each row with the tenant\'s running total of cost, in date order.',io:'acme   2026-12-01 0.10 -> 0.10\nacme   2026-12-02 0.40 -> 0.50\nacme   2026-12-03 0.20 -> 0.70\nglobex 2026-12-01 0.05 -> 0.05\nglobex 2026-12-03 0.15 -> 0.20',hints:['A window function keeps every row, GROUP BY does not.','What if two rows share a date?'],why:'PARTITION BY restarts the sum for each tenant. The explicit ROWS frame matters: the default frame is RANGE, which adds all rows with equal order values at once. Works in SQL Server, PostgreSQL, Oracle and DB2.',big:'One sort per partition, or none with an index on (tenant, used_on, id).'},
 {id:'sql-latest',kind:'SQL',level:'Intermediate',title:'Newest published document',file:'challenges.sql',tag:'latest',problem:'Return one row per document: the newest version whose status is published.',io:'1 | 2 | Leave policy\n2 | 1 | Travel policy',hints:['Number the rows inside each document.','You cannot use a window function in WHERE at the same level.'],why:'ROW_NUMBER gives exactly one row per document. RANK could return ties. The CTE is needed because window functions are calculated after WHERE.',big:'An index on (doc_id, version DESC) avoids a full sort.'},
 {id:'sql-roles',kind:'SQL',level:'Advanced',title:'Documents a user may see',file:'challenges.sql',tag:'roles',problem:'For a user with the roles employee and hr, list the newest published version of every document they can read. No duplicates, although a document may match both roles.',io:'1 | 2 | Leave policy\n2 | 1 | Travel policy',hints:['What does a JOIN do when two roles match?','Why is "Bonus policy" missing?'],why:'EXISTS asks a yes or no question, so two matching roles do not duplicate the row. DISTINCT over a JOIN hides the problem and does extra work. Bonus policy has only a draft. This is the relational version of role-filtered retrieval.',big:'Index document_roles on (doc_id, role).'},
 {id:'quota',kind:'ASP.NET Core',level:'Advanced',title:'Token quota as an endpoint filter',file:'QuotaFilter.cs',tag:'quota',problem:'Protect POST /ask with a filter that estimates tokens, reserves them from a tenant\'s quota, and returns 429 when the limit would be passed. Two requests at the same time must not exceed the limit together.',io:'Limit 100. 240 characters is about 60 tokens.\nacme -> 200, acme again -> 429, globex -> 200',hints:['Check-then-add in two steps is a race.','TryUpdate succeeds only if the value is still what you read.'],why:'The compare-and-swap loop makes the check and the change one step. The quota is checked before the model is called, when refusing is still free. With several servers, move the counter to Redis or SQL, and take the tenant from the token.',big:'O(1) per request, with retries only when requests collide.'}
];

export const projects = [
 {id:'chatbot',n:1,title:'AI chatbot using ASP.NET Core',ready:true},
 {id:'pdf',n:2,title:'Chat With PDF using RAG',milestone:3,brief:['Upload PDF or DOCX files and ask questions about them','Page-level citations and an honest "not found"','ASP.NET Core, React + TypeScript, OpenAI embeddings, PostgreSQL with pgvector'],diagram:'rag'},
 {id:'enterprise',n:3,title:'Enterprise assistant with role-based access',milestone:4,brief:['JWT sign-in, roles and tenant isolation','Role filters inside the search query','Audit log, quotas and feedback'],diagram:'enterprise'},
 {id:'agent',n:4,title:'Agent for approved business workflows',milestone:4,brief:['Leave requests and purchase approvals through tools','A person approves every change','Step limits, idempotent tools, full trace'],diagram:'agent'},
 {id:'invoice',n:5,title:'Invoice and document extraction',milestone:5,brief:['Extract fields into a strict schema','Validate totals, tax and duplicates in code','Review screen for uncertain fields'],diagram:'cloud'}
];

export const chatbotGuide = [
 ['Requirements','- Users hold a conversation, and answers stream in as they are generated.\n- The bot remembers earlier turns within a token budget.\n- The API key never reaches the browser or the source code.\n- It survives temporary provider errors and reports permanent ones clearly.\n- Each address is limited to 20 requests a minute, and every answer logs its token use.\n\nOut of scope for now: sign-in, and storage that survives a restart.'],
 ['Architecture','The browser talks only to your API. The API owns the key, the history and the limits. `OpenAiClient` is the single class that knows the provider, so changing providers means changing one file.\n\nThe project calls the HTTP API directly on purpose. You see what the SDKs do for you, and it needs no packages. In Milestone 2 you will replace this class with the official SDK behind `IChatClient`.'],
 ['Database design','Version 1 keeps conversations in memory, which keeps the focus on the model call. The tables for the next version:\n\n```sql\nCREATE TABLE conversations (\n  id uniqueidentifier PRIMARY KEY,\n  user_id nvarchar(100) NOT NULL,\n  created_at datetimeoffset NOT NULL,\n  summary nvarchar(max) NULL\n);\nCREATE TABLE messages (\n  id bigint IDENTITY PRIMARY KEY,\n  conversation_id uniqueidentifier NOT NULL REFERENCES conversations(id),\n  role varchar(10) NOT NULL CHECK (role IN (\'user\', \'assistant\')),\n  content nvarchar(max) NOT NULL,\n  input_tokens int NULL, output_tokens int NULL,\n  created_at datetimeoffset NOT NULL\n);\nCREATE INDEX ix_messages_conversation ON messages (conversation_id, id);\n```\n\n**Oracle:** use `RAW(16)` for the id, `CLOB` for content and `GENERATED ALWAYS AS IDENTITY`. **DB2:** `CHAR(36)` for the id, `CLOB` for content, and the same identity clause. These tables are a design and are not part of the tested code.'],
 ['API design','| Call | Purpose | Result |\n|---|---|---|\n| `POST /api/conversations` | Start a chat | 200 with an id |\n| `POST /api/conversations/{id}/messages` | Send text | 200 event stream |\n| `GET /health` | Liveness check | 200 |\n\nThe stream sends `delta` events with text, then `done` with token counts, or `error`. Before the stream starts, mistakes return normal problem details: 400 for bad input, 404 for an unknown chat, 429 for too many requests.'],
 ['Folder structure','```\nprojects/\n  ai-chatbot/\n    Program.cs            endpoints and wiring\n    OpenAiOptions.cs      validated settings\n    OpenAiClient.cs       provider calls, retry, stream parsing\n    ConversationStore.cs  history and trimming\n    wwwroot/index.html    chat page\n    Dockerfile\n  ai-chatbot-tests/\n    FakeOpenAi.cs         stand-in for the provider\n    smoke.sh              end-to-end checks\n```'],
 ['Implementation','@files'],
 ['Code explanation','Follow one message through the code:\n\n1. `Program.cs` validates the text and finds the conversation. Nothing has been streamed yet, so it can still return a proper status code.\n2. `ReplyAsync` takes the conversation\'s `Gate`, so two browser tabs cannot interleave their turns.\n3. `ConversationStore.Fit` keeps the newest messages within the budget.\n4. `SendWithRetryAsync` posts with `ResponseHeadersRead`. Without that option, `HttpClient` would buffer the entire answer and streaming would be lost.\n5. `SseParser` turns the response into events, and `response.output_text.delta` carries the text.\n6. `MoveNextAsync` is guarded by try/catch while `yield return` stays outside, because C# forbids yielding inside a try block that has a catch.\n7. The question and answer are saved together, and only after success.\n\n`store = false` asks the provider not to keep the response for later retrieval, since this app manages its own history.'],
 ['Testing','`smoke.sh` starts a fake provider and the real app, then checks eight behaviours over HTTP. It needs no key and costs nothing.\n\n@out:smoke\n\nThis was run on .NET 10 before publishing. **It has not been run against the live OpenAI API**, because no key was available, so make that your first step. Good next tests: xUnit tests for `Fit`, and `WebApplicationFactory` for the endpoints.'],
 ['Error handling','| Situation | Behaviour |\n|---|---|\n| Missing key or model | App refuses to start and names the setting |\n| 429 rate limit, 5xx, network | Up to 3 attempts, respects `Retry-After` |\n| 429 `insufficient_quota` | No retry, since waiting will not add credit |\n| Failure mid-answer | `error` event, and the turn is not saved |\n| User closes the page | Token cancels the provider call |\n\nRetries happen only before the first token. After that, a retry would repeat text the user has already seen.'],
 ['Security','- Keep the key in user secrets locally, and in an environment variable or Key Vault when deployed.\n- The page writes model output with `textContent`, so HTML in an answer is shown and never executed.\n- Input is limited to 4,000 characters, and output by `MaxOutputTokens`.\n- Users see general error messages. Details go to the server log, which records token counts and not message text.\n\n**Before real users:** add sign-in. At present anyone with a conversation id can continue that chat. Behind a proxy, configure forwarded headers, or the rate limit will treat everyone as one address.'],
 ['Deployment','```bash\ndocker build -t ai-chatbot .\ndocker run -p 8080:8080 -e OpenAI__ApiKey -e OpenAI__Model ai-chatbot\n```\n\nThe double underscore maps to the `OpenAI:ApiKey` setting. The container runs as a non-root user. On Azure App Service, use the container image, a Key Vault reference for the key, `/health` as the health check path, and one instance until history moves to a database.\n\nThe Dockerfile was not built here, because Docker was not available.'],
 ['Interview explanation','A 90-second version in your own words:\n\n"I built a streaming chatbot on ASP.NET Core 10. I called the Responses API directly first, because I wanted to understand the protocol before using an SDK. The interesting part was failure. A 429 can mean slow down or no credit, and only the first is worth a retry. Once a token has been streamed you can no longer change the status code, so I send an error event and do not save the turn. I tested all of that against a fake provider, so the tests are free and repeatable. Before production I would add sign-in, a database for history, and an evaluation set."\n\n**Expect these follow-ups:** Why SSE and not SignalR? What happens with two servers? How would you stop a user from spending the whole budget? How would you switch providers?']
];
