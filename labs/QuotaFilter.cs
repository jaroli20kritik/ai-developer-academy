#:sdk Microsoft.NET.Sdk.Web
#:property PublishAot=false
// Self-testing: dotnet run QuotaFilter.cs
using System.Collections.Concurrent;
var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Services.AddSingleton(new TokenQuota(limit: 100));
var app = builder.Build();
app.MapPost("/ask", (Ask ask) => Results.Ok(new { answer = $"ok: {ask.Text}" })).AddEndpointFilter<QuotaFilter>();
await app.StartAsync();
using var http = new HttpClient(new HttpClientHandler { UseProxy = false }) { BaseAddress = new Uri(app.Urls.First()) };
async Task<int> Send(string tenant, int chars)
{
    using var req = new HttpRequestMessage(HttpMethod.Post, "/ask") { Content = JsonContent.Create(new Ask(new string('a', chars))) };
    req.Headers.Add("X-Tenant", tenant);
    return (int)(await http.SendAsync(req)).StatusCode;
}
Console.WriteLine($"acme 240 chars: {await Send("acme", 240)}");
Console.WriteLine($"acme 240 chars: {await Send("acme", 240)}");
Console.WriteLine($"globex 240 chars: {await Send("globex", 240)}");
await app.StopAsync();

// <quota>
sealed class TokenQuota(int limit)
{
    private readonly ConcurrentDictionary<string, int> _used = new();
    public bool TryReserve(string tenant, int tokens)
    {
        while (true)
        {
            var used = _used.GetOrAdd(tenant, 0);
            if (used + tokens > limit) return false;
            if (_used.TryUpdate(tenant, used + tokens, used)) return true;  // retry if another request won
        }
    }
}

sealed class QuotaFilter(TokenQuota quota) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
    {
        // Lab only: in production take the tenant from the validated token, never from a header.
        var tenant = ctx.HttpContext.Request.Headers["X-Tenant"].ToString();
        if (tenant.Length == 0) return Results.Problem("Tenant is required.", statusCode: 400);

        var ask = ctx.GetArgument<Ask>(0);
        var estimate = (int)Math.Ceiling(ask.Text.Length / 4.0);
        return quota.TryReserve(tenant, estimate)
            ? await next(ctx)
            : Results.Problem("Token quota exceeded.", statusCode: 429);
    }
}
// </quota>
record Ask(string Text);
