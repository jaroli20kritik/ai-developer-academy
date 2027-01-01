#:sdk Microsoft.NET.Sdk.Web
#:property PublishAot=false
// Pretends to be POST /v1/responses so the chatbot can be tested with no key and no cost.
using System.Text.Json;
var app = WebApplication.CreateBuilder(args).Build();
var busyOnce = true;
app.MapPost("/v1/responses", async (HttpContext ctx) =>
{
    using var body = await JsonDocument.ParseAsync(ctx.Request.Body);
    var input = body.RootElement.GetProperty("input");
    var last = input[input.GetArrayLength() - 1].GetProperty("content").GetString()!;
    if (last == "busy" && busyOnce)
    {
        busyOnce = false;
        ctx.Response.StatusCode = 429; ctx.Response.Headers.RetryAfter = "1";
        await ctx.Response.WriteAsJsonAsync(new { error = new { code = "rate_limit_exceeded" } }); return;
    }
    if (last == "quota")
    {
        ctx.Response.StatusCode = 429;
        await ctx.Response.WriteAsJsonAsync(new { error = new { code = "insufficient_quota" } }); return;
    }
    ctx.Response.ContentType = "text/event-stream";
    async Task Send(object o) { await ctx.Response.WriteAsync($"data: {JsonSerializer.Serialize(o)}\n\n"); await ctx.Response.Body.FlushAsync(); }
    await Send(new { type = "response.created" });
    await Send(new { type = "response.output_text.delta", delta = $"messages={input.GetArrayLength()} " });
    if (last == "break") return;                 // connection drops mid-answer
    await Send(new { type = "response.output_text.delta", delta = $"you said {last}" });
    await Send(new { type = "response.completed", response = new { usage = new { input_tokens = 9, output_tokens = 5 } } });
});
app.Run("http://127.0.0.1:5099");
