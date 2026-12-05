namespace OlivePress.Api.Dtos;

public record DashboardDto(
    int TotalOrders,
    int PendingOrders,
    int AcceptedOrders,
    int ProcessingOrders,
    int CompletedOrders,
    int RejectedOrders,
    decimal TotalOliveKgProcessed,
    decimal TotalOilLitersProduced);

public record CustomerSummaryDto(int Id, string FullName, string Email, string? Phone, DateTime CreatedAtUtc, int OrdersCount);

public record CustomerDetailsDto(CustomerDto Customer, IReadOnlyList<OrderDto> Orders);
