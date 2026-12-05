using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Services;

namespace OlivePress.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/orders")]
public class OrdersController(IOrderService orders) : ControllerBase
{
    private const string AdminRole = nameof(UserRole.Admin);

    [Authorize(Roles = nameof(UserRole.Customer))]
    [HttpPost]
    [ProducesResponseType<OrderDto>(StatusCodes.Status201Created)]
    public async Task<ActionResult<OrderDto>> Create(CreateOrderRequest request, CancellationToken ct)
    {
        var order = await orders.CreateAsync(User.GetUserId(), request, ct);
        return CreatedAtAction(nameof(Get), new { id = order.Id }, order);
    }

    [HttpGet]
    public Task<PagedResult<OrderDto>> List([FromQuery] OrderQuery query, CancellationToken ct) =>
        orders.ListAsync(User.GetUserId(), User.IsAdmin(), query, ct);

    [HttpGet("{id:int}")]
    public Task<OrderDetailsDto> Get(int id, CancellationToken ct) =>
        orders.GetAsync(User.GetUserId(), User.IsAdmin(), id, ct);

    [Authorize(Roles = AdminRole)]
    [HttpPost("{id:int}/accept")]
    public Task<OrderDto> Accept(int id, [FromBody] AcceptOrderRequest? request, CancellationToken ct) =>
        orders.AcceptAsync(User.GetUserId(), id, request ?? new AcceptOrderRequest(), ct);

    [Authorize(Roles = AdminRole)]
    [HttpPost("{id:int}/reject")]
    public Task<OrderDto> Reject(int id, [FromBody] RejectOrderRequest? request, CancellationToken ct) =>
        orders.RejectAsync(User.GetUserId(), id, request ?? new RejectOrderRequest(), ct);

    [Authorize(Roles = AdminRole)]
    [HttpPost("{id:int}/start")]
    public Task<OrderDto> Start(int id, CancellationToken ct) =>
        orders.StartPressingAsync(User.GetUserId(), id, ct);

    [Authorize(Roles = AdminRole)]
    [HttpPut("{id:int}/pressing")]
    public Task<OrderDto> RecordPressing(int id, PressingRecordRequest request, CancellationToken ct) =>
        orders.RecordPressingAsync(User.GetUserId(), id, request, ct);

    [Authorize(Roles = AdminRole)]
    [HttpPost("{id:int}/complete")]
    public Task<OrderDto> Complete(int id, CancellationToken ct) =>
        orders.CompleteAsync(User.GetUserId(), id, ct);

    [Authorize(Roles = AdminRole)]
    [HttpPost("{id:int}/payments")]
    public Task<OrderDto> AddPayment(int id, PaymentRequest request, CancellationToken ct) =>
        orders.AddPaymentAsync(User.GetUserId(), id, request, ct);
}
