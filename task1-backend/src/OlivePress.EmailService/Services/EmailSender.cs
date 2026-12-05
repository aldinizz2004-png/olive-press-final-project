using System.Net;
using System.Net.Mail;
using Microsoft.Extensions.Options;
using OlivePress.EmailService.Options;

namespace OlivePress.EmailService.Services;

public sealed class EmailConfigurationException(string message) : Exception(message);

public sealed class EmailDeliveryException(string message, Exception inner) : Exception(message, inner);

public interface IEmailSender
{
    Task SendAsync(string to, string subject, string body, CancellationToken ct);
}

public sealed class SmtpEmailSender(IOptions<SmtpOptions> options, ILogger<SmtpEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(string to, string subject, string body, CancellationToken ct)
    {
        var smtp = options.Value;
        if (smtp.DryRun)
        {
            logger.LogInformation("Dry run, email not sent. To {To}, subject {Subject}", to, subject);
            return;
        }

        if (string.IsNullOrWhiteSpace(smtp.Host) || string.IsNullOrWhiteSpace(smtp.User) || string.IsNullOrWhiteSpace(smtp.Password))
        {
            throw new EmailConfigurationException("SMTP host, user and password must be configured.");
        }

        using var message = new MailMessage
        {
            From = new MailAddress(smtp.FromAddress ?? smtp.User, smtp.FromName),
            Subject = subject,
            Body = body,
            IsBodyHtml = false
        };
        message.To.Add(to);

        using var client = new SmtpClient(smtp.Host, smtp.Port)
        {
            EnableSsl = smtp.EnableSsl,
            Credentials = new NetworkCredential(smtp.User, smtp.Password)
        };

        try
        {
            await client.SendMailAsync(message, ct);
            logger.LogInformation("Email sent to {To} with subject {Subject}", to, subject);
        }
        catch (SmtpException ex)
        {
            logger.LogError(ex, "SMTP failed for {To} with status {StatusCode}", to, ex.StatusCode);
            throw new EmailDeliveryException("The email could not be delivered by the SMTP server.", ex);
        }
    }
}
