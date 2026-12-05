# Olive Press Management API

Backend for the Olive Oil Press Management System. Two ASP.NET Core applications run side by side:

| Process | Port | Job |
| --- | --- | --- |
| `OlivePress.Api` | 5001 | Auth (JWT), users, prices, exchange rates, orders, pressing records, payments, database |
| `OlivePress.EmailService` | 5002 | Sends emails over SMTP. Only the main API calls it, with an internal API key |

## Run locally

Requirements: .NET SDK 10.

```bash
# terminal 1
cd src/OlivePress.EmailService
dotnet run --launch-profile http

# terminal 2
cd src/OlivePress.Api
dotnet run --launch-profile http
```

- Swagger: http://localhost:5001/swagger
- Development admin: `admin@olivepress.local` / `Admin#2026` (from `appsettings.Development.json`, change it for any real use)
- The development database is SQLite (`olive-press.db`), created on first start
- The email service runs in dry-run mode in development: emails are logged, not sent

## Send real emails (Gmail)

Create a Gmail App Password (Google account, Security, 2-Step Verification, App passwords), then:

```bash
cd src/OlivePress.EmailService
dotnet user-secrets set "Smtp:User" "your.address@gmail.com"
dotnet user-secrets set "Smtp:Password" "your-app-password"
dotnet user-secrets set "Smtp:DryRun" "false"
```

## PostgreSQL and migrations

```powershell
cd src/OlivePress.Api
$env:Database__Provider = "Postgres"
$env:ConnectionStrings__Default = "Host=localhost;Database=olivepress;Username=postgres;Password=<password>"
dotnet tool install --global dotnet-ef
dotnet ef migrations add InitialCreate
dotnet run --launch-profile http
```

With migrations present, the API applies them on startup. SQL Server works the same way with `Database__Provider=SqlServer`.

## Docker

```bash
cp .env.example .env    # then fill the values
docker compose up --build
```

This starts PostgreSQL, the email service on 5002 and the API on 5001.

## Tests

```bash
dotnet test
```

Unit tests cover the status workflow, cost calculation, payment status and password hashing. Integration tests run the real API on a temporary SQLite database and check auth, roles, the full order lifecycle, locked prices and payments.

## Main endpoints

| Method | Route | Role |
| --- | --- | --- |
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/auth/me` | Signed in |
| GET | `/api/prices`, `/api/exchange-rates` | Public |
| PUT | `/api/prices/{currency}` | Admin |
| POST | `/api/orders` | Customer |
| GET | `/api/orders?page&pageSize&status&from&to&search&sortBy&sortDir` | Customer (own) or Admin (all) |
| GET | `/api/orders/{id}` | Owner or Admin |
| POST | `/api/orders/{id}/accept`, `/reject`, `/start`, `/complete` | Admin |
| PUT | `/api/orders/{id}/pressing` | Admin |
| POST | `/api/orders/{id}/payments` | Admin |
| GET | `/api/admin/dashboard`, `/api/admin/customers`, `/api/admin/customers/{id}` | Admin |

## Business rules

- Status flow: Pending, then Accepted or Rejected, then Processing, then Completed.
- When an order is created it stores the currency, the price per kg and the exchange rate used. Later price or rate changes do not touch it.
- Estimated cost uses the requested olive weight. Final cost uses the actual weight recorded after pressing.
- Exchange rates come from ExchangeRate-API (open access), are cached for 6 hours, and the last good rates are served if the provider is down. They never overwrite the admin prices.
- Payments must be in the order currency and cannot exceed the remaining balance.
- Emails go out on order creation, every status change and every payment. If the email service is down, the order still succeeds and the failure is logged.
