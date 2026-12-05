# Olive Oil Press Management System

ProGineer Technologies final project. Customers order an olive pressing service; the press records how many olives it received and how much oil they produced, sets the price per kilogram, and records payments. The project is one repository with three parts that run together.

| Folder | Task | What it is | Port |
| --- | --- | --- | --- |
| `task1-backend/src/OlivePress.Api` | Task 1 | Main ASP.NET Core API: JWT auth, roles, prices, live exchange rates, orders, pressing records, payments, database | 5001 |
| `task1-backend/src/OlivePress.EmailService` | Task 1 | Separate ASP.NET Core app that sends emails over SMTP, called only by the main API | 5002 |
| `task2-customer-app` | Task 2 | React + TypeScript customer portal | 5173 |
| `task3-admin-dashboard` | Task 3 | React + TypeScript admin dashboard | 5174 |

```
Customer app (5173) ─┐
                     ├──> Olive Press API (5001) ──> Email Service (5002) ──> SMTP
Admin dashboard (5174)┘          │
                                 ├──> Database (SQLite in development, PostgreSQL or SQL Server)
                                 └──> ExchangeRate-API (cached daily rates)
```

## Requirements

- .NET SDK 10
- Node.js 20 or newer

## Run everything with one command

```bash
npm install          # root tools
npm run setup        # installs both frontends
npm run dev          # starts email service, API, customer app and admin dashboard
```

| Open | URL |
| --- | --- |
| Customer app | http://localhost:5173 |
| Admin dashboard | http://localhost:5174 |
| API docs (Swagger) | http://localhost:5001/swagger |

Development admin account: `admin@olivepress.local` / `Admin#2026`. Customers register from the customer app.

In development the database is a local SQLite file created on first start, and the email service only logs emails (dry run). See `task1-backend/README.md` to send real emails with a Gmail App Password and to use PostgreSQL or Docker.

## Other commands

| Command | Does |
| --- | --- |
| `npm run build` | Builds the .NET solution and both frontends (TypeScript strict check + Vite build) |
| `npm test` | Runs the backend unit and integration tests |
| `npm run dev:api`, `dev:email`, `dev:customer`, `dev:admin` | Starts one part only |

## End-to-end flow

1. A customer registers, sees the price per kg in NIS, JOD or USD with live rates, and submits an order with olive weight, expected oil (estimate) and currency. The price and exchange rate are locked on the order.
2. The admin reviews the order and accepts it (confirming the quantities) or rejects it with a reason.
3. The admin records the actual olive weight and the oil produced. The final cost is the actual weight times the locked price.
4. The admin records payments in the order currency and completes the order.
5. Every new order, status change and payment triggers an email through the email service. The customer follows everything live in the customer app.

## Configuration

No secrets are committed. Development values live in `appsettings.Development.json`; real values go in user-secrets or environment variables (`Jwt__Key`, `Smtp__User`, `Smtp__Password`, `ConnectionStrings__Default`, ...). Both frontends read `VITE_API_BASE_URL` (default `http://localhost:5001`).

Each folder has its own README with details.
