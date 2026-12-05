using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Services;

namespace OlivePress.Api.Controllers;

[ApiController]
[Authorize(Roles = nameof(UserRole.Admin))]
[Route("api/admin")]
public class AdminController(IAdminService admin) : ControllerBase
{
    [HttpGet("dashboard")]
    public Task<DashboardDto> Dashboard(CancellationToken ct) => admin.GetDashboardAsync(ct);

    [HttpGet("customers")]
    public Task<PagedResult<CustomerSummaryDto>> Customers(string? search, int page = 1, int pageSize = 10, CancellationToken ct = default) =>
        admin.ListCustomersAsync(search, page, pageSize, ct);

    [HttpGet("customers/{id:int}")]
    public Task<CustomerDetailsDto> Customer(int id, CancellationToken ct) => admin.GetCustomerAsync(id, ct);
}
