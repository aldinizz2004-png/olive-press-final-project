namespace OlivePress.Api.Domain;

public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = "";
    public string Email { get; set; } = "";
    public string? Phone { get; set; }
    public string PasswordHash { get; set; } = "";
    public UserRole Role { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public List<Order> Orders { get; set; } = new();
}

public class ServicePrice
{
    public int Id { get; set; }
    public Currency Currency { get; set; }
    public decimal PricePerKg { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}

public class Order
{
    public int Id { get; set; }
    public int CustomerId { get; set; }
    public User Customer { get; set; } = null!;
    public decimal OliveQuantityKg { get; set; }
    public decimal ExpectedOilLiters { get; set; }
    public Currency Currency { get; set; }
    public decimal UnitPricePerKg { get; set; }
    public decimal ExchangeRateUsed { get; set; }
    public decimal EstimatedCost { get; set; }
    public decimal? ActualOliveKg { get; set; }
    public decimal? ActualOilLiters { get; set; }
    public decimal? FinalCost { get; set; }
    public OrderStatus Status { get; set; }
    public PaymentStatus PaymentStatus { get; set; }
    public decimal AmountPaid { get; set; }
    public string? Notes { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public List<OrderStatusEntry> History { get; set; } = new();
    public List<Payment> Payments { get; set; } = new();
}

public class OrderStatusEntry
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public OrderStatus Status { get; set; }
    public string? Note { get; set; }
    public DateTime ChangedAtUtc { get; set; }
    public int? ChangedByUserId { get; set; }
}

public class Payment
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;
    public decimal Amount { get; set; }
    public Currency Currency { get; set; }
    public DateTime PaidAtUtc { get; set; }
    public int RecordedByUserId { get; set; }
}
