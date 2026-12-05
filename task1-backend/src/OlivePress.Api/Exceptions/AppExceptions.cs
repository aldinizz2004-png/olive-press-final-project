namespace OlivePress.Api.Exceptions;

public abstract class AppException(int statusCode, string title, string message) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
    public string Title { get; } = title;
}

public sealed class NotFoundException(string message) : AppException(404, "Not found", message);

public sealed class ConflictException(string message) : AppException(409, "Conflict", message);

public sealed class UnauthorizedException(string message) : AppException(401, "Unauthorized", message);

public sealed class ExternalServiceException(string message) : AppException(503, "Service unavailable", message);

public sealed class BadRequestException(string field, string message) : AppException(400, "Validation failed", message)
{
    public string Field { get; } = field;
}
