using Microsoft.EntityFrameworkCore;
using OlivePress.Api.Data;
using OlivePress.Api.Domain;
using OlivePress.Api.Dtos;
using OlivePress.Api.Exceptions;

namespace OlivePress.Api.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct);
    Task<UserDto> GetProfileAsync(int userId, CancellationToken ct);
}

public sealed class AuthService(AppDbContext db, ITokenService tokens, ILogger<AuthService> logger) : IAuthService
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(u => u.Email == email, ct))
        {
            throw new ConflictException("An account with this email already exists.");
        }

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            Phone = string.IsNullOrWhiteSpace(request.Phone) ? null : request.Phone.Trim(),
            PasswordHash = PasswordHasher.Hash(request.Password),
            Role = UserRole.Customer,
            CreatedAtUtc = DateTime.UtcNow
        };
        db.Users.Add(user);
        await db.SaveChangesAsync(ct);
        logger.LogInformation("Customer {UserId} registered", user.Id);
        return ToResponse(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == email, ct);
        if (user is null || !PasswordHasher.Verify(request.Password, user.PasswordHash))
        {
            logger.LogWarning("Failed login attempt for {Email}", email);
            throw new UnauthorizedException("Invalid email or password.");
        }

        return ToResponse(user);
    }

    public async Task<UserDto> GetProfileAsync(int userId, CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new UnauthorizedException("This account no longer exists.");
        return user.ToDto();
    }

    private AuthResponse ToResponse(User user)
    {
        var token = tokens.Create(user);
        return new AuthResponse(token.Token, token.ExpiresAtUtc, user.ToDto());
    }
}
