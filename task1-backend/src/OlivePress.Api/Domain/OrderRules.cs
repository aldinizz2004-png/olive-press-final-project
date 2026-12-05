namespace OlivePress.Api.Domain;

public static class OrderWorkflow
{
    private static readonly Dictionary<OrderStatus, OrderStatus[]> Allowed = new()
    {
        [OrderStatus.Pending] = new[] { OrderStatus.Accepted, OrderStatus.Rejected },
        [OrderStatus.Accepted] = new[] { OrderStatus.Processing, OrderStatus.Rejected },
        [OrderStatus.Processing] = new[] { OrderStatus.Completed },
        [OrderStatus.Rejected] = Array.Empty<OrderStatus>(),
        [OrderStatus.Completed] = Array.Empty<OrderStatus>()
    };

    public static bool CanTransition(OrderStatus from, OrderStatus to) =>
        Allowed.TryGetValue(from, out var targets) && targets.Contains(to);
}

public static class PricingCalculator
{
    public static decimal Cost(decimal kilograms, decimal pricePerKg) =>
        Math.Round(kilograms * pricePerKg, 2, MidpointRounding.AwayFromZero);

    public static decimal ConvertReference(decimal amount, decimal fromRate, decimal toRate) =>
        fromRate <= 0 ? 0 : Math.Round(amount / fromRate * toRate, 4, MidpointRounding.AwayFromZero);
}

public static class PaymentStatusCalculator
{
    public static PaymentStatus From(decimal? finalCost, decimal amountPaid)
    {
        if (amountPaid <= 0) return PaymentStatus.Unpaid;
        if (finalCost is null) return PaymentStatus.PartiallyPaid;
        return amountPaid >= finalCost.Value ? PaymentStatus.Paid : PaymentStatus.PartiallyPaid;
    }
}
