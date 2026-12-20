# Eventful API

A TypeScript REST API for event creation, ticketing and attendance. Creators publish paid events; eventees buy tickets through Paystack, receive a QR code, and are checked in at the gate with a single-use scan.

**Live:** https://eventful-api-4oxm.onrender.com
**Health check:** https://eventful-api-4oxm.onrender.com/health

Built as the AltSchool Africa third semester project examination.

---

## Features

| Feature                       | How it works                                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authentication with roles** | JWT auth with two roles, `creator` and `eventee`. Role is set at registration and carried in the token; route access is enforced by middleware.   |
| **Payments**                  | Paystack integration. A pending payment record is written before the gateway is called, then reconciled on verification.                          |
| **QR codes**                  | Each paid ticket carries a UUID token, returned as a scannable base64 PNG. Verification is single-use — a scanned ticket cannot be scanned again. |
| **Reminders**                 | Set by both parties. Creators define offsets on the event; eventees add their own on top. A cron job dispatches anything due.                     |
| **Analytics**                 | Per-event and all-events figures for creators: tickets sold, attendance, attendance rate and revenue.                                             |
| **Shareability**              | Pre-built share links for X, Facebook, WhatsApp and LinkedIn, with both the URL and the text safely encoded.                                      |

## Engineering practices

| Practice          | Implementation                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| **TypeScript**    | Strict mode throughout. Typed Mongoose interfaces, a declaration-merged `Request.user`, and typed service boundaries. |
| **Caching**       | `node-cache` with a 60 second TTL on the two endpoints that warrant it, with explicit invalidation on write.          |
| **Rate limiting** | `express-rate-limit`, 100 requests per IP per 15 minutes, mounted ahead of body parsing.                              |
| **Testing**       | Unit tests for services, integration tests for routes. See [Testing](#testing).                                       |
| **Documentation** | Swagger UI at `/api-docs`.                                                                                            |

---

## Tech stack

Node.js · TypeScript · Express · MongoDB (Mongoose) · Paystack · JWT · node-cron · node-cache · Jest

---

## Getting started

git clone <https://github.com/Femolala64/eventful-api.git>

### Prerequisites

- Node.js 18 or later (the API uses the built-in `fetch`)
- A MongoDB database — local or Atlas
- A Paystack account for a test secret key

### Install

```bash
git clone <your-repo-url>
cd eventful
npm install
```

### Environment

Create a `.env` file in the project root:

```env
PORT=3000
MONGODBSTRINGURI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
PAYSTACK_SECRET_KEY=sk_test_your_paystack_test_key
APP_BASE_URL=http://localhost:3000
```

| Variable              | Purpose                                                    |
| --------------------- | ---------------------------------------------------------- |
| `PORT`                | Port the server binds to. Defaults to 3000.                |
| `MONGODBSTRINGURI`    | MongoDB connection string.                                 |
| `JWT_SECRET`          | Signing secret for access tokens.                          |
| `PAYSTACK_SECRET_KEY` | Paystack **secret** key (`sk_test_…`), not the public key. |
| `APP_BASE_URL`        | Base URL used to build share links.                        |

### Run

```bash
npm run dev      # development, with reload
npm run build    # type-check and compile to dist/
npm start        # run the compiled build
```

The server logs its port and confirms the database connection on startup.

---

## API reference

Interactive documentation is served at `/api-docs`.

All protected routes expect an `Authorization: Bearer <token>` header.

### Auth

| Method | Endpoint                | Access | Description                                          |
| ------ | ----------------------- | ------ | ---------------------------------------------------- |
| POST   | `/api/v1/auth/register` | Public | Register as `creator` or `eventee`. Returns a token. |
| POST   | `/api/v1/auth/login`    | Public | Log in. Returns a token.                             |

### Events

| Method | Endpoint             | Access        | Description                             |
| ------ | -------------------- | ------------- | --------------------------------------- |
| POST   | `/api/v1/events`     | Creator       | Create an event.                        |
| GET    | `/api/v1/events`     | Authenticated | List all events, soonest first. Cached. |
| GET    | `/api/v1/events/my`  | Creator       | Events belonging to the caller.         |
| GET    | `/api/v1/events/:id` | Authenticated | A single event.                         |

### Payments

| Method | Endpoint                             | Access  | Description                                                       |
| ------ | ------------------------------------ | ------- | ----------------------------------------------------------------- |
| POST   | `/api/v1/payments/initialize`        | Eventee | Start a payment. Returns a Paystack checkout URL and a reference. |
| GET    | `/api/v1/payments/verify/:reference` | Public  | Verify a payment and issue a ticket.                              |

### Tickets

| Method | Endpoint                 | Access  | Description                              |
| ------ | ------------------------ | ------- | ---------------------------------------- |
| POST   | `/api/v1/tickets/verify` | Creator | Scan a QR token at the gate. Single use. |
| GET    | `/api/v1/tickets/my`     | Eventee | Tickets belonging to the caller.         |

### Reminders

| Method | Endpoint                | Access        | Description                                                |
| ------ | ----------------------- | ------------- | ---------------------------------------------------------- |
| POST   | `/api/v1/reminders`     | Eventee       | Set a reminder for an event the caller holds a ticket for. |
| GET    | `/api/v1/reminders/my`  | Authenticated | Reminders belonging to the caller.                         |
| DELETE | `/api/v1/reminders/:id` | Authenticated | Delete one of the caller's own reminders.                  |

### Analytics

| Method | Endpoint                     | Access  | Description                               |
| ------ | ---------------------------- | ------- | ----------------------------------------- |
| GET    | `/api/v1/analytics/summary`  | Creator | Totals across all of the caller's events. |
| GET    | `/api/v1/analytics/:eventId` | Creator | Figures for one event. Cached.            |

### Sharing

| Method | Endpoint                 | Access | Description               |
| ------ | ------------------------ | ------ | ------------------------- |
| GET    | `/api/v1/share/:eventId` | Public | Share links for an event. |

---

## Payment flow

1. An eventee calls `POST /api/v1/payments/initialize` with an `eventId`.
2. A `Payment` record is created with status `pending` **before** Paystack is contacted, so a failure mid-flight still leaves a record to reconcile against.
3. The API returns Paystack's `authorizationUrl`. The eventee completes checkout there.
4. `GET /api/v1/payments/verify/:reference` confirms the transaction with Paystack, checks the amount matches, marks the payment `success`, and issues a `Ticket` with a QR token.
5. At the gate, the creator calls `POST /api/v1/tickets/verify` with the token. The ticket is stamped `scannedAt` and cannot be used again.

---

## Design decisions

**The verify endpoint is public.** Paystack redirects the user's browser back after checkout, and a browser redirect carries no `Authorization` header. A protected verify route would break the standard flow. The reference is a UUID, so it is not guessable, and the endpoint reveals nothing beyond the caller's own transaction.

**Verification is idempotent.** Paystack returns the user to the callback URL, and people refresh pages. Calling verify a second time returns the existing payment and ticket rather than issuing a duplicate.

**Amounts are stored in naira, Paystack works in kobo.** The service multiplies on the way out and the controller compares `data.amount` against `payment.amount * 100` on the way back.

**Reminder dispatch is condition-based, not clock-based.** The job asks for anything with `sendAt` in the past and `sent: false`, rather than firing at a fixed time. On a host that sleeps when idle, a missed tick is picked up on the next pass instead of being lost.

**The cache sits behind authorization, never in front of it.** The analytics cache key contains only the event id, so the ownership check runs on every request before the cache is consulted. Caching ahead of that check would serve one creator's figures to another.

**Only two endpoints are cached.** A cache earns its place where reads are frequent, identical across callers, and expensive to produce. `GET /events` is the same for everyone and hit constantly; event analytics costs three database round trips including an aggregation. Per-user endpoints would need the user id in the key and serve one person each, which is complexity without benefit. Nothing that decides money is cached.

---

## Testing

```bash
npm test
```

Unit tests cover the service layer in isolation; integration tests exercise the routes end to end against the Express app, which is why `app.ts` and `server.ts` are separate files — the app can be imported without binding a port.

---

## Project structure

```
src/
├── config/        database connection
├── controllers/   request handling and validation
├── jobs/          scheduled reminder dispatch
├── middleware/    authentication and role guards
├── models/        Mongoose schemas and interfaces
├── routes/        route definitions
├── services/      Paystack, QR and reminder logic
├── types/         Express type augmentation
├── utils/         tokens and cache
├── app.ts         Express app, middleware, route mounts
└── server.ts      database connection, cron start, listener
```

---

## Deployment

Deployed on Render.

| Setting       | Value                          |
| ------------- | ------------------------------ |
| Build command | `npm install && npm run build` |
| Start command | `npm start`                    |

All environment variables listed above must be set in the Render dashboard. MongoDB Atlas network access must allow Render's IPs.

---

## Author

Built by David Aremu for the AltSchool Africa backend engineering programme, third semester project examination.
