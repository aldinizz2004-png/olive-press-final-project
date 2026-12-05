using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Services;

namespace OlivePress.Api.Controllers;

[ApiController]
[Route("api/prices")]
public class PricesController(IPricingService pricing) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public Task<IReadOnlyList<PriceDto>> GetAll(CancellationToken ct) => pricing.GetPricesAsync(ct);

    [Authorize(Roles = nameof(UserRole.Admin))]
    [HttpPut("{currency}")]
    public Task<PriceDto> Set(Currency currency, SetPriceRequest request, CancellationToken ct) =>
        pricing.SetPriceAsync(currency, request.PricePerKg, ct);
}

[ApiController]
[Route("api/exchange-rates")]
public class ExchangeRatesController(IExchangeRateService exchangeRates) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<ExchangeRatesDto> Get(CancellationToken ct) => (await exchangeRates.GetAsync(ct)).ToDto();
}
