#:sdk Microsoft.NET.Sdk.Web
#:property PublishAot=false
var builder = WebApplication.CreateBuilder(args);
builder.Logging.ClearProviders();
builder.Services.AddSingleton<PromptCatalog>();
builder.Services.AddScoped<TenantContext>();
builder.Services.AddKeyedSingleton<IChatModel, CheapModel>("cheap");
builder.Services.AddKeyedSingleton<IChatModel, StrongModel>("strong");
builder.Services.AddScoped<AnswerService>();
builder.Host.UseDefaultServiceProvider(o =>
{
    o.ValidateScopes = true;   // catches scoped-in-singleton at resolve time
    o.ValidateOnBuild = true;  // catches missing registrations at startup
});
var app = builder.Build();

foreach (var tenant in new[] { "acme", "globex" })
{
    await using var scope = app.Services.CreateAsyncScope();
    scope.ServiceProvider.GetRequiredService<TenantContext>().TenantId = tenant;
    var service = scope.ServiceProvider.GetRequiredService<AnswerService>();
    Console.WriteLine(await service.AnswerAsync("Summarise my leave policy", hard: tenant == "globex"));
}

interface IChatModel { Task<string> AskAsync(string prompt); }
class CheapModel : IChatModel { public Task<string> AskAsync(string p) => Task.FromResult($"[cheap] {p}"); }
class StrongModel : IChatModel { public Task<string> AskAsync(string p) => Task.FromResult($"[strong] {p}"); }
class PromptCatalog { public string For(string tenant) => $"You assist {tenant} employees."; }
class TenantContext { public string TenantId { get; set; } = "unknown"; }

class AnswerService(
    TenantContext tenant,
    PromptCatalog prompts,
    [FromKeyedServices("cheap")] IChatModel cheap,
    [FromKeyedServices("strong")] IChatModel strong)
{
    public Task<string> AnswerAsync(string question, bool hard)
    {
        var model = hard ? strong : cheap;
        return model.AskAsync($"{prompts.For(tenant.TenantId)} {question}");
    }
}
