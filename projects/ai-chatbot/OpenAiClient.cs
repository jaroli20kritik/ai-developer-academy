using System.Net;
using System.Net.ServerSentEvents;
using System.Runtime.CompilerServices;
using System.Text.Json;
using Microsoft.Extensions.Options;

public sealed record ModelEvent(string? Text = null, int InputTokens = 0, int OutputTokens = 0, bool Done = false);

public sealed class AiProviderException(string message, bool isTransient) : Exception(message)
{
    public bool IsTransient { get; } = isTransient;
}

/// <summary>Calls POST /v1/responses with stream=true and yields text as it arrives.</summary>
public sealed class OpenAiClient(HttpClient http, IOptions<OpenAiOptions> options, ILogger<OpenAiClient> log)
{
    private const int MaxAttempts = 3;
    private readonly OpenAiOptions _options = options.Value;

    public async IAsyncEnumerable<ModelEvent> StreamAsync(
        IReadOnlyList<ChatMessage> messages, [EnumeratorCancellation] CancellationToken ct)
    {
        using var response = await SendWithRetryAsync(messages, ct);
        await using var body = await response.Content.ReadAsStreamAsync(ct);

        await foreach (var sse in SseParser.Create(body).EnumerateAsync(ct))
        {
            if (sse.Data == "[DONE]") break;
            using var json = JsonDocument.Parse(sse.Data);
            var root = json.RootElement;
            switch (root.GetProperty("type").GetString())
            {
                case "response.output_text.delta":
                    yield return new ModelEvent(Text: root.GetProperty("delta").GetString());
                    break;
                case "response.completed":
                case "response.incomplete":      // stopped early, for example at the token limit
                    var usage = root.GetProperty("response").GetProperty("usage");
                    yield return new ModelEvent(
                        InputTokens: usage.GetProperty("input_tokens").GetInt32(),
                        OutputTokens: usage.GetProperty("output_tokens").GetInt32(),
                        Done: true);
                    yield break;
                case "response.failed":
                case "error":
                    throw new AiProviderException("The model failed while answering.", isTransient: true);
            }
        }
        throw new AiProviderException("The answer stream ended early.", isTransient: true);
    }

    private async Task<HttpResponseMessage> SendWithRetryAsync(IReadOnlyList<ChatMessage> messages, CancellationToken ct)
    {
        for (var attempt = 1; ; attempt++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, "responses")
            {
                Content = JsonContent.Create(new
                {
                    model = _options.Model,
                    instructions = _options.Instructions,
                    input = messages.Select(m => new { role = m.Role, content = m.Content }),
                    max_output_tokens = _options.MaxOutputTokens,
                    stream = true,
                    store = false                // we keep the history ourselves
                })
            };

            HttpResponseMessage response;
            try
            {
                response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            }
            catch (HttpRequestException ex)
            {
                if (attempt == MaxAttempts) throw new AiProviderException("Cannot reach the AI provider.", true);
                log.LogWarning(ex, "Network error, attempt {Attempt}", attempt);
                await Task.Delay(Backoff(attempt, null), ct);
                continue;
            }

            if (response.IsSuccessStatusCode) return response;

            var status = response.StatusCode;
            var code = await ReadErrorCodeAsync(response, ct);
            var retryAfter = response.Headers.RetryAfter?.Delta;
            response.Dispose();

            // 429 has two meanings: slow down (retry) or no credit left (do not retry).
            var transient = code != "insufficient_quota"
                && (status == HttpStatusCode.TooManyRequests || (int)status >= 500);
            log.LogWarning("Provider returned {Status} {Code}, attempt {Attempt}", (int)status, code, attempt);

            if (!transient || attempt == MaxAttempts)
                throw new AiProviderException($"AI provider error {(int)status}.", transient);
            await Task.Delay(Backoff(attempt, retryAfter), ct);
        }
    }

    private static TimeSpan Backoff(int attempt, TimeSpan? retryAfter)
    {
        if (retryAfter is { } wait) return wait < TimeSpan.FromSeconds(20) ? wait : TimeSpan.FromSeconds(20);
        return TimeSpan.FromMilliseconds(Random.Shared.Next(200, 500) * Math.Pow(2, attempt - 1));
    }

    private static async Task<string?> ReadErrorCodeAsync(HttpResponseMessage response, CancellationToken ct)
    {
        try
        {
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync(ct));
            return json.RootElement.GetProperty("error").GetProperty("code").GetString();
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException)
        {
            return null;
        }
    }
}
