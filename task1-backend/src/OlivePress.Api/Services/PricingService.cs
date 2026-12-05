using Microsoft.EntityFrameworkCore;
using OlivePress.Api.Data;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Exceptions;

namespace OlivePress.Api.Services;

public interface IPricingService
{
    Task<IReadOnlyList<PriceDto>> GetPricesAsync(CancellationToken ct);
    Task<PriceDto> SetPriceAsync(Currency currency, decimal pricePerKg, CancellationToken ct);
}

public sealed class PricingService(AppDbContext db, IExchangeRateService rates, ILogger<PricingService> logger) : IPricingService
{
    public async Task<IReadOnlyList<PriceDto>> GetPricesAsync(CancellationToken ct)
    {
        var prices = (await db.ServicePrices.AsNoTracking().ToListAsync(ct)).OrderBy(p => p.Currency).ToList();

        ExchangeRateSnapshot? snapshot = null;
        try
        {
            snapshot = await rates.GetAsync(ct);
        }
        catch (ExternalServiceException)
        {
            logger.LogWarning("Prices returned without live equivalents because exchange rates are unavailable");
        }

        return prices.Select(p => new PriceDto(p.Currency, p.PricePerKg, p.UpdatedAtUtc, Equivalents(p, snapshot))).ToList();
    }

    public async Task<PriceDto> SetPriceAsync(Currency currency, decimal pricePerKg, CancellationToken ct)
    {
        var price = await db.ServicePrices.FirstOrDefaultAsync(p => p.Currency == currency, ct);
        if (price is null)
        {
            price = new ServicePrice { Currency = currency };
            db.ServicePrices.Add(price);
        }

        price.PricePerKg = pricePerKg;
        price.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Price for {Currency} set to {PricePerKg}", currency, pricePerKg);
        return new PriceDto(price.Currency, price.PricePerKg, price.UpdatedAtUtc, null);
    }

    private static IReadOnlyDictionary<Currency, decimal>? Equivalents(ServicePrice price, ExchangeRateSnapshot? snapshot)
    {
        if (snapshot is null) return null;
        var from = snapshot.Rates[price.Currency];
        return Enum.GetValues<Currency>().ToDictionary(
            target => target,
            target => PricingCalculator.ConvertReference(price.PricePerKg, from, snapshot.Rates[target]));
    }
}
