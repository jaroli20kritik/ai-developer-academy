using System.ComponentModel.DataAnnotations;

public sealed class OpenAiOptions
{
    [Required] public string ApiKey { get; set; } = "";
    [Required] public string Model { get; set; } = "";
    [Required] public string BaseUrl { get; set; } = "https://api.openai.com/v1/";
    [Range(16, 32000)] public int MaxOutputTokens { get; set; } = 800;
    [Range(200, 500000)] public int HistoryTokenBudget { get; set; } = 6000;
    public string Instructions { get; set; } = "";
}
