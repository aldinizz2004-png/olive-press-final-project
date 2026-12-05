using System.Globalization;
using Microsoft.EntityFrameworkCore;
using OlivePress.Api.Data;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Exceptions;

namespace OlivePress.Api.Services;

public interface IOrderService
{
    Task<OrderDto> CreateAsync(int customerId, CreateOrderRequest request, CancellationToken ct);
    Task<PagedResult<OrderDto>> ListAsync(int userId, bool isAdmin, OrderQuery query, CancellationToken ct);
    Task<OrderDetailsDto> GetAsync(int userId, bool isAdmin, int id, CancellationToken ct);
    Task<OrderDto> AcceptAsync(int adminId, int id, AcceptOrderRequest request, CancellationToken ct);
    Task<OrderDto> RejectAsync(int adminId, int id, RejectOrderRequest request, CancellationToken ct);
    Task<OrderDto> StartPressingAsync(int adminId, int id, CancellationToken ct);
    Task<OrderDto> RecordPressingAsync(int adminId, int id, PressingRecordRequest request, CancellationToken ct);
    Task<OrderDto> CompleteAsync(int adminId, int id, CancellationToken ct);
    Task<OrderDto> AddPaymentAsync(int adminId, int id, PaymentRequest request, CancellationToken ct);
}

public sealed class OrderService(
    AppDbContext db,
    IExchangeRateService exchangeRates,
    IEmailNotifier notifier,
    ILogger<OrderService> logger) : IOrderService
{
    public async Task<OrderDto> CreateAsync(int customerId, CreateOrderRequest request, CancellationToken ct)
    {
        var currency = request.Currency!.Value;
        EnsureOilWithinOlives(request.OliveQuantityKg, request.ExpectedOilLiters, "expectedOilLiters");

        var customer = await db.Users.FirstOrDefaultAsync(u => u.Id == customerId && u.Role == UserRole.Customer, ct)
            ?? throw new NotFoundException("Customer account was not found.");
        var price = await db.ServicePrices.AsNoTracking().FirstOrDefaultAsync(p => p.Currency == currency, ct)
            ?? throw new BadRequestException("currency", $"No service price is set for {currency}.");
        var snapshot = await exchangeRates.GetAsync(ct);

        var now = DateTime.UtcNow;
        var order = new Order
        {
            CustomerId = customer.Id,
            Customer = customer,
            OliveQuantityKg = request.OliveQuantityKg,
            ExpectedOilLiters = request.ExpectedOilLiters,
            Currency = currency,
            UnitPricePerKg = price.PricePerKg,
            ExchangeRateUsed = snapshot.Rates[currency],
            EstimatedCost = PricingCalculator.Cost(request.OliveQuantityKg, price.PricePerKg),
            Status = OrderStatus.Pending,
            PaymentStatus = PaymentStatus.Unpaid,
            Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
            CreatedAtUtc = now,
            UpdatedAtUtc = now
        };
        order.History.Add(new OrderStatusEntry { Status = OrderStatus.Pending, Note = "Order submitted", ChangedAtUtc = now, ChangedByUserId = customerId });

        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Order {OrderId} created by customer {CustomerId} for {OliveKg} kg in {Currency}", order.Id, customerId, order.OliveQuantityKg, currency);

        await notifier.OrderCreatedAsync(order, ct);
        return order.ToDto();
    }

    public async Task<PagedResult<OrderDto>> ListAsync(int userId, bool isAdmin, OrderQuery query, CancellationToken ct)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        IQueryable<Order> orders = db.Orders.AsNoTracking().Include(o => o.Customer);
        if (!isAdmin) orders = orders.Where(o => o.CustomerId == userId);
        if (query.Status is { } status) orders = orders.Where(o => o.Status == status);
        if (query.From is { } from)
        {
            var start = from.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            orders = orders.Where(o => o.CreatedAtUtc >= start);
        }
        if (query.To is { } to)
        {
            var end = to.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
            orders = orders.Where(o => o.CreatedAtUtc < end);
        }
        if (isAdmin && !string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim().ToLower();
            var isNumber = int.TryParse(term, out var orderId);
            orders = orders.Where(o =>
                o.Customer.FullName.ToLower().Contains(term) ||
                o.Customer.Email.ToLower().Contains(term) ||
                (isNumber && o.Id == orderId));
        }

        var descending = !string.Equals(query.SortDir, "asc", StringComparison.OrdinalIgnoreCase);
        orders = query.SortBy.ToLowerInvariant() switch
        {
            "status" => descending ? orders.OrderByDescending(o => o.Status).ThenByDescending(o => o.Id) : orders.OrderBy(o => o.Status).ThenBy(o => o.Id),
            "id" => descending ? orders.OrderByDescending(o => o.Id) : orders.OrderBy(o => o.Id),
            _ => descending ? orders.OrderByDescending(o => o.CreatedAtUtc).ThenByDescending(o => o.Id) : orders.OrderBy(o => o.CreatedAtUtc).ThenBy(o => o.Id)
        };

        var total = await orders.CountAsync(ct);
        var items = await orders.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var totalPages = (int)Math.Ceiling(total / (double)pageSize);
        return new PagedResult<OrderDto>(items.Select(o => o.ToDto()).ToList(), page, pageSize, total, totalPages);
    }

    public async Task<OrderDetailsDto> GetAsync(int userId, bool isAdmin, int id, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        if (!isAdmin && order.CustomerId != userId) throw new NotFoundException($"Order {id} was not found.");
        return order.ToDetailsDto();
    }

    public async Task<OrderDto> AcceptAsync(int adminId, int id, AcceptOrderRequest request, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        var olives = request.OliveQuantityKg ?? order.OliveQuantityKg;
        var oil = request.ExpectedOilLiters ?? order.ExpectedOilLiters;
        EnsureOilWithinOlives(olives, oil, "expectedOilLiters");

        Transition(order, OrderStatus.Accepted, adminId, string.IsNullOrWhiteSpace(request.Note) ? "Order accepted" : request.Note.Trim());
        order.OliveQuantityKg = olives;
        order.ExpectedOilLiters = oil;
        order.EstimatedCost = PricingCalculator.Cost(olives, order.UnitPricePerKg);
        return await SaveStatusChangeAsync(order, ct);
    }

    public async Task<OrderDto> RejectAsync(int adminId, int id, RejectOrderRequest request, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        var reason = string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
        Transition(order, OrderStatus.Rejected, adminId, reason ?? "Order rejected");
        order.RejectionReason = reason;
        return await SaveStatusChangeAsync(order, ct);
    }

    public async Task<OrderDto> StartPressingAsync(int adminId, int id, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        Transition(order, OrderStatus.Processing, adminId, "Pressing started");
        return await SaveStatusChangeAsync(order, ct);
    }

    public async Task<OrderDto> RecordPressingAsync(int adminId, int id, PressingRecordRequest request, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        if (order.Status is not (OrderStatus.Accepted or OrderStatus.Processing))
        {
            throw new ConflictException("Pressing results can only be recorded for accepted or processing orders.");
        }
        EnsureOilWithinOlives(request.ActualOliveKg, request.ActualOilLiters, "actualOilLiters");

        var finalCost = PricingCalculator.Cost(request.ActualOliveKg, order.UnitPricePerKg);
        if (order.AmountPaid > finalCost)
        {
            throw new ConflictException("The recorded payments are more than the new final cost.");
        }

        var startsPressing = order.Status == OrderStatus.Accepted;
        if (startsPressing) Transition(order, OrderStatus.Processing, adminId, "Pressing started");

        order.ActualOliveKg = request.ActualOliveKg;
        order.ActualOilLiters = request.ActualOilLiters;
        order.FinalCost = finalCost;
        order.PaymentStatus = PaymentStatusCalculator.From(order.FinalCost, order.AmountPaid);
        order.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Pressing recorded for order {OrderId}: {OliveKg} kg in, {OilLiters} L out", order.Id, request.ActualOliveKg, request.ActualOilLiters);
        if (startsPressing) await notifier.OrderStatusChangedAsync(order, ct);
        return order.ToDto();
    }

    public async Task<OrderDto> CompleteAsync(int adminId, int id, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        if (order.Status == OrderStatus.Processing && (order.ActualOliveKg is null || order.ActualOilLiters is null))
        {
            throw new ConflictException("Record the actual olive weight and oil produced before completing the order.");
        }

        Transition(order, OrderStatus.Completed, adminId, "Pressing completed");
        return await SaveStatusChangeAsync(order, ct);
    }

    public async Task<OrderDto> AddPaymentAsync(int adminId, int id, PaymentRequest request, CancellationToken ct)
    {
        var order = await LoadAsync(id, ct);
        if (order.FinalCost is null)
        {
            throw new ConflictException("Payments can be recorded after the pressing results are saved.");
        }

        var currency = request.Currency!.Value;
        if (currency != order.Currency)
        {
            throw new BadRequestException("currency", $"Payments for this order must be in {order.Currency}, the currency locked when it was created.");
        }

        var remaining = order.FinalCost.Value - order.AmountPaid;
        if (request.Amount > remaining)
        {
            throw new BadRequestException("amount", $"The amount is more than the remaining balance of {remaining.ToString("0.00", CultureInfo.InvariantCulture)} {order.Currency}.");
        }

        var now = DateTime.UtcNow;
        var payment = new Payment { Amount = request.Amount, Currency = currency, PaidAtUtc = now, RecordedByUserId = adminId };
        order.Payments.Add(payment);
        order.AmountPaid += request.Amount;
        order.PaymentStatus = PaymentStatusCalculator.From(order.FinalCost, order.AmountPaid);
        order.UpdatedAtUtc = now;

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Payment of {Amount} {Currency} recorded for order {OrderId}", request.Amount, currency, order.Id);
        await notifier.PaymentRecordedAsync(order, payment, ct);
        return order.ToDto();
    }

    private async Task<Order> LoadAsync(int id, CancellationToken ct) =>
        await db.Orders
            .Include(o => o.Customer)
            .Include(o => o.History)
            .Include(o => o.Payments)
            .FirstOrDefaultAsync(o => o.Id == id, ct)
        ?? throw new NotFoundException($"Order {id} was not found.");

    private static void Transition(Order order, OrderStatus target, int userId, string note)
    {
        if (!OrderWorkflow.CanTransition(order.Status, target))
        {
            throw new ConflictException($"An order that is {order.Status} cannot be moved to {target}.");
        }

        var now = DateTime.UtcNow;
        order.Status = target;
        order.UpdatedAtUtc = now;
        order.History.Add(new OrderStatusEntry { Status = target, Note = note, ChangedAtUtc = now, ChangedByUserId = userId });
    }

    private async Task<OrderDto> SaveStatusChangeAsync(Order order, CancellationToken ct)
    {
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Order {OrderId} moved to {Status}", order.Id, order.Status);
        await notifier.OrderStatusChangedAsync(order, ct);
        return order.ToDto();
    }

    private static void EnsureOilWithinOlives(decimal olivesKg, decimal oilLiters, string field)
    {
        if (oilLiters > olivesKg)
        {
            throw new BadRequestException(field, "The oil quantity cannot be more than the olive weight.");
        }
    }
}
