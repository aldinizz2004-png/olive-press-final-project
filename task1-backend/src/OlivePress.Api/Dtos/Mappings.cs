using OlivePress.Api.Domain;

namespace OlivePress.Api.Dtos;

public static class Mappings
{
    public static UserDto ToDto(this User user) => new(user.Id, user.FullName, user.Email, user.Phone, user.Role);

    public static CustomerDto ToCustomerDto(this User user) =>
        new(user.Id, user.FullName, user.Email, user.Phone, user.CreatedAtUtc);

    public static OrderDto ToDto(this Order o) => new(
        o.Id, o.CustomerId, o.Customer.FullName, o.Customer.Email,
        o.OliveQuantityKg, o.ExpectedOilLiters, o.Currency, o.UnitPricePerKg, o.ExchangeRateUsed, o.EstimatedCost,
        o.ActualOliveKg, o.ActualOilLiters, o.FinalCost, o.Status, o.PaymentStatus, o.AmountPaid,
        o.Notes, o.RejectionReason, o.CreatedAtUtc, o.UpdatedAtUtc);

    public static OrderDetailsDto ToDetailsDto(this Order o) => new(
        o.ToDto(),
        o.Customer.ToCustomerDto(),
        o.History.OrderBy(h => h.ChangedAtUtc).ThenBy(h => h.Id).Select(h => new StatusEntryDto(h.Status, h.Note, h.ChangedAtUtc)).ToList(),
        o.Payments.OrderBy(p => p.PaidAtUtc).ThenBy(p => p.Id).Select(p => new PaymentDto(p.Id, p.Amount, p.Currency, p.PaidAtUtc)).ToList());
}
