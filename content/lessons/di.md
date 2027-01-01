id: di
title: Dependency injection and service lifetimes
module: 1
mins: 70
code: Lifetimes.cs
## intro
Dependency injection (DI) means a class receives the objects it needs instead of creating them. You already use it in ASP.NET Core. This lesson goes further into what interviews probe at your level: lifetimes, captive dependencies, scopes outside a request, keyed services and container validation.

AI applications lean on this heavily. A chat client is a shared, thread-safe singleton, the current tenant is scoped, and you often register two models behind one interface.
## why
- Every AI service you write (chat client, embedding generator, vector store, prompt catalogue) is registered here. A wrong lifetime can leak one customer's data into another customer's prompt.
- Swapping OpenAI for Azure OpenAI, or a real model for a fake one in tests, should be a registration change and nothing else.
- Interviewers use lifetimes to separate people who have used DI from people who have debugged it.
## hinglish
Socho aapki class ko database chahiye. Agar class khud `new SqlConnection()` karti hai, to woh us database se chipak gayi: test mein badal nahi sakte. DI mein class bolti hai "mujhe ek repository do", aur container bahar se deta hai.

**Lifetime** ka matlab hai: object kitni der zinda rahega.

- **Singleton**: poori app mein ek hi object. Sab requests wahi share karti hain, isliye thread-safe hona zaroori hai.
- **Scoped**: ek HTTP request mein ek object. Agli request ko naya milega.
- **Transient**: jitni baar maango, utni baar naya.

Sabse khatarnak galti: singleton ke andar scoped object rakh lena. Singleton kabhi marta nahi, to scoped object bhi andar qaid ho jaata hai. Pehle user ka TenantId sabko dikhne lagta hai. Isko **captive dependency** kehte hain.
## technical
`IServiceCollection` holds descriptors: service type, implementation and lifetime. `Build()` turns them into a root `IServiceProvider`. ASP.NET Core creates a child scope for each request and disposes it at the end, which disposes every scoped and transient `IDisposable` that scope created, in reverse order of creation.

**Captive dependency.** A service must not depend on one with a shorter lifetime. With `ValidateScopes` on, resolving a scoped service from the root provider, or injecting one into a singleton, throws. The default host turns this on only in the Development environment, so a bug can pass unnoticed in an environment with another name. Turning it on everywhere costs little.

**Scopes outside requests.** A `BackgroundService` is a singleton. To use a `DbContext` inside it, inject `IServiceScopeFactory` and create a scope for each unit of work.

**Keyed services** (.NET 8 and later) register several implementations of one interface under keys, chosen with `[FromKeyedServices("key")]`. Before that, teams injected `IEnumerable<T>` or wrote a factory. Both still work and you will see them in older code.

**HttpClient.** Do not create one per call (sockets run out) or hold one forever without limits (DNS changes are missed). `AddHttpClient<T>()` gives a typed client with pooled handlers. Typed clients are transient, so do not capture one in a singleton; use `IHttpClientFactory` there, or a static client with `PooledConnectionLifetime` set.
## analogy
An office canteen. The coffee machine is a singleton: one for everybody, so it must cope with a queue. Your meal tray is scoped: yours for this visit, then returned and cleaned. A paper napkin is transient. A captive dependency is the coffee machine holding on to the first visitor's tray and serving everyone from it.
## diagram
flowchart TD
  R[Root provider] --> S1[Singleton: PromptCatalog]
  R --> A[Scope: request A]
  R --> B[Scope: request B]
  A --> TA[TenantContext = acme]
  B --> TB[TenantContext = globex]
  A --> SA[AnswerService A]
  B --> SB[AnswerService B]
  SA --> TA
  SB --> TB
  SA --> S1
  SB --> S1
## steps
1. At startup, `Program.cs` adds descriptors to the service collection.
2. `Build()` creates the root provider. With `ValidateOnBuild`, it checks that every constructor can be satisfied.
3. A request arrives and the framework creates a scope.
4. The endpoint asks for `AnswerService`. The container reads its constructor and resolves each parameter.
5. Singletons come from the root, scoped objects from this request's scope.
6. The request ends. The scope is disposed, along with the disposables it created.
## lines
- `ValidateScopes = true` makes the container throw when a scoped service is resolved from the root or captured by a singleton.
- `ValidateOnBuild = true` finds missing registrations at startup instead of on the first request.
- `AddKeyedSingleton<IChatModel, CheapModel>("cheap")` puts two implementations behind one interface.
- `CreateAsyncScope()` with `await using` does by hand what ASP.NET Core does per request, including async disposal.
- `TenantContext` is scoped, so setting `acme` in one scope cannot affect `globex` in the other.
- `AnswerService(...)` uses a primary constructor. Its dependencies are visible in one place.
## usecase
An HR assistant serves several companies. Middleware reads the tenant from the token into a scoped `TenantContext`. The retrieval service uses it to filter documents, and the model client is a singleton shared by all. Simple questions go to the `cheap` model and long policy comparisons to the `strong` one. In tests, both are replaced by a fake that returns fixed text.
## mistakes
- Injecting `DbContext` into a singleton or a `BackgroundService` constructor.
- Registering a class that stores per-user state as a singleton "for performance".
- Calling `GetRequiredService` inside business classes (service locator). Dependencies become invisible and tests get harder.
- Resolving disposable transients from the root provider. They stay in memory until the app stops.
- Blocking on async work inside a DI factory with `.Result`.
## practices
- Start with scoped for services that touch a request or a database; choose singleton only for stateless, thread-safe types.
- Turn on both validation flags in every environment.
- If a constructor has more than five or six parameters, split the class; DI is showing you a design problem.
- Validate options at startup with `ValidateOnStart()`.
- Depend on interfaces at boundaries (model, database, clock), not for every class.
## iq
Q[B]: What problem does dependency injection solve?
A: It separates using a dependency from creating it. The class states what it needs in its constructor and the container supplies it. That gives you replaceable implementations, testable classes and one place that controls object lifetime.
X: A chatbot uses `IChatModel`. Production registers the OpenAI version; tests register a fake that returns fixed text, so tests are free and repeatable.
F: How is DI different from the dependency inversion principle? (The principle says depend on abstractions; DI is one technique for supplying them.)
E: The benefit in terms of testing and change, not just "loose coupling".
Q[B]: Explain singleton, scoped and transient.
A: Singleton: one instance for the app. Scoped: one per scope, which in ASP.NET Core means one per request. Transient: a new one at each resolution. Singletons must be thread-safe because requests share them.
X: Prompt templates are singleton, `DbContext` is scoped, a small stateless formatter can be transient.
F: Two classes in one request both inject a transient service. How many instances? (Two.)
E: Precise wording: scoped is per scope, and a request is only the usual scope.
Q[I]: What is a captive dependency and how do you detect it?
A: A longer-lived service holds a shorter-lived one, so the short-lived one lives too long. A singleton holding a scoped `TenantContext` keeps the first tenant forever. `ValidateScopes` detects it by throwing when it resolves. By default it is on only in Development.
X: Customer B sees answers built from customer A's documents, but only after A made the first request following a restart.
F: How do you fix it? (Make the outer service scoped, pass the value as a method argument, or create a scope through `IServiceScopeFactory`.)
E: You connect it to a real symptom, such as data leakage or `DbContext` concurrency errors.
Q[I]: How do you use a DbContext inside a BackgroundService?
A: The hosted service is a singleton, so inject `IServiceScopeFactory`, create an async scope for each job, resolve the context from that scope, and dispose the scope when the job ends.
X: A worker that embeds uploaded documents creates one scope per document, so change tracking never grows without limit.
C: await using var scope = scopeFactory.CreateAsyncScope();
C: var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
F: What about `IDbContextFactory`? (A good alternative when you need only the context.)
E: One scope per unit of work, not one for the life of the service.
Q[I]: How would you register two AI models behind one interface?
A: Use keyed services: register each with a key and inject with `[FromKeyedServices]`. If the choice depends on runtime data, inject both into a small router class that decides, so callers never see the keys.
X: A router sends classification to a cheap model and contract analysis to a strong one.
F: What did people do before .NET 8? (A factory delegate, or `IEnumerable<T>` with a name property.)
E: You know the modern feature and the older approach.
Q[A]: Why should you not create HttpClient per request, and what does IHttpClientFactory change?
A: Each new client has its own connection pool. Disposed connections wait in TIME_WAIT, so under load you exhaust sockets. One permanent client avoids that but may keep using old DNS results. The factory pools handlers and recycles them (every two minutes by default), which handles both.
X: A chatbot works in testing and fails at 200 users with socket exceptions, because each message created a client.
F: Can you inject a typed client into a singleton? (Avoid it; the handler would never be recycled.)
E: Both failure modes: socket exhaustion and stale DNS.
Q[A]: A service is registered as scoped. Is it thread-safe within a request?
A: Nothing makes it so. One request can run parallel tasks, and both would use the same scoped instance. `DbContext` is the usual victim: two queries at once throw an exception. Await them one after another, or give each task its own scope or context.
X: A RAG endpoint runs keyword and vector search with `Task.WhenAll` on one context and fails with "a second operation was started on this context".
F: How would you still run them in parallel? (Use `IDbContextFactory` to create one context per task.)
E: You separate isolation between requests from safety inside one.
Q[E]: How do you unit test a class that uses DI?
A: Usually without a container. Construct the class and pass fakes. Use the container in integration tests, where `WebApplicationFactory` lets you replace registrations such as the model client, and a test that builds the provider with `ValidateOnBuild` catches missing registrations.
X: The pipeline runs all endpoint tests with a fake model, so they need no key and give the same result each time.
F: When is a mock worse than a fake? (When the test ends up checking calls instead of behaviour.)
E: You do not reach for a container or mocking library by habit.
Q[E]: When does the container dispose objects, and when does it not?
A: It disposes `IDisposable` objects it created, when their scope ends; singletons when the app stops. It does not dispose an instance you created and passed in, such as `AddSingleton(new Foo())`. That remains yours.
X: Memory grows steadily because a job resolves a disposable transient from the root provider, which tracks it until shutdown.
F: In what order are they disposed? (Reverse order of creation.)
E: The root provider leak is the detail that shows real experience.
Q[S]: How would you design DI for a multi-tenant AI application?
A: Keep tenant identity in a scoped context filled by middleware from a validated token. Keep model clients shared unless tenants bring their own keys; then use a singleton client cache keyed by tenant. Pass the tenant explicitly into background jobs, since no request scope exists there. Enforce the filter in the data layer as well, so one forgotten check does not expose data.
X: An upload puts `{tenantId, documentId}` on a queue; the worker creates a scope and sets the tenant before it touches storage.
F: How do you prove isolation works? (Automated tests that query as tenant A for a phrase only tenant B has.)
E: Background work, caching keys and defence in depth, without being prompted.
## mcq
Q: A singleton service takes a scoped service in its constructor, with scope validation off. What happens?
* The scoped instance lives as long as the singleton
- A fresh scoped instance is injected on every request
- The singleton is silently turned into a scoped service
- The app refuses to start with a compile-time error
= The singleton is built once, so it keeps that one instance. This is the captive dependency problem.
Q: In which environment does the default host enable scope validation?
* Development only
- Production only
- Every environment
- None, until configured
= The default builder sets it when the environment is Development. Set it yourself for the others.
Q: Which service is the safest candidate for a singleton?
* A stateless, thread-safe prompt catalogue
- An Entity Framework Core DbContext
- A class that stores the current user's id
- A unit of work that tracks pending changes
= Singletons are shared by all requests at once, so they need to be thread-safe and hold no per-request state.
Q: How should a BackgroundService obtain a scoped repository?
* Create a scope with IServiceScopeFactory for each job
- Inject the repository into its constructor directly
- Resolve the repository once from the root provider
- Change the repository registration to singleton
= A hosted service is a singleton. A scope per job gives correct lifetime and disposal.
Q: What does ValidateOnBuild add?
* It checks at startup that registered services can be constructed
- It runs all data annotation rules on your options classes
- It compiles the project again before the host starts
- It creates every singleton in advance to warm the cache
= It walks the constructors of registered services and fails early when something is missing. Open generics are not checked.
Q: Three classes in one request inject the same transient service. How many instances are created?
* Three
- One
- One per thread
- None until a method is called
= Transient means a new instance at each resolution, even inside one scope.
Q: Which attribute injects a keyed service into a constructor?
* [FromKeyedServices("cheap")]
- [FromServices("cheap")]
- [KeyedService("cheap")]
- [Inject("cheap")]
= `FromServices` exists but takes no key. The other two are not built-in attributes.
Q: You register AddSingleton(new ReportCache()). Who disposes the instance?
* You do, because the container did not create it
- The container, when the first request has ended
- The container, when the app is shutting down
- The garbage collector calls Dispose on it later
= The container disposes only what it creates. The garbage collector runs finalizers, not `Dispose`.
Q: Two parallel queries on one injected DbContext throw. What is the best fix if they must stay parallel?
* Give each task its own context from IDbContextFactory
- Register the DbContext as a singleton service instead
- Wrap both of the queries inside one transaction
- Increase the connection pool size for the database
= A context supports one operation at a time. Separate contexts allow real parallelism.
Q: Why is calling IServiceProvider inside business classes discouraged?
* It hides dependencies and makes tests harder to write
- It is removed from .NET 10 and will not compile
- It always creates a memory leak in the root scope
- It makes each resolved service a singleton instance
= This is the service locator pattern. It works, but the constructor no longer tells you what the class needs.
## assignment
Take one real service from your current job. List its dependencies and the lifetime each should have, with a reason. Then change `Lifetimes.cs`: make `PromptCatalog` depend on `TenantContext`, run it, and read the exception. Fix it in two different ways. **Done when** you can explain aloud why each fix works.
## revision
- Lifetimes: app, scope, each resolution.
- Never let a longer life hold a shorter one.
- Background work: `IServiceScopeFactory`, one scope per job.
- Scoped does not mean thread-safe. One `DbContext`, one operation at a time.
- Keyed services choose between models. `ValidateScopes` and `ValidateOnBuild` everywhere.
- `AddHttpClient` solves socket exhaustion and stale DNS.
## sources
- [Dependency injection in .NET](https://learn.microsoft.com/dotnet/core/extensions/dependency-injection)
- [Dependency injection in ASP.NET Core](https://learn.microsoft.com/aspnet/core/fundamentals/dependency-injection)
- [HttpClient guidelines](https://learn.microsoft.com/dotnet/fundamentals/networking/http/httpclient-guidelines)
