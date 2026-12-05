using System.ComponentModel.DataAnnotations;
using OlivePress.Api.Domain;

namespace OlivePress.Api.Dtos;

public class RegisterRequest
{
    [Required, StringLength(100, MinimumLength = 2)]
    public string FullName { get; set; } = "";

    [Required, EmailAddress, StringLength(200)]
    public string Email { get; set; } = "";

    [StringLength(30)]
    public string? Phone { get; set; }

    [Required, StringLength(100, MinimumLength = 8)]
    public string Password { get; set; } = "";
}

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required]
    public string Password { get; set; } = "";
}

public record UserDto(int Id, string FullName, string Email, string? Phone, UserRole Role);

public record AuthResponse(string Token, DateTime ExpiresAtUtc, UserDto User);
