# Olive Press Customer App

Final project, Task 2: the customer portal of the Olive Oil Press Management System. Customers register, see the pressing price in NIS, JOD and USD with live exchange rates, submit pressing orders and follow them until the oil is ready.

Built with React 19, TypeScript (strict), React Router and Bootstrap 5. It talks only to the main Olive Press API, never to the email service.

## Run

The API from Task 1 must be running on `http://localhost:5001`.

```bash
cp .env.example .env
npm install
npm run dev      # http://localhost:5173
npm run build    # type check + production build
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5001` | Main Olive Press API |

## Pages

| Route | Access | Page |
| --- | --- | --- |
| `/` | Public | Press information, pressing steps, price per kg with a currency switch, live rates with attribution |
| `/register`, `/login` | Public | Account creation and JWT sign in |
| `/dashboard` | Customer | Order history with status filter, counters, auto refresh |
| `/orders/new` | Customer | Order form with live estimated cost |
| `/orders/:id` | Owner | Status progress, requested vs actual quantities, locked price and rate, final cost, payments, history |

## Structure

```
src/
  components/   reusable UI (layout, tables, badges, price board, rates panel, progress)
  pages/        one component per route
  hooks/        useAsync (loading, error, abort, refresh), useAuth (context), useToast
  services/     http client with JWT and error mapping, session storage, API services
  lib/          type guards for API responses, formatting, form validation
  types/        DTO types that match the API
```

## Notes

- Every API response is checked with a type guard before use.
- A 401 response clears the session and sends the user to sign in. Protected routes redirect when there is no session.
- Admin accounts cannot sign in to this app.
- Expected oil is labeled as an estimate. Actual quantities appear after the press records them.
- Orders show the price and exchange rate locked at creation, so totals never change later.
