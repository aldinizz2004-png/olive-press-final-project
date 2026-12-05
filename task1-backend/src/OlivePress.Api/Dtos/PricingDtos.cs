using System.ComponentModel.DataAnnotations;
using OlivePress.Api.Domain;

namespace OlivePress.Api.Dtos;

public class SetPriceRequest
{
    [Range(typeof(decimal), "0.01", "100000")]
    public decimal PricePerKg { get; set; }
}

public record PriceDto(Currency Currency, decimal PricePerKg, DateTime UpdatedAtUtc, IReadOnlyDictionary<Currency, decimal>? Equivalents);

public record ExchangeRatesDto(
    string BaseCurrency,
    IReadOnlyDictionary<Currency, decimal> Rates,
    DateTime LastUpdatedUtc,
    DateTime? NextUpdateUtc,
    bool IsStale,
    string Attribution,
    string AttributionUrl);
