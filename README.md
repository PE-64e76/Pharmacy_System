# Pharmacy Management System

Point of sale, stock and reports for a pharmacy. REST API in Node.js, Express 5 and TypeScript, with an Arabic (RTL) React interface.

## Features

- **Point of sale:** medicines by name or barcode, sold by the box or by the strip, plus fixed-price services such as blood pressure checks.
- **Stock:** counted in strips, so box and strip sales share one stock. Each sale takes stock with an atomic conditional update, so two sales at the same moment cannot oversell. Cancelling an invoice returns its stock once.
- **Needed medicines:** customer requests that disappear once fully collected.
- **Roles:** the admin manages medicines and services, cancels invoices, reads reports and creates cashier accounts. Cashiers sell, look up invoices and handle needed medicines.
- **Auth:** access and refresh JWTs with revocation in Redis, email OTP for account confirmation and password reset, rate-limited auth routes.
- **Reports:** daily revenue, cash / card split and sales per medicine.

## Stack

Backend: Node.js, Express 5, TypeScript, MongoDB (Mongoose), Redis, Zod, Nodemailer.
Frontend: React 19, Vite, Tailwind CSS, TanStack Query, React Hook Form.

```
backend/    REST API
frontend/   React interface
```

## Run it

You need Node.js 22+, MongoDB and Redis.

```bash
cd backend
npm install
cp .env.example .env.development   # then fill it in
npm run start:dev                  # http://localhost:3000
```

```bash
cd frontend
npm install
npm run dev                        # http://localhost:5173
```

Sign up in the interface. The first confirmed account becomes the admin and closes public signup; the admin then adds cashiers from the sidebar.

To serve everything from one address, run `npm run build` in `frontend/` and copy the contents of `frontend/dist` into `backend/public`. The backend then serves the interface on port 3000.

## Tests

```bash
cd backend
npm test
```

The tests need a running MongoDB. They use the `pharmacy_test` database and **drop it** before and after. Set `TEST_DB_URI` to use another server (the database name must end in `_test`).

## API

All routes except `/auth/*` need an `Authorization: Bearer <access token>` header.

| Method | Route | Who |
|---|---|---|
| POST | `/auth/signup` | public, until an admin exists |
| PATCH | `/auth/confirm-email`, `/auth/resend-confirm-email` | public |
| POST | `/auth/login` | public |
| POST / PATCH | `/auth/request-forget-password-code`, `/auth/verify-forget-password-code`, `/auth/reset-forget-password-code` | public |
| GET | `/user` | any account |
| POST | `/user` (create a cashier) | admin |
| POST | `/user/rotate-token` (refresh token), `/user/logout` | any account |
| GET | `/medicine`, `/medicine/:id`, `/medicine/barcode/:barcode` | any account |
| POST / PUT / DELETE | `/medicine`, `/medicine/:id` | admin |
| GET | `/service`, `/service/:id` | any account |
| POST / PUT / DELETE | `/service`, `/service/:id` | admin |
| GET / POST / PUT / DELETE | `/needed-medicine`, `/needed-medicine/:id` | any account |
| POST / GET | `/sale`, `/sale/:id` | any account |
| PUT | `/sale/:id/cancel` | admin |
| GET | `/sale/reports/daily`, `/sale/reports/daily-medicines` | admin |
