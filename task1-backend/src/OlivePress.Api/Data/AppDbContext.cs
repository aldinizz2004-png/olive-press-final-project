using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using OlivePress.Api.Domain;

namespace OlivePress.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<ServicePrice> ServicePrices => Set<ServicePrice>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderStatusEntry> OrderStatusEntries => Set<OrderStatusEntry>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        configurationBuilder.Properties<DateTime>().HaveConversion<UtcDateTimeConverter>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(entity =>
        {
            entity.Property(u => u.FullName).HasMaxLength(100).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(200).IsRequired();
            entity.Property(u => u.Phone).HasMaxLength(30);
            entity.Property(u => u.PasswordHash).HasMaxLength(300).IsRequired();
            entity.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
            entity.HasIndex(u => u.Email).IsUnique();
        });

        modelBuilder.Entity<ServicePrice>(entity =>
        {
            entity.Property(p => p.Currency).HasConversion<string>().HasMaxLength(3);
            entity.Property(p => p.PricePerKg).HasPrecision(18, 4);
            entity.HasIndex(p => p.Currency).IsUnique();
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.Property(o => o.OliveQuantityKg).HasPrecision(18, 3);
            entity.Property(o => o.ExpectedOilLiters).HasPrecision(18, 3);
            entity.Property(o => o.ActualOliveKg).HasPrecision(18, 3);
            entity.Property(o => o.ActualOilLiters).HasPrecision(18, 3);
            entity.Property(o => o.UnitPricePerKg).HasPrecision(18, 4);
            entity.Property(o => o.ExchangeRateUsed).HasPrecision(18, 6);
            entity.Property(o => o.EstimatedCost).HasPrecision(18, 2);
            entity.Property(o => o.FinalCost).HasPrecision(18, 2);
            entity.Property(o => o.AmountPaid).HasPrecision(18, 2);
            entity.Property(o => o.Currency).HasConversion<string>().HasMaxLength(3);
            entity.Property(o => o.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(o => o.PaymentStatus).HasConversion<string>().HasMaxLength(20);
            entity.Property(o => o.Notes).HasMaxLength(500);
            entity.Property(o => o.RejectionReason).HasMaxLength(300);
            entity.HasOne(o => o.Customer).WithMany(u => u.Orders).HasForeignKey(o => o.CustomerId).OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(o => o.CustomerId);
            entity.HasIndex(o => o.Status);
            entity.HasIndex(o => o.CreatedAtUtc);
        });

        modelBuilder.Entity<OrderStatusEntry>(entity =>
        {
            entity.Property(h => h.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(h => h.Note).HasMaxLength(300);
            entity.HasOne(h => h.Order).WithMany(o => o.History).HasForeignKey(h => h.OrderId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.Property(p => p.Amount).HasPrecision(18, 2);
            entity.Property(p => p.Currency).HasConversion<string>().HasMaxLength(3);
            entity.HasOne(p => p.Order).WithMany(o => o.Payments).HasForeignKey(p => p.OrderId).OnDelete(DeleteBehavior.Cascade);
        });
    }
}

public sealed class UtcDateTimeConverter() : ValueConverter<DateTime, DateTime>(
    value => value.Kind == DateTimeKind.Utc ? value : value.ToUniversalTime(),
    value => DateTime.SpecifyKind(value, DateTimeKind.Utc));
