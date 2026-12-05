using OlivePress.Api.Domain;
using OlivePress.Api.Services;

namespace OlivePress.Tests;

public class DomainRulesTests
{
    [Theory]
    [InlineData(OrderStatus.Pending, OrderStatus.Accepted, true)]
    [InlineData(OrderStatus.Pending, OrderStatus.Rejected, true)]
    [InlineData(OrderStatus.Pending, OrderStatus.Completed, false)]
    [InlineData(OrderStatus.Accepted, OrderStatus.Processing, true)]
    [InlineData(OrderStatus.Processing, OrderStatus.Completed, true)]
    [InlineData(OrderStatus.Processing, OrderStatus.Rejected, false)]
    [InlineData(OrderStatus.Completed, OrderStatus.Pending, false)]
    [InlineData(OrderStatus.Rejected, OrderStatus.Accepted, false)]
    public void Workflow_allows_only_valid_transitions(OrderStatus from, OrderStatus to, bool expected)
    {
        Assert.Equal(expected, OrderWorkflow.CanTransition(from, to));
    }

    [Theory]
    [InlineData("100", "2.00", "200.00")]
    [InlineData("250.5", "0.42", "105.21")]
    [InlineData("333.333", "0.60", "200.00")]
    [InlineData("0.125", "1", "0.13")]
    public void Cost_is_kilograms_times_price_rounded_to_cents(string kg, string price, string expected)
    {
        Assert.Equal(decimal.Parse(expected), PricingCalculator.Cost(decimal.Parse(kg), decimal.Parse(price)));
    }

    [Fact]
    public void Reference_conversion_uses_usd_based_rates()
    {
        Assert.Equal(0.5556m, PricingCalculator.ConvertReference(2.00m, 3.6m, 1m));
    }

    [Theory]
    [InlineData(null, "0", PaymentStatus.Unpaid)]
    [InlineData("100", "0", PaymentStatus.Unpaid)]
    [InlineData("100", "40", PaymentStatus.PartiallyPaid)]
    [InlineData("100", "100", PaymentStatus.Paid)]
    public void Payment_status_follows_amount_paid(string? finalCost, string paid, PaymentStatus expected)
    {
        decimal? cost = finalCost is null ? null : decimal.Parse(finalCost);
        Assert.Equal(expected, PaymentStatusCalculator.From(cost, decimal.Parse(paid)));
    }

    [Fact]
    public void Password_hash_verifies_only_the_original_password()
    {
        var hash = PasswordHasher.Hash("Secret#123");
        Assert.True(PasswordHasher.Verify("Secret#123", hash));
        Assert.False(PasswordHasher.Verify("secret#123", hash));
        Assert.False(PasswordHasher.Verify("Secret#123", "broken"));
    }
}
