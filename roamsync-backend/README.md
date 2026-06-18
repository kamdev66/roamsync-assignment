# RoamSync — Lightning-Deal Travel Booking Engine

A production-ready flash-sale travel booking backend built with **NestJS**, **MongoDB** (replica set), and **Redis**.

## Stack
- **Backend:** NestJS (TypeScript)
- **Database:** MongoDB 7 via Mongoose (replica set for transactions)
- **Cache & Locks:** Redis 7 via ioredis
- **Validation:** Zod + class-validator

---

## Quick Start (Docker)

```bash
cp .env.example .env
docker-compose up --build
```

API available at `http://localhost:3000`

## Manual Setup

```bash
npm install
# Start MongoDB replica set + Redis via Docker
docker-compose up mongo1 mongo-init redis -d
cp .env.example .env
npm run start:dev
```

---

## API Endpoints

### Module 1 — Flash Booking
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/bookings` | Create a booking (idempotent) |
| GET | `/api/v1/bookings/:id` | Get booking by ID |
| GET | `/api/v1/bookings/packages/:packageId` | Get package details |
| POST | `/api/v1/bookings/seed-package` | Seed a travel package (admin) |

**POST /api/v1/bookings**
```json
{
  "packageId": "507f1f77bcf86cd799439011",
  "userId": "user_123",
  "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000"
}
```

### Module 2 — Payment Webhooks
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/payments/webhook` | Process payment webhook (idempotent) |
| GET | `/api/v1/payments/webhook/:webhookId` | Get webhook record |

**POST /api/v1/payments/webhook**
```json
{
  "webhookId": "evt_stripe_abc123",
  "bookingId": "507f1f77bcf86cd799439022",
  "externalPaymentRef": "PAY_001",
  "status": "SUCCESS",
  "amount": 4999,
  "currency": "USD"
}
```

### Module 3 — AI Itinerary
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/itinerary?userId=&packageId=` | Get AI itinerary (cached) |
| DELETE | `/api/v1/itinerary/cache/:userId/:packageId` | Invalidate cache |

---

## Architecture

### Race Condition Prevention (Module 1)
1. **Redis Lua atomic decrement** — single eval checks and decrements inventory atomically
2. **Distributed lock** — `SET key value PX 5000 NX` with retry + jitter backoff
3. **MongoDB transaction** — `findOneAndUpdate({ availableSlots: { $gt: 0 } })` as DB-level guard
4. **Compensation** — if Mongo says 0 slots, Redis counter is incremented back

### Idempotency Layers (Module 2)
- **Layer 1:** Redis fast-path — `O(1)` lookup by webhookId, returns instantly
- **Layer 2:** MongoDB unique index on `webhookId` — catches Redis TTL expiry cases
- **Layer 3:** Atomic session transaction — insert + booking update in one transaction; `11000` duplicate key errors caught and handled gracefully

### AI Fault Isolation (Module 3)
- AI call wrapped in `Promise.race([aiCall, timeout(5000)])`
- All errors caught — returns deterministic fallback itinerary
- Booking flow has **zero dependency** on this module

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MONGODB_URI` | `mongodb://localhost:27017/roamsync` | MongoDB connection string |
| `REDIS_HOST` | `localhost` | Redis host |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_TTL` | `3600` | Default cache TTL (seconds) |
| `AI_SERVICE_TIMEOUT` | `5000` | AI service timeout (ms) |
| `IDEMPOTENCY_TTL` | `86400` | Idempotency key TTL (24h) |

---

## Tests

```bash
npm test
npm run test:cov
```
