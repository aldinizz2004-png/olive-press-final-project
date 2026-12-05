using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Options;
using OlivePress.EmailService.Options;
using OlivePress.EmailService.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.Configure<SmtpOptions>(builder.Configuration.GetSection(SmtpOptions.SectionName));
builder.Services.Configure<InternalApiOptions>(builder.Configuration.GetSection(InternalApiOptions.SectionName));
builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
builder.Services.AddControllers();
builder.Services.AddProblemDetails();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();

app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/api/email"))
    {
        var expected = context.RequestServices.GetRequiredService<IOptions<InternalApiOptions>>().Value.ApiKey;
        var provided = context.Request.Headers["X-Internal-Api-Key"].ToString();
        var valid = expected.Length > 0 && CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(provided), Encoding.UTF8.GetBytes(expected));
        if (!valid)
        {
            context.Response.StatusCode = StatusCodes.Status401Unauthorized;
            return;
        }
    }

    await next();
});

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapControllers();

app.Run();
