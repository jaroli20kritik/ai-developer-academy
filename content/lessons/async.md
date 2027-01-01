id: async
title: Async, cancellation and streaming
module: 1
mins: 75
code: AsyncFanOut.cs
## intro
You know `async` and `await`. AI work stresses them harder than ordinary CRUD: one model call may take 20 seconds, answers arrive word by word, and indexing a document means hundreds of calls. This lesson covers what `await` really does, bounded parallelism, cancellation and `IAsyncEnumerable<T>`.
## why
- A server that blocks a thread for 20 seconds per chat falls over with a few hundred users. One that awaits does not.
- Every token you generate after the user closes the tab is money spent for nothing. Cancellation stops it.
- Streaming is how every chat product feels fast, and in C# streaming is `IAsyncEnumerable<T>`.
## hinglish
`await` ka matlab "thread ko rok do" nahi hai. Matlab hai: "yeh kaam chal raha hai, tab tak thread kisi aur ka kaam kare; jab result aaye, yahin se aage badhna."

Waiter ki tarah: order kitchen mein diya, phir waiter khada nahi rehta, doosri table par jaata hai. `.Result` likhna matlab waiter kitchen ke darwaze par khada hai. Das waiter khade ho gaye to restaurant band, jabki kitchen khaali hai. Yahi **thread pool starvation** hai.

**CancellationToken** matlab customer chala gaya, order cancel karo. **IAsyncEnumerable** matlab poori thali ka wait mat karo, jo roti ban gayi woh bhej do.
## technical
The compiler rewrites an `async` method into a state machine. At an `await` on unfinished work, the method registers a continuation and returns; no thread is held while I/O is in flight. When it completes, the continuation runs on a thread pool thread. ASP.NET Core has no `SynchronizationContext`, so the classic `.Result` deadlock of old ASP.NET and WinForms does not occur there, but blocking still wastes threads and causes **starvation**: queued work waits while the pool adds threads slowly.

**Task and Thread.** A `Thread` is an operating system resource with its own stack. A `Task` represents a result that will exist later, and may use no thread at all. Use `Task.Run` to move CPU-heavy work off a UI thread; in ASP.NET Core it rarely helps, as it only swaps one pool thread for another.

**Bounded parallelism.** `Task.WhenAll` over 500 items starts 500 calls and earns you rate-limit errors. Limit it with `SemaphoreSlim` or `Parallel.ForEachAsync`.

**Cancellation is cooperative.** A token only signals. Each method must pass it on or check it. In ASP.NET Core, a `CancellationToken` endpoint parameter is bound to `HttpContext.RequestAborted`.

**Streaming.** An `async` method returning `IAsyncEnumerable<T>` can both `await` and `yield return`. `[EnumeratorCancellation]` links a token given through `WithCancellation` to the method's parameter. C# does not allow `yield return` inside a `try` that has a `catch`, which affects how you handle errors in a stream.
## analogy
A dosa counter with four tawas. Twelve orders come in. Serving one at a time is slow, and twelve at once is impossible. Four run together and the next starts when a tawa is free. That is `SemaphoreSlim(4)`. Handing over each dosa as it is ready, without waiting for the whole table's order, is streaming.
## diagram
sequenceDiagram
  participant U as Browser
  participant A as ASP.NET Core
  participant M as Model API
  U->>A: POST message
  A->>M: request, stream=true
  Note over A: thread returns to the pool
  M-->>A: token 1
  A-->>U: token 1
  M-->>A: token 2
  A-->>U: token 2
  U--xA: user closes the tab
  A--xM: token cancelled, call stops
## steps
1. The endpoint runs on a pool thread until its first unfinished `await`.
2. The thread returns to the pool and the socket waits without one.
3. Data arrives, and the continuation is queued to the pool.
4. `yield return` hands one item to the consumer, which writes it to the response.
5. If the client disconnects, `RequestAborted` fires and the token cancels the outgoing call.
6. `OperationCanceledException` unwinds the stack and `finally` blocks release the semaphore.
## lines
- `new CancellationTokenSource(TimeSpan.FromSeconds(5))` sets a time limit for the whole operation.
- `await gate.WaitAsync(ct)` waits for a free slot without holding a thread. It sits **before** the `try`, so a cancelled wait does not release a slot it never took.
- `finally { gate.Release(); }` returns the slot even when the call fails.
- `Task.WhenAll` returns results in input order, whatever order they finished in. That matters when vector 7 must belong to chunk 7.
- 12 items, 4 at a time, 200 ms each gives 3 rounds, or about 600 ms. The output confirms it.
- `[EnumeratorCancellation]` makes `WithCancellation(token)` reach this method.
## usecase
Indexing a 300-page policy manual makes about 900 chunks. The worker batches them and sends a few batches in parallel, respects the provider's rate limit, and passes the host's stopping token so a deployment can interrupt it cleanly. In the chat endpoint, each token from the model is forwarded to the browser as it arrives.
## mistakes
- `.Result` or `.Wait()` in request code.
- `async void` outside event handlers: the caller cannot await it, and an exception can end the process.
- Accepting a `CancellationToken` and not passing it to the HTTP call.
- Unlimited `Task.WhenAll` against a rate-limited API.
- Fire-and-forget `Task.Run` in a controller: scoped services are disposed underneath it and errors vanish. Use a queue and a `BackgroundService`.
- Logging user cancellation as an error.
## practices
- Async all the way from endpoint to driver.
- Make `CancellationToken` the last parameter and pass it everywhere.
- Put a limit on every fan-out, and take the number from configuration.
- Set timeouts suited to models: long in total, shorter for the first token.
- Use `ValueTask` only after measuring; `Task` is the right default.
## iq
Q[B]: What does await actually do?
A: If the awaited task is complete, execution continues straight on. If not, the method saves its state, registers a continuation and returns to its caller. No thread waits. When the result is ready, the rest of the method runs.
X: During a 15-second model call, the server uses that thread to serve other requests.
F: Does `async` create a new thread? (No.)
E: "It frees the thread", not "it runs in the background".
Q[B]: What is the difference between Task and Thread?
A: A thread is an OS resource that executes code. A task is a promise of a result. I/O tasks use no thread while waiting; CPU tasks run on pool threads.
X: Five hundred waiting model calls are five hundred tasks and close to zero blocked threads.
F: When would you create a Thread yourself? (Rarely; perhaps for a dedicated long-running loop.)
E: I/O-bound versus CPU-bound.
Q[I]: Why is .Result dangerous in ASP.NET Core if it has no SynchronizationContext?
A: It will not cause the classic deadlock, but it blocks a pool thread for the whole wait. Under load all threads are blocked, continuations have nowhere to run, and latency climbs while CPU stays low. That is starvation.
X: A service at 10% CPU times out at 100 users, and a dump shows most threads inside `Task.Result`.
F: How would you confirm it? (`dotnet-counters`: thread pool thread count and queue length keep rising.)
E: Low CPU with high latency, and the name "starvation".
Q[I]: How do you call an API for 1,000 items without overloading it?
A: Limit concurrency with `Parallel.ForEachAsync` and `MaxDegreeOfParallelism`, or with `SemaphoreSlim` when you need ordered results. Batch first if the API accepts arrays. Add retry with backoff for 429 responses.
X: Embedding endpoints take many texts in one call, so 1,000 chunks can become 10 requests.
C: await Parallel.ForEachAsync(batches,
C:     new ParallelOptions { MaxDegreeOfParallelism = 4, CancellationToken = ct },
C:     async (batch, token) => await EmbedAsync(batch, token));
F: How do you choose the limit? (From the provider's requests and tokens per minute, then measure.)
E: Batching before parallelism.
Q[I]: How does cancellation flow from browser to model?
A: The browser disconnects, ASP.NET Core triggers `RequestAborted`, and the token in the endpoint is cancelled. If you passed it to `HttpClient`, the call is aborted. If you did not, the model goes on generating and you go on paying.
X: A "Stop" button calls `AbortController.abort()`, and the same path stops the cost.
F: Should you save the partial answer? (A product decision; if so, save with a token that is not the cancelled one.)
E: You link it to cost.
Q[A]: What is IAsyncEnumerable and when is it better than Task of List?
A: It is a stream of items produced asynchronously. Use it when items arrive over time or the total is large: the consumer starts at once and memory stays flat. Use a list when the consumer needs everything or the connection should be released quickly.
X: Chat tokens stream; a dropdown of 20 departments returns a list.
F: What happens if you enumerate it twice? (The method runs twice, so there are two model calls.)
E: The trade-off, including the repeated execution trap.
Q[A]: How do you handle errors halfway through a streamed response?
A: The status code has already been sent, so you cannot return 500. Send an explicit error event, close the stream, and let the client show the partial text with a notice. In C#, guard `MoveNextAsync` with try/catch and keep `yield return` outside, because yielding inside a try with a catch is not allowed.
X: Project 1 does this, and its test drops the connection mid-answer to prove it.
F: Can you retry? (Safely only before the first token has been shown.)
E: You have noticed that the headers are already gone.
Q[E]: What happens when one task in Task.WhenAll fails?
A: The others continue. When all have finished, `await` throws the first exception. All of them are in the returned task's `Exception.InnerExceptions`. If the rest should stop, cancel a linked token yourself.
X: One bad page in 900 should not lose 899 embeddings: catch per item and return a result object.
F: And `Task.WhenAny`? (Returns the first to finish, and you must still observe the rest.)
E: Partial failure handled by design.
Q[E]: When do you need ConfigureAwait(false)?
A: In library code that may run under a synchronization context, such as WPF or old ASP.NET. ASP.NET Core application code has no such context, so it makes no difference there.
X: A shared SDK used by a WPF client and a Web API uses it; the Web API's own services do not.
F: Does it guarantee a different thread? (No.)
E: A reason, not a blanket rule.
Q[S]: Users start long AI jobs such as analysing a 500-page file. How do you design the endpoint?
A: Do not hold the request open. Validate, store the job, put it on a durable queue, and return 202 with a status URL. A worker processes it in small, repeatable steps and records progress. The client polls or listens through SSE. Make steps idempotent, since queues can deliver twice.
X: After a crash at page 300, the worker continues from the last saved page.
F: Why not `Channel<T>` with a background service? (Fine for small work, but lost on restart.)
E: Durability, idempotency, progress and cancellation.
## mcq
Q: What happens to the thread at an await on unfinished network I/O?
* It returns to the pool and can serve other work
- It sleeps until the operating system wakes it
- It is moved to a special pool for network calls
- It is destroyed, and a new one is created later
= No thread is needed while a socket waits. That is where async I/O gets its scalability.
Q: Low CPU, rising latency and a growing thread pool queue suggest which problem?
* Thread pool starvation from blocking calls
- Too many garbage collections in generation 0
- A missing index in the database schema
- A cancellation token that was never created
= Threads are occupied but idle, usually inside `.Result` or `.Wait()`.
Q: In AsyncFanOut.cs, why is WaitAsync placed before the try block?
* A cancelled wait must not release a slot it never took
- The compiler forbids await inside any try block
- It makes the semaphore fair to all waiting tasks
- The finally block would otherwise run two times
= If `WaitAsync` threw inside the `try`, `finally` would release a slot that was never acquired.
Q: 20 calls of 1 second each run with a limit of 5. About how long does it take?
* 4 seconds
- 1 second
- 5 seconds
- 20 seconds
= Four rounds of five.
Q: Why avoid async void in services?
* The caller cannot await it or catch its exceptions
- It always runs on the user interface thread
- It is slower than a synchronous void method
- The compiler will not let it call async methods
= An unhandled exception in `async void` can bring down the process.
Q: Where does ASP.NET Core get the token for an endpoint's CancellationToken parameter?
* HttpContext.RequestAborted
- IHostApplicationLifetime.ApplicationStopping
- A new source with a 30-second timeout
- The HttpClient used inside the endpoint
= It fires when the client disconnects.
Q: Which code is not allowed in C#?
* yield return inside a try block that has a catch
- await inside a catch block
- yield return inside a try that has only finally
- await foreach inside an async iterator
= That is why stream error handling wraps `MoveNextAsync` and yields outside.
Q: You enumerate the same IAsyncEnumerable from a model call twice. What is the likely effect?
* The model is called twice and you pay twice
- The second loop returns cached tokens for free
- The second loop throws ObjectDisposedException
- The second loop starts where the first one ended
= An async iterator runs again for each enumeration, unless the source buffers it.
Q: An embedding API accepts arrays. What should you do first to speed up 1,000 chunks?
* Send chunks in batches, then add limited parallelism
- Start 1,000 parallel calls with Task.WhenAll
- Wrap each of the calls in its own Task.Run
- Create a dedicated Thread for every chunk
= Batching cuts the number of requests, which usually helps more than parallelism and is kinder to rate limits.
Q: The stream fails after 50 tokens were shown. What can the server still do?
* Send an error event in the stream and then close it
- Change the response status code to 500
- Silently restart the answer from the beginning
- Replace the headers with a Retry-After value
= Status and headers were sent with the first byte.
## assignment
Change `AsyncFanOut.cs` so that one chunk fails on purpose and the other eleven still succeed, returning a result with either a vector or an error. Then set the time limit to 300 ms and observe what happens. **Done when** you can predict the output before running it.
## revision
- `await` frees the thread; `.Result` holds it.
- Starvation: low CPU, high latency.
- Batch, then bound the parallelism.
- Pass the token all the way down, because tokens cost money.
- Mid-stream failure: send an error event; retry only before the first token.
- Long jobs: 202, durable queue, idempotent worker.
## sources
- [Asynchronous programming in C#](https://learn.microsoft.com/dotnet/csharp/asynchronous-programming/)
- [ASP.NET Core best practices](https://learn.microsoft.com/aspnet/core/fundamentals/best-practices)
- [OpenAI: streaming responses](https://developers.openai.com/api/docs/guides/streaming-responses)
