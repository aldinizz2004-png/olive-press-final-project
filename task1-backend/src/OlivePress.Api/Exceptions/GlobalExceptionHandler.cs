using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace OlivePress.Api.Exceptions;

public sealed class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> logger) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        ProblemDetails problem;
        switch (exception)
        {
            case BadRequestException bad:
                problem = new ValidationProblemDetails(new Dictionary<string, string[]> { [bad.Field] = new[] { bad.Message } })
                {
                    Status = 400,
                    Title = bad.Title
                };
                break;
            case AppException app:
                if (app.StatusCode >= 500)
                {
                    logger.LogWarning(app, "Dependency problem on {Path}", httpContext.Request.Path);
                }
                problem = new ProblemDetails { Status = app.StatusCode, Title = app.Title, Detail = app.Message };
                break;
            case BadHttpRequestException:
                problem = new ProblemDetails { Status = 400, Title = "Bad request", Detail = "The request could not be read." };
                break;
            default:
                logger.LogError(exception, "Unhandled exception on {Method} {Path}", httpContext.Request.Method, httpContext.Request.Path);
                problem = new ProblemDetails { Status = 500, Title = "Server error", Detail = "An unexpected error occurred." };
                break;
        }

        httpContext.Response.StatusCode = problem.Status ?? 500;
        await httpContext.Response.WriteAsJsonAsync(problem, problem.GetType(), cancellationToken);
        return true;
    }
}
