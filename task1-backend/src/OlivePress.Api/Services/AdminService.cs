using Microsoft.EntityFrameworkCore;
using OlivePress.Api.Data;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Exceptions;

namespace OlivePress.Api.Services;

public interface IAdminService
{
    Task<DashboardDto> GetDashboardAsync(CancellationToken ct);
    Task<PagedResult<CustomerSummaryDto>> ListCustomersAsync(string? search, int page, int pageSize, CancellationToken ct);
    Task<CustomerDetailsDto> GetCustomerAsync(int id, CancellationToken ct);
}

public sealed class AdminService(AppDbContext db) : IAdminService
{
    public async Task<DashboardDto> GetDashboardAsync(CancellationToken ct)
    {
        var counts = await db.Orders
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);
        int Count(OrderStatus status) => counts.FirstOrDefault(c => c.Status == status)?.Count ?? 0;

        var pressed = await db.Orders.AsNoTracking()
            .Where(o => o.ActualOliveKg != null)
            .Select(o => new { o.ActualOliveKg, o.ActualOilLiters })
            .ToListAsync(ct);

        return new DashboardDto(
            counts.Sum(c => c.Count),
            Count(OrderStatus.Pending),
            Count(OrderStatus.Accepted),
            Count(OrderStatus.Processing),
            Count(OrderStatus.Completed),
            Count(OrderStatus.Rejected),
            pressed.Sum(p => p.ActualOliveKg ?? 0),
            pressed.Sum(p => p.ActualOilLiters ?? 0));
    }

    public async Task<PagedResult<CustomerSummaryDto>> ListCustomersAsync(string? search, int page, int pageSize, CancellationToken ct)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var customers = db.Users.AsNoTracking().Where(u => u.Role == UserRole.Customer);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            customers = customers.Where(u => u.FullName.ToLower().Contains(term) || u.Email.ToLower().Contains(term));
        }

        var total = await customers.CountAsync(ct);
        var items = await customers
            .OrderBy(u => u.FullName).ThenBy(u => u.Id)
            .Skip((page - 1) * pageSize).Take(pageSize)
            .Select(u => new CustomerSummaryDto(u.Id, u.FullName, u.Email, u.Phone, u.CreatedAtUtc, u.Orders.Count))
            .ToListAsync(ct);

        return new PagedResult<CustomerSummaryDto>(items, page, pageSize, total, (int)Math.Ceiling(total / (double)pageSize));
    }

    public async Task<CustomerDetailsDto> GetCustomerAsync(int id, CancellationToken ct)
    {
        var customer = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == id && u.Role == UserRole.Customer, ct)
            ?? throw new NotFoundException($"Customer {id} was not found.");
        var orders = await db.Orders.AsNoTracking()
            .Include(o => o.Customer)
            .Where(o => o.CustomerId == id)
            .OrderByDescending(o => o.CreatedAtUtc).ThenByDescending(o => o.Id)
            .ToListAsync(ct);
        return new CustomerDetailsDto(customer.ToCustomerDto(), orders.Select(o => o.ToDto()).ToList());
    }
}
