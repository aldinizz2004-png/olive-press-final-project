using System.Text.Json;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Exceptions;
using OlivePress.Api.Options;

namespace OlivePress.Api.Services;

public record ExchangeRateSnapshot(
    IReadOnlyDictionary<Currency, decimal> Rates,
    DateTime LastUpdatedUtc,
    DateTime? NextUpdateUtc,
    bool IsStale)
{
    public ExchangeRatesDto ToDto() => new(
        "USD", Rates, LastUpdatedUtc, NextUpdateUtc, IsStale,
        "Rates By Exchange Rate API", "https://www.exchangerate-api.com");
}

public interface IExchangeRateService
{
    Task<ExchangeRateSnapshot> GetAsync(CancellationToken ct);
}

public sealed class ExchangeRateService(
    IHttpClientFactory httpClientFactory,
    IMemoryCache cache,
    IOptions<ExchangeRateOptions> options,
    ILogger<ExchangeRateService> logger) : IExchangeRateService
{
    private const string CacheKey = "exchange-rates";
    private static readonly Dictionary<Currency, string> ProviderCodes = new()
    {
        [Currency.NIS] = "ILS",
        [Currency.JOD] = "JOD",
        [Currency.USD] = "USD"
    };

    private readonly SemaphoreSlim gate = new(1, 1);
    private ExchangeRateSnapshot? lastGood;

    public async Task<ExchangeRateSnapshot> GetAsync(CancellationToken ct)
    {
        if (cache.TryGetValue(CacheKey, out ExchangeRateSnapshot? cached) && cached is not null) return cached;

        await gate.WaitAsync(ct);
        try
        {
            if (cache.TryGetValue(CacheKey, out cached) && cached is not null) return cached;

            try
            {
                var fresh = await FetchAsync(ct);
                lastGood = fresh;
                cache.Set(CacheKey, fresh, TimeSpan.FromMinutes(options.Value.CacheMinutes));
                logger.LogInformation("Exchange rates refreshed, provider time {LastUpdatedUtc}", fresh.LastUpdatedUtc);
                return fresh;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogError(ex, "Exchange rate refresh failed");
                if (lastGood is null)
                {
                    throw new ExternalServiceException("Live exchange rates are currently unavailable.");
                }

                var stale = lastGood with { IsStale = true };
                cache.Set(CacheKey, stale, TimeSpan.FromMinutes(5));
                return stale;
            }
        }
        finally
        {
            gate.Release();
        }
    }

    private async Task<ExchangeRateSnapshot> FetchAsync(CancellationToken ct)
    {
        var client = httpClientFactory.CreateClient("exchange");
        using var response = await client.GetAsync(options.Value.Url, ct);
        response.EnsureSuccessStatusCode();

        await using var stream = await response.Content.ReadAsStreamAsync(ct);
        using var document = await JsonDocument.ParseAsync(stream, cancellationToken: ct);
        var root = document.RootElement;

        if (!root.TryGetProperty("result", out var result) || result.GetString() != "success")
        {
            throw new InvalidOperationException("The exchange rate provider did not return a successful result.");
        }

        var providerRates = root.GetProperty("rates");
        var rates = new Dictionary<Currency, decimal>();
        foreach (var (currency, code) in ProviderCodes)
        {
            if (!providerRates.TryGetProperty(code, out var value) || !value.TryGetDecimal(out var rate) || rate <= 0)
            {
                throw new InvalidOperationException($"{code} is not supported by the exchange rate provider.");
            }

            rates[currency] = rate;
        }

        return new ExchangeRateSnapshot(rates, ReadUnix(root, "time_last_update_unix") ?? DateTime.UtcNow, ReadUnix(root, "time_next_update_unix"), false);
    }

    private static DateTime? ReadUnix(JsonElement root, string name) =>
        root.TryGetProperty(name, out var element) && element.TryGetInt64(out var seconds)
            ? DateTimeOffset.FromUnixTimeSeconds(seconds).UtcDateTime
            : null;
}
