using System.Security.Claims;
using OlivePress.Api.Domain;
using OlivePress.Api.Exceptions;

namespace OlivePress.Api.Controllers;

public static class UserContext
{
    public static int GetUserId(this ClaimsPrincipal user) =>
        int.TryParse(user.FindFirst("sub")?.Value, out var id)
            ? id
            : throw new UnauthorizedException("The access token does not identify a user.");

    public static bool IsAdmin(this ClaimsPrincipal user) => user.IsInRole(nameof(UserRole.Admin));
}
