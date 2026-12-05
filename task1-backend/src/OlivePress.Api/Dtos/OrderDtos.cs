using System.ComponentModel.DataAnnotations;
using OlivePress.Api.Domain;

namespace OlivePress.Api.Dtos;

public class CreateOrderRequest
{
    [Range(typeof(decimal), "1", "100000")]
    public decimal OliveQuantityKg { get; set; }

    [Range(typeof(decimal), "0.1", "100000")]
    public decimal ExpectedOilLiters { get; set; }

    [Required]
    public Currency? Currency { get; set; }

    [StringLength(500)]
    public string? Notes { get; set; }
}

public class AcceptOrderRequest
{
    [Range(typeof(decimal), "1", "100000")]
    public decimal? OliveQuantityKg { get; set; }

    [Range(typeof(decimal), "0.1", "100000")]
    public decimal? ExpectedOilLiters { get; set; }

    [StringLength(300)]
    public string? Note { get; set; }
}

public class RejectOrderRequest
{
    [StringLength(300)]
    public string? Reason { get; set; }
}

public class PressingRecordRequest
{
    [Range(typeof(decimal), "0.1", "100000")]
    public decimal ActualOliveKg { get; set; }

    [Range(typeof(decimal), "0.01", "100000")]
    public decimal ActualOilLiters { get; set; }
}

public class PaymentRequest
{
    [Range(typeof(decimal), "0.01", "10000000")]
    public decimal Amount { get; set; }

    [Required]
    public Currency? Currency { get; set; }
}

public class OrderQuery
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public OrderStatus? Status { get; set; }
    public DateOnly? From { get; set; }
    public DateOnly? To { get; set; }
    public string? Search { get; set; }
    public string SortBy { get; set; } = "createdAt";
    public string SortDir { get; set; } = "desc";
}

public record OrderDto(
    int Id,
    int CustomerId,
    string CustomerName,
    string CustomerEmail,
    decimal OliveQuantityKg,
    decimal ExpectedOilLiters,
    Currency Currency,
    decimal UnitPricePerKg,
    decimal ExchangeRateUsed,
    decimal EstimatedCost,
    decimal? ActualOliveKg,
    decimal? ActualOilLiters,
    decimal? FinalCost,
    OrderStatus Status,
    PaymentStatus PaymentStatus,
    decimal AmountPaid,
    string? Notes,
    string? RejectionReason,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public record StatusEntryDto(OrderStatus Status, string? Note, DateTime ChangedAtUtc);

public record PaymentDto(int Id, decimal Amount, Currency Currency, DateTime PaidAtUtc);

public record CustomerDto(int Id, string FullName, string Email, string? Phone, DateTime CreatedAtUtc);

public record OrderDetailsDto(
    OrderDto Order,
    CustomerDto Customer,
    IReadOnlyList<StatusEntryDto> History,
    IReadOnlyList<PaymentDto> Payments);

public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount, int TotalPages);
