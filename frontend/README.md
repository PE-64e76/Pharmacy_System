# Pharmacy Management System — Frontend

Frontend for the [Pharmacy Management System](../README.md), built with:

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · TanStack Query · Axios · React Hook Form + Zod · lucide-react · Recharts

## Getting started

```bash
npm install
cp .env.example .env      # then set VITE_API_URL to your backend's URL (default http://localhost:3000)
npm run dev
```

The app expects the backend to be running (it mounts routes at
`/auth`, `/user`, `/medicine`, `/needed-medicine`, `/service`, `/sale` with no `/api` prefix,
matching this frontend's API layer under `src/api/`).

## Build

```bash
npm run build   # outputs to dist/
npm run preview # preview the production build locally
```

## What's implemented

- **Auth**: login, first-admin signup, cashier accounts created by the admin, email OTP confirmation (+ resend with cooldown), forgot password
  (request code → verify OTP → reset), logout, silent access-token refresh via `/user/rotate-token`.
- **Cashier / POS**: search medicines / needed medicines / services, add to cart, switch a
  strip-split medicine between box/strip units (with live stock validation), adjust quantities,
  remove items, apply a flat discount, add notes, choose Cash/Visa (Cash selected by default),
  and complete the sale in as few clicks as possible.
- **Sales / Invoices**: filterable, paginated invoice list (invoice number, status, date range —
  defaulting to today), invoice detail modal, and cancel-with-stock-restore.
- **Medicines**: searchable, paginated CRUD, including strip-per-box and free-text packaging unit
  (defaults to "علبة" when left blank), soft delete.
- **Needed Medicines**: same CRUD experience, without the active/inactive toggle.
- **Services**: searchable, paginated CRUD with active/inactive state.
- **Reports**: daily summary cards (revenue, average sale, discounts, cash/visa split), a
  top-medicines-by-revenue chart, and medicine/service breakdown tables — always sorted by
  revenue, highest first, exactly as the backend returns them.

The UI is fully RTL, in Arabic, and responsive across desktop/tablet/mobile. All business rules
(strip ↔ box math, stock checks, revenue sorting, packaging-unit fallback) mirror the backend
exactly — see `src/pages/pos/cartHelpers.ts` and `src/lib/utils.ts` for the shared calculations.
