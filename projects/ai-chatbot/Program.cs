using System.Net.Http.Headers;
using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddOptions<OpenAiOptions>()
    .BindConfiguration("OpenAI")
    .ValidateDataAnnotations()
    .ValidateOnStart();                          // a missing key fails at startup, not on the first chat

builder.Services.AddHttpClient<OpenAiClient>((sp, http) =>
{
    var o = sp.GetRequiredService<IOptions<OpenAiOptions>>().Value;
    http.BaseAddress = new Uri(o.BaseUrl);
    http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", o.ApiKey);
    http.Timeout = TimeSpan.FromMinutes(2);
});
builder.Services.AddSingleton<ConversationStore>();
builder.Services.AddProblemDetails();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("chat", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.UseExceptionHandler();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRateLimiter();

app.MapGet("/health", () => Results.Ok(new { status = "ok" }));

app.MapPost("/api/conversations", (ConversationStore store) =>
    Results.Ok(new { id = store.Create() })).RequireRateLimiting("chat");

app.MapPost("/api/conversations/{id:guid}/messages", (
    Guid id, SendMessage body, ConversationStore store, OpenAiClient ai,
    IOptions<OpenAiOptions> options, ILoggerFactory logs, CancellationToken ct) =>
{
    var text = body.Text?.Trim() ?? "";
    if (text.Length is 0 or > 4000)
        return Results.Problem("Message must be 1 to 4000 characters.", statusCode: 400);
    if (store.Find(id) is not { } conversation)
        return Results.Problem("Conversation not found. Start a new one.", statusCode: 404);

    return TypedResults.ServerSentEvents(
        ReplyAsync(conversation, text, ai, options.Value, logs.CreateLogger("Chat"), ct));
}).RequireRateLimiting("chat");

app.Run();

static async IAsyncEnumerable<SseItem<ChatChunk>> ReplyAsync(
    Conversation chat, string text, OpenAiClient ai, OpenAiOptions options, ILogger log,
    [EnumeratorCancellation] CancellationToken ct)
{
    await chat.Gate.WaitAsync(ct);               // one answer at a time per conversation
    try
    {
        chat.LastUsed = DateTimeOffset.UtcNow;
        var question = new ChatMessage("user", text);
        var prompt = ConversationStore.Fit([.. chat.Messages, question], options.HistoryTokenBudget);
        var answer = new StringBuilder();
        string? failure = null;

        await using var events = ai.StreamAsync(prompt, ct).GetAsyncEnumerator(ct);
        while (true)
        {
            ModelEvent current;
            try                                  // C# forbids yield inside try/catch, so only MoveNext is guarded
            {
                if (!await events.MoveNextAsync()) break;
                current = events.Current;
            }
            catch (AiProviderException ex)
            {
                log.LogError("Chat failed: {Message}", ex.Message);
                failure = ex.IsTransient
                    ? "The AI service is busy. Please try again."
                    : "The AI service rejected the request. Check the server logs.";
                break;
            }

            if (current.Text is { } piece)
            {
                answer.Append(piece);
                yield return new SseItem<ChatChunk>(new(piece), "delta");
            }
            if (current.Done)
            {
                log.LogInformation("Tokens in={In} out={Out}", current.InputTokens, current.OutputTokens);
                yield return new SseItem<ChatChunk>(new("", current.InputTokens, current.OutputTokens), "done");
            }
        }

        if (failure is not null)
        {
            yield return new SseItem<ChatChunk>(new(failure), "error");
            yield break;                         // failed turns are not saved
        }
        chat.Messages.Add(question);
        chat.Messages.Add(new ChatMessage("assistant", answer.ToString()));
    }
    finally { chat.Gate.Release(); }
}

public sealed record SendMessage(string? Text);
public sealed record ChatChunk(string Text, int InputTokens = 0, int OutputTokens = 0);
