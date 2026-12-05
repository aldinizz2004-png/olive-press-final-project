namespace OlivePress.EmailService.Options;

public sealed class SmtpOptions
{
    public const string SectionName = "Smtp";
    public string Host { get; set; } = "smtp.gmail.com";
    public int Port { get; set; } = 587;
    public bool EnableSsl { get; set; } = true;
    public string User { get; set; } = "";
    public string Password { get; set; } = "";
    public string? FromAddress { get; set; }
    public string FromName { get; set; } = "Olive Press";
    public bool DryRun { get; set; }
}

public sealed class InternalApiOptions
{
    public const string SectionName = "InternalApi";
    public string ApiKey { get; set; } = "";
}
