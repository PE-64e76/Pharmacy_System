# Pharmacy Management API

[![Tests](https://github.com/PE-64e76/Pharmacy_System/actions/workflows/tests.yml/badge.svg)](https://github.com/PE-64e76/Pharmacy_System/actions/workflows/tests.yml)

Backend for a pharmacy: medicines, stock, point of sale and daily reports.

**Stack:** Node.js, Express 5, TypeScript, MongoDB (Mongoose), Redis, Zod, JWT, Nodemailer.

## Features

- **Point of sale:** medicines by name or barcode, sold by the box or by the strip, plus fixed-price services such as blood pressure checks.
- **One stock for boxes and strips:** stock is counted in strips, so both kinds of sale draw from the same quantity.
- **Safe sales:** the stock and the invoice are saved in one transaction, so a crash halfway changes neither. Two cashiers selling the last piece at the same moment cannot oversell it, and a checkout resent after a lost connection is saved once (`requestId`).
- **Cancelling:** an admin can cancel an invoice, and its stock is returned exactly once.
- **Needed medicines:** customer requests that disappear once fully collected.
- **Accounts:** the admin adds cashiers, disables an account (which ends its sessions at once) and promotes another admin. The system can never be left without an admin.
- **Auth:** access and refresh JWTs with revocation in Redis, email codes for account confirmation and password reset that stop working after 5 tries, rate-limited auth routes.
- **Reports:** daily revenue, cash / card split and sales per medicine, by Cairo time.


## Project structure

Each request goes through a controller (routing, roles, validation), then a service (business rules), then a repository (database).

```
src/
  modules/      auth, user, medicine, neededMedicine, service, sale
  middleware/   authentication, roles, validation, error handling
  common/       tokens, Redis, email, exceptions, helpers
  DB/           models, repositories, transactions
  config/       environment variables
test/           integration tests against a real MongoDB
```

## Run it

You need Node.js 22+, Redis and MongoDB running as a replica set (see [MongoDB setup](#mongodb-setup)).

```bash
git clone https://github.com/PE-64e76/Pharmacy_System.git
cd Pharmacy_System
npm install
cp .env.example .env.development   # then fill it in
npm run build
npm run start:dev                  # http://localhost:3000
```

The first confirmed account becomes the admin and closes public signup. The admin then creates the cashier accounts with `POST /user`.

For production, put the settings in `.env.production`, then run `npm run build` and start it with `NODE_ENV=production npm start`.

## MongoDB setup

Sales use transactions, and MongoDB only allows them on a replica set. A single server is enough. MongoDB Atlas already is one, so skip this there.

1. In `mongod.cfg` (Windows) or `mongod.conf`, add:

   ```yaml
   replication:
     replSetName: rs0
   ```

2. Restart the MongoDB service.
3. Run this once in `mongosh`. Existing data is kept:

   ```js
   rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })
   ```

The API refuses to start on a server that is not a replica set.

## Tests

```bash
npm test
```

The tests run the compiled API against a real MongoDB replica set, including simultaneous sales, a failure in the middle of a sale and two admins demoting each other. They use the `pharmacy_test` database and **drop it** first. Set `TEST_DB_URI` to use another server (the database name must end in `_test`).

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
| GET | `/user/accounts` | admin |
| PATCH | `/user/accounts/:id` (`role`, `isActive`) | admin |
| POST | `/user/rotate-token` (refresh token), `/user/logout` | any account |
| GET | `/medicine`, `/medicine/:id`, `/medicine/barcode/:barcode` | any account |
| POST / PUT / DELETE | `/medicine`, `/medicine/:id` | admin |
| GET | `/service`, `/service/:id` | any account |
| POST / PUT / DELETE | `/service`, `/service/:id` | admin |
| GET / POST / PUT / DELETE | `/needed-medicine`, `/needed-medicine/:id` | any account |
| POST / GET | `/sale`, `/sale/:id` | any account |
| PUT | `/sale/:id/cancel` | admin |
| GET | `/sale/reports/daily`, `/sale/reports/daily-medicines` | admin |
