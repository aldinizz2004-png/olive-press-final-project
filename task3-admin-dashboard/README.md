# Olive Press Admin Dashboard

Final project, Task 3: the admin dashboard of the Olive Oil Press Management System. The press administrator manages prices, reviews orders, records the actual olive weight and oil produced, and records payments.

Built with React 19, TypeScript (strict), React Router with protected routes and Bootstrap 5. Every privileged action is also enforced by the API (admin role), the UI guard is not the only protection.

## Run

The API from Task 1 must be running on `http://localhost:5001`.

```bash
cp .env.example .env
npm install
npm run dev      # http://localhost:5174
npm run build
```

Development admin account (seeded by the API): `admin@olivepress.local` / `Admin#2026`.

## Pages

| Route | Page |
| --- | --- |
| `/login` | Admin sign in (customer accounts are refused) |
| `/` | Totals: orders, pending queue, olives processed (kg), oil produced (L), status breakdown, orders waiting for review |
| `/prices` | Set the price per kg in NIS, JOD and USD; live rates with update time and attribution; reference conversion table |
| `/orders` | All orders with search (customer or order number), status and date filters, sorting and paging |
| `/orders/:id` | Accept (confirming quantities), reject with a reason, start pressing, record pressing, complete, record payments, customer details, history |
| `/pressing` | Queue of accepted and processing orders with the pressing record form and live final cost |
| `/customers`, `/customers/:id` | Customer contact details and full order history |

## Rules shown in the UI

- Status flow: Pending, Accepted or Rejected, Processing, Completed. Only the valid next actions are shown.
- Final cost = actual olive weight x the price locked on the order. Changing a price never changes existing orders.
- Payments must be in the order currency and cannot exceed the remaining balance.
- Oil cannot be more than the olive weight.
- The customer gets an email for each status change and payment (sent by the API through the email service).

## Structure

Same layout as the customer app: `components`, `pages`, `hooks`, `services`, `lib`, `types`.
