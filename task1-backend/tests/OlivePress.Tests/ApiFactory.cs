using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using OlivePress.Api.Domain;
using OlivePress.Api.Services;

namespace OlivePress.Tests;

public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string AdminEmail = "admin@test.local";
    public const string AdminPassword = "Admin#12345";

    private readonly string databasePath = Path.Combine(Path.GetTempPath(), $"olive-press-test-{Guid.NewGuid():N}.db");

    public ApiFactory()
    {
        Environment.SetEnvironmentVariable("Database__Provider", "Sqlite");
        Environment.SetEnvironmentVariable("ConnectionStrings__Default", $"Data Source={databasePath}");
        Environment.SetEnvironmentVariable("Jwt__Key", "integration-test-signing-key-0123456789abcdef");
        Environment.SetEnvironmentVariable("Seed__AdminEmail", AdminEmail);
        Environment.SetEnvironmentVariable("Seed__AdminPassword", AdminPassword);
    }

    public RecordingEmailNotifier Emails { get; } = new();

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<IExchangeRateService>();
            services.AddSingleton<IExchangeRateService, FixedExchangeRates>();
            services.RemoveAll<IEmailNotifier>();
            services.AddSingleton<IEmailNotifier>(Emails);
        });
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        Microsoft.Data.Sqlite.SqliteConnection.ClearAllPools();
        try
        {
            File.Delete(databasePath);
        }
        catch (IOException)
        {
        }
    }
}

public sealed class FixedExchangeRates : IExchangeRateService
{
    public Task<ExchangeRateSnapshot> GetAsync(CancellationToken ct) =>
        Task.FromResult(new ExchangeRateSnapshot(
            new Dictionary<Currency, decimal> { [Currency.NIS] = 3.6m, [Currency.JOD] = 0.709m, [Currency.USD] = 1m },
            new DateTime(2026, 12, 1, 0, 0, 0, DateTimeKind.Utc),
            null,
            false));
}

public sealed class RecordingEmailNotifier : IEmailNotifier
{
    private readonly List<string> events = new();

    public IReadOnlyList<string> Events
    {
        get
        {
            lock (events) return events.ToList();
        }
    }

    public Task OrderCreatedAsync(Order order, CancellationToken ct) => Record($"created:{order.Id}");

    public Task OrderStatusChangedAsync(Order order, CancellationToken ct) => Record($"{order.Status}:{order.Id}");

    public Task PaymentRecordedAsync(Order order, Payment payment, CancellationToken ct) => Record($"payment:{order.Id}");

    private Task Record(string entry)
    {
        lock (events) events.Add(entry);
        return Task.CompletedTask;
    }
}
