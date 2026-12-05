using Microsoft.EntityFrameworkCore;
using OlivePress.Api.Domain;
using OlivePress.Api.Services;

namespace OlivePress.Api.Data;

public static class DbSeeder
{
    private static readonly Dictionary<Currency, decimal> DefaultPrices = new()
    {
        [Currency.NIS] = 2.00m,
        [Currency.JOD] = 0.42m,
        [Currency.USD] = 0.60m
    };

    public static async Task SeedAsync(AppDbContext db, IConfiguration configuration, ILogger logger)
    {
        foreach (var (currency, price) in DefaultPrices)
        {
            if (!await db.ServicePrices.AnyAsync(p => p.Currency == currency))
            {
                db.ServicePrices.Add(new ServicePrice { Currency = currency, PricePerKg = price, UpdatedAtUtc = DateTime.UtcNow });
            }
        }

        if (!await db.Users.AnyAsync(u => u.Role == UserRole.Admin))
        {
            var email = configuration["Seed:AdminEmail"];
            var password = configuration["Seed:AdminPassword"];
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            {
                logger.LogWarning("No admin account exists and Seed:AdminEmail or Seed:AdminPassword is not set");
            }
            else
            {
                db.Users.Add(new User
                {
                    FullName = configuration["Seed:AdminFullName"] ?? "Press Administrator",
                    Email = email.Trim().ToLowerInvariant(),
                    PasswordHash = PasswordHasher.Hash(password),
                    Role = UserRole.Admin,
                    CreatedAtUtc = DateTime.UtcNow
                });
                logger.LogInformation("Seeded admin account {Email}", email);
            }
        }

        await db.SaveChangesAsync();
    }
}
