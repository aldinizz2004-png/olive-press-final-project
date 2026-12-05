using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;

namespace OlivePress.Tests;

public class OrderFlowTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    [Fact]
    public async Task Prices_are_public_and_seeded_for_all_currencies()
    {
        var client = factory.CreateClient();
        var prices = await client.GetFromJsonAsync<List<PriceDto>>("/api/prices", Json);

        Assert.NotNull(prices);
        Assert.Equal(new[] { Currency.NIS, Currency.JOD, Currency.USD }, prices!.Select(p => p.Currency));
        Assert.NotNull(prices[0].Equivalents);
    }

    [Fact]
    public async Task Protected_endpoints_require_a_token_and_the_admin_role()
    {
        var anonymous = factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/orders")).StatusCode);

        var customer = await CustomerClientAsync();
        Assert.Equal(HttpStatusCode.Forbidden, (await customer.GetAsync("/api/admin/dashboard")).StatusCode);
        var priceChange = await customer.PutAsJsonAsync("/api/prices/NIS", new { pricePerKg = 9 }, Json);
        Assert.Equal(HttpStatusCode.Forbidden, priceChange.StatusCode);
    }

    [Fact]
    public async Task Registering_the_same_email_twice_returns_conflict()
    {
        var client = factory.CreateClient();
        var email = $"dup-{Guid.NewGuid():N}@test.local";
        var body = new { fullName = "Dup User", email, password = "Password#1" };

        Assert.Equal(HttpStatusCode.Created, (await client.PostAsJsonAsync("/api/auth/register", body, Json)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await client.PostAsJsonAsync("/api/auth/register", body, Json)).StatusCode);
    }

    [Fact]
    public async Task Invalid_order_input_is_rejected()
    {
        var customer = await CustomerClientAsync();
        var response = await customer.PostAsJsonAsync("/api/orders", new { oliveQuantityKg = 100, expectedOilLiters = 150, currency = "NIS" }, Json);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var missingCurrency = await customer.PostAsJsonAsync("/api/orders", new { oliveQuantityKg = 100, expectedOilLiters = 20 }, Json);
        Assert.Equal(HttpStatusCode.BadRequest, missingCurrency.StatusCode);
    }

    [Fact]
    public async Task Full_order_lifecycle_locks_prices_and_calculates_the_final_cost()
    {
        var customer = await CustomerClientAsync();
        var admin = await AdminClientAsync();

        var created = await customer.PostAsJsonAsync("/api/orders", new { oliveQuantityKg = 500, expectedOilLiters = 90, currency = "NIS", notes = "Picked this week" }, Json);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var order = (await created.Content.ReadFromJsonAsync<OrderDto>(Json))!;
        Assert.Equal(OrderStatus.Pending, order.Status);
        Assert.Equal(3.6m, order.ExchangeRateUsed);
        var lockedPrice = order.UnitPricePerKg;
        Assert.Equal(PricingCalculator.Cost(500, lockedPrice), order.EstimatedCost);

        await admin.PutAsJsonAsync("/api/prices/NIS", new { pricePerKg = lockedPrice + 1 }, Json);

        var early = await admin.PostAsJsonAsync($"/api/orders/{order.Id}/payments", new { amount = 10, currency = "NIS" }, Json);
        Assert.Equal(HttpStatusCode.Conflict, early.StatusCode);

        var accepted = await ReadOrder(await admin.PostAsJsonAsync($"/api/orders/{order.Id}/accept", new { }, Json));
        Assert.Equal(OrderStatus.Accepted, accepted.Status);

        var pressed = await ReadOrder(await admin.PutAsJsonAsync($"/api/orders/{order.Id}/pressing", new { actualOliveKg = 480, actualOilLiters = 86.5 }, Json));
        Assert.Equal(OrderStatus.Processing, pressed.Status);
        Assert.Equal(lockedPrice, pressed.UnitPricePerKg);
        Assert.Equal(PricingCalculator.Cost(480, lockedPrice), pressed.FinalCost);

        var wrongCurrency = await admin.PostAsJsonAsync($"/api/orders/{order.Id}/payments", new { amount = 10, currency = "USD" }, Json);
        Assert.Equal(HttpStatusCode.BadRequest, wrongCurrency.StatusCode);

        var partial = await ReadOrder(await admin.PostAsJsonAsync($"/api/orders/{order.Id}/payments", new { amount = 100, currency = "NIS" }, Json));
        Assert.Equal(PaymentStatus.PartiallyPaid, partial.PaymentStatus);

        var tooMuch = await admin.PostAsJsonAsync($"/api/orders/{order.Id}/payments", new { amount = 100000, currency = "NIS" }, Json);
        Assert.Equal(HttpStatusCode.BadRequest, tooMuch.StatusCode);

        var paid = await ReadOrder(await admin.PostAsJsonAsync($"/api/orders/{order.Id}/payments", new { amount = pressed.FinalCost!.Value - 100, currency = "NIS" }, Json));
        Assert.Equal(PaymentStatus.Paid, paid.PaymentStatus);

        var completed = await ReadOrder(await admin.PostAsJsonAsync($"/api/orders/{order.Id}/complete", new { }, Json));
        Assert.Equal(OrderStatus.Completed, completed.Status);

        var details = await customer.GetFromJsonAsync<OrderDetailsDto>($"/api/orders/{order.Id}", Json);
        Assert.Equal(new[] { OrderStatus.Pending, OrderStatus.Accepted, OrderStatus.Processing, OrderStatus.Completed }, details!.History.Select(h => h.Status));
        Assert.Equal(2, details.Payments.Count);

        var events = factory.Emails.Events;
        Assert.Contains($"created:{order.Id}", events);
        Assert.Contains($"Completed:{order.Id}", events);
        Assert.Contains($"payment:{order.Id}", events);

        var dashboard = await admin.GetFromJsonAsync<DashboardDto>("/api/admin/dashboard", Json);
        Assert.True(dashboard!.TotalOliveKgProcessed >= 480);
    }

    [Fact]
    public async Task Customers_cannot_see_each_others_orders()
    {
        var owner = await CustomerClientAsync();
        var other = await CustomerClientAsync();
        var created = await ReadOrder(await owner.PostAsJsonAsync("/api/orders", new { oliveQuantityKg = 50, expectedOilLiters = 9, currency = "USD" }, Json));

        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/api/orders/{created.Id}")).StatusCode);
        var list = await other.GetFromJsonAsync<PagedResult<OrderDto>>("/api/orders", Json);
        Assert.DoesNotContain(list!.Items, o => o.Id == created.Id);
    }

    [Fact]
    public async Task Rejected_orders_cannot_be_accepted()
    {
        var customer = await CustomerClientAsync();
        var admin = await AdminClientAsync();
        var order = await ReadOrder(await customer.PostAsJsonAsync("/api/orders", new { oliveQuantityKg = 80, expectedOilLiters = 15, currency = "JOD" }, Json));

        var rejected = await ReadOrder(await admin.PostAsJsonAsync($"/api/orders/{order.Id}/reject", new { reason = "Press is full" }, Json));
        Assert.Equal("Press is full", rejected.RejectionReason);
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync($"/api/orders/{order.Id}/accept", new { }, Json)).StatusCode);
    }

    private async Task<HttpClient> CustomerClientAsync()
    {
        var client = factory.CreateClient();
        var email = $"customer-{Guid.NewGuid():N}@test.local";
        var response = await client.PostAsJsonAsync("/api/auth/register", new { fullName = "Test Customer", email, phone = "0590000000", password = "Password#1" }, Json);
        response.EnsureSuccessStatusCode();
        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>(Json))!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.Token);
        return client;
    }

    private async Task<HttpClient> AdminClientAsync()
    {
        var client = factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email = ApiFactory.AdminEmail, password = ApiFactory.AdminPassword }, Json);
        response.EnsureSuccessStatusCode();
        var auth = (await response.Content.ReadFromJsonAsync<AuthResponse>(Json))!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", auth.Token);
        return client;
    }

    private static async Task<OrderDto> ReadOrder(HttpResponseMessage response)
    {
        if (!response.IsSuccessStatusCode)
        {
            throw new InvalidOperationException($"{(int)response.StatusCode}: {await response.Content.ReadAsStringAsync()}");
        }
        return (await response.Content.ReadFromJsonAsync<OrderDto>(Json))!;
    }
}
