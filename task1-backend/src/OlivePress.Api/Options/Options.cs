namespace OlivePress.Api.Options;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";
    public string Issuer { get; set; } = "";
    public string Audience { get; set; } = "";
    public string Key { get; set; } = "";
    public int ExpiresMinutes { get; set; } = 120;
}

public sealed class EmailClientOptions
{
    public const string SectionName = "EmailService";
    public string BaseUrl { get; set; } = "http://localhost:5002";
    public string ApiKey { get; set; } = "";
}

public sealed class ExchangeRateOptions
{
    public const string SectionName = "ExchangeRates";
    public string Url { get; set; } = "https://open.er-api.com/v6/latest/USD";
    public int CacheMinutes { get; set; } = 360;
}
