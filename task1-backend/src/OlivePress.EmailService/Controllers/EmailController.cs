using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using OlivePress.EmailService.Services;

namespace OlivePress.EmailService.Controllers;

public class SendEmailRequest
{
    [Required, EmailAddress, StringLength(200)]
    public string To { get; set; } = "";

    [Required, StringLength(200)]
    public string Subject { get; set; } = "";

    [Required, StringLength(10000)]
    public string Body { get; set; } = "";
}

[ApiController]
[Route("api/email")]
public class EmailController(IEmailSender sender) : ControllerBase
{
    [HttpPost("send")]
    public async Task<IActionResult> Send(SendEmailRequest request, CancellationToken ct)
    {
        try
        {
            await sender.SendAsync(request.To, request.Subject, request.Body, ct);
            return Ok(new { sent = true });
        }
        catch (EmailConfigurationException ex)
        {
            return Problem(statusCode: StatusCodes.Status503ServiceUnavailable, title: "Email is not configured", detail: ex.Message);
        }
        catch (EmailDeliveryException ex)
        {
            return Problem(statusCode: StatusCodes.Status502BadGateway, title: "Email delivery failed", detail: ex.Message);
        }
    }
}
