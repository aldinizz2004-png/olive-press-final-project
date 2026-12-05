using System.Globalization;
using System.Net.Http.Json;
using OlivePress.Api.Domain;

namespace OlivePress.Api.Services;

public interface IEmailNotifier
{
    Task OrderCreatedAsync(Order order, CancellationToken ct);
    Task OrderStatusChangedAsync(Order order, CancellationToken ct);
    Task PaymentRecordedAsync(Order order, Payment payment, CancellationToken ct);
}

public sealed class EmailNotifier(HttpClient client, ILogger<EmailNotifier> logger) : IEmailNotifier
{
    public Task OrderCreatedAsync(Order order, CancellationToken ct) =>
        SendAsync(order.Customer.Email, $"Olive press order #{order.Id} received",
            $"Hello {order.Customer.FullName},\n\nWe received your pressing order #{order.Id}.\n" +
            $"Olives: {Number(order.OliveQuantityKg)} kg\nExpected oil (estimate): {Number(order.ExpectedOilLiters)} liters\n" +
            $"Estimated service cost: {Number(order.EstimatedCost)} {order.Currency}\n\nWe will let you know when the press reviews it.", ct);

    public Task OrderStatusChangedAsync(Order order, CancellationToken ct)
    {
        var detail = order.Status switch
        {
            OrderStatus.Accepted => "Your order was accepted. Please bring the olives to the press.",
            OrderStatus.Rejected => string.IsNullOrWhiteSpace(order.RejectionReason)
                ? "Your order was rejected."
                : $"Your order was rejected. Reason: {order.RejectionReason}",
            OrderStatus.Processing => "Pressing has started.",
            OrderStatus.Completed =>
                $"Pressing is complete.\nOlives received: {Number(order.ActualOliveKg ?? 0)} kg\n" +
                $"Oil produced: {Number(order.ActualOilLiters ?? 0)} liters\nFinal service cost: {Number(order.FinalCost ?? 0)} {order.Currency}",
            _ => $"The status is now {order.Status}."
        };

        return SendAsync(order.Customer.Email, $"Olive press order #{order.Id} is {order.Status}",
            $"Hello {order.Customer.FullName},\n\n{detail}", ct);
    }

    public Task PaymentRecordedAsync(Order order, Payment payment, CancellationToken ct) =>
        SendAsync(order.Customer.Email, $"Payment received for order #{order.Id}",
            $"Hello {order.Customer.FullName},\n\nWe recorded a payment of {Number(payment.Amount)} {payment.Currency} for order #{order.Id}.\n" +
            $"Total paid: {Number(order.AmountPaid)} {order.Currency}\nPayment status: {order.PaymentStatus}", ct);

    private async Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        try
        {
            using var response = await client.PostAsJsonAsync("/api/email/send", new { to, subject, body }, ct);
            if (!response.IsSuccessStatusCode)
            {
                logger.LogWarning("Email service answered {StatusCode} for a message to {To}", (int)response.StatusCode, to);
            }
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            logger.LogWarning(ex, "Email service could not be reached for a message to {To}", to);
        }
    }

    private static string Number(decimal value) => value.ToString("0.##", CultureInfo.InvariantCulture);
}
