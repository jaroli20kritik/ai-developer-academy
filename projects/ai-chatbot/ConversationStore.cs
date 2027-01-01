using System.Collections.Concurrent;

public sealed record ChatMessage(string Role, string Content);

public sealed class Conversation
{
    public List<ChatMessage> Messages { get; } = [];
    public SemaphoreSlim Gate { get; } = new(1, 1);
    public DateTimeOffset LastUsed { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>In-memory store. Restarting the app clears it; replace with a database for real use.</summary>
public sealed class ConversationStore
{
    private const int MaxConversations = 1000;
    private readonly ConcurrentDictionary<Guid, Conversation> _items = new();

    public Guid Create()
    {
        if (_items.Count >= MaxConversations)
            foreach (var old in _items.OrderBy(x => x.Value.LastUsed).Take(MaxConversations / 10))
                _items.TryRemove(old.Key, out _);

        var id = Guid.NewGuid();
        _items[id] = new Conversation();
        return id;
    }

    public Conversation? Find(Guid id) => _items.GetValueOrDefault(id);

    /// <summary>Newest messages that fit the budget, always starting with a user turn.</summary>
    public static List<ChatMessage> Fit(IReadOnlyList<ChatMessage> all, int tokenBudget)
    {
        var start = all.Count;
        while (start > 0)
        {
            var cost = all[start - 1].Content.Length / 4 + 4;   // estimate, English text
            if (cost > tokenBudget && start < all.Count) break; // always keep the newest
            tokenBudget -= cost;
            start--;
        }
        while (start < all.Count - 1 && all[start].Role != "user") start++;
        return all.Skip(start).ToList();
    }
}
