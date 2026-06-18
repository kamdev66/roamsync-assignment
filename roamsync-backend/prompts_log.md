# prompts_log.md — RoamSync AI Prompt Log

## Prompt 1 — Project Scaffold & Architecture Planning

```
Act as a  Senior NestJS Engineer with 10 years of experience. 

I am building a production-ready travel booking engine called RoamSync with these requirements:
- Backend: NestJS (TypeScript)
- Database: MongoDB (native Mongoose driver, NOT Prisma)
- Cache & Distributed Coordination: Redis (ioredis)
- Data validation: Zod (compile-time) + class-validator (runtime)

The system must handle:
1. Flash-sale booking with fixed slot limits (e.g., 25 slots) — ZERO overbooking tolerance
2. Idempotent payment webhook processing — safe against duplicate/out-of-order delivery
3. AI itinerary generation with aggressive Redis caching and fault isolation

Design and generate the full project structure with package.json, tsconfig.json, 
docker-compose.yml (MongoDB replica set + Redis), and .env.example.

Key constraints:
- MongoDB must run as a replica set (required for multi-document transactions)
- Redis must use LRU eviction policy for cache management
- All configs must use @nestjs/config with registerAs namespaces
```

**Purpose:** Establish the full project scaffold, dependency list, and infrastructure config.  
**Output audited:** Verified MongoDB replica set config, Redis maxmemory-policy, all deps present.

---

## Prompt 2 — Redis Service with Distributed Lock & Atomic Lua Scripts

```
Build a RedisService (NestJS injectable) using ioredis with these capabilities:

1. Distributed lock (Redlock-style):
   - acquireLock(key, value, ttlMs): uses SET key value PX ttlMs NX — returns boolean
   - releaseLock(key, value): atomic Lua script — only deletes if we own the lock

2. Atomic inventory decrement via Lua script:
   - atomicDecrementInventory(packageId): checks if counter > 0, decrements, returns new value
   - Returns -1 if sold out, -2 if key missing (needs reseed)
   - Must be a single atomic Lua eval — no race between check and decrement

3. Idempotency key management: setex/get with prefix namespace

4. AI itinerary cache: keyed as itinerary:userId:packageId

The lock release MUST use a Lua script to prevent releasing another worker's lock.
The inventory decrement MUST be a single Lua eval — no two-step check-then-decrement.
```

**Purpose:** Core distributed coordination layer. Lua scripts are the critical piece preventing race conditions.  
**Output audited:** Verified Lua script atomicity, NX flag usage, jitter in retry logic.

---

## Prompt 3 — Booking Service: Flash-Sale Race Condition Prevention

```
Build a NestJS BookingService using Mongoose with this exact flow:

1. Check Redis idempotency cache (return early if duplicate request)
2. Validate package exists and flash sale window is active (compound index query)
3. Seed Redis inventory from MongoDB (SET NX — safe to call multiple times)
4. Acquire distributed Redis lock (with retry + jitter backoff — up to 10 retries, 50ms delay)
5. Atomically decrement Redis inventory via Lua (return -1 = sold out, -2 = key missing)
6. Open MongoDB session.withTransaction():
   a. findOneAndUpdate with { availableSlots: { $gt: 0 } } guard — prevents oversell at DB level
   b. If mongo says 0 slots: compensate Redis counter (incr) and throw ConflictException
   c. Create booking document in same transaction
7. Cache result in Redis idempotency store (24hr TTL)
8. Release lock in finally block — ALWAYS, even on error

Critical requirements:
- Lock must be released in finally — no path should leave lock held
- Redis counter compensation must happen if Mongo transaction fails
- Use jittered backoff on lock retry to prevent thundering herd
- Idempotency key uniqueness enforced at both Redis (fast) and MongoDB unique index levels
```

**Purpose:** The core anti-overbooking logic. Two-layer protection (Redis atomic + Mongo transaction).  
**Output audited:** Verified finally block releases lock, compensation logic for Redis/Mongo drift, retry jitter.

---

## Prompt 4 — Payment Webhook: Three-Layer Idempotency

```
Build a PaymentService for idempotent webhook processing with THREE layers of protection:

Layer 1 — Redis fast-path:
  - Check if webhookId exists in Redis before ANY DB access
  - If found: return duplicate response immediately (zero DB load)

Layer 2 — MongoDB unique index:
  - webhookId field has unique: true on the PaymentWebhook collection
  - Catches cases where Redis TTL expired but webhook was already processed

Layer 3 — Atomic MongoDB session transaction:
  - Webhook insert + booking status update happen atomically
  - On duplicate key error (code 11000): set isDuplicate=true, increment attempt counter
  - Do NOT update booking status if webhook is duplicate

Additional requirements:
- Handle out-of-order delivery: FAILED arriving after CONFIRMED must be deduplicated
- Booking status must only transition forward (PENDING → CONFIRMED or FAILED)
- Cache processed webhookId in Redis after successful processing
- Log processing attempt count for observability
```

**Purpose:** Idempotent webhook processing resilient to gateway retries and out-of-order delivery.  
**Output audited:** Verified three-layer protection, error code 11000 handling, atomic transaction scope.

---

## Prompt 5 — AI Itinerary Service: Caching + Fault Isolation

```
Build an ItineraryService with:

1. Redis cache check first (key: itinerary:userId:packageId, TTL: 1hr)
2. forceRefresh flag to bypass cache
3. External AI service call wrapped in Promise.race([aiCall, timeoutReject(5000)])
4. FAULT ISOLATION: AI crash/timeout must NEVER propagate to caller
   - Catch all errors from AI service
   - Fall back to deterministic template itinerary
   - Log the failure but return 200 with fallback data
5. Cache AI result or fallback result after generation
6. Cache invalidation endpoint for when user updates preferences

The booking flow must be completely decoupled from this module.
A failure in AI itinerary generation must NOT affect booking transaction integrity.
```

**Purpose:** Downstream fault isolation pattern — AI module failures are contained.  
**Output audited:** Verified Promise.race timeout pattern, catch-all error handler, fallback returns 200.

---

## Prompt 6 — Validation, Filters, and Global Middleware

```
Create these cross-cutting concerns for the RoamSync NestJS app:

1. ZodValidationPipe: 
   - Takes a ZodSchema in constructor
   - Uses schema.safeParse() — returns structured field-level errors on failure
   - Throws BadRequestException with { errors: { fieldPath: string[] } }

2. GlobalExceptionFilter (@Catch()):
   - Handles HttpException and unknown Error types
   - Returns: { statusCode, timestamp, path, method, message, errors? }
   - Logs all errors with method + path + status code

3. LoggingInterceptor: logs [METHOD] [PATH] → [STATUS] [ms]

4. TransformInterceptor: wraps all responses in { success: true, data: T, timestamp }

5. main.ts: register ValidationPipe (whitelist, forbidNonWhitelisted, transform: true),
   GlobalExceptionFilter, LoggingInterceptor, TransformInterceptor globally
```

**Purpose:** Consistent request/response boundaries and error surfaces across all endpoints.  
**Output audited:** Verified safeParse usage, field-path formatting, global registration in main.ts.

---

## Prompt 7 — Unit Tests

```
Write Jest unit tests for BookingService and PaymentService covering:

BookingService:
- Happy path: successful booking creation
- Idempotent replay: same key returns cached result without DB call
- Sold out: atomicDecrementInventory returns -1 → ConflictException
- Lock failure: acquireLock returns false → ConflictException
- Package not found: NotFoundException
- Lock always released: verify releaseLock called even when booking fails

PaymentService:
- Happy path: webhook processed, booking updated
- Redis cache hit: returns duplicate=true without DB access
- MongoDB 11000 error: caught and returns isDuplicate=true gracefully
- Booking not found: NotFoundException

Use jest.fn() mocks for all external dependencies. No real DB connections.
```

**Purpose:** Verify critical paths and edge cases in isolation.  
**Output audited:** Verified mock isolation, `finally` block verification, 11000 error handling test.

---

## Prompt 8 — README & Architecture Documentation

```
Write a comprehensive README.md for RoamSync with:
1. Architecture overview (modules, Redis patterns, MongoDB transactions)
2. Setup & run instructions (Docker Compose + manual)
3. All API endpoints with request/response examples
4. Explanation of race condition prevention strategy
5. Explanation of idempotency layers
6. Explanation of AI fault isolation
7. Environment variables reference
```

**Purpose:** Documentation and deployment guide for the submission.

---

*All prompts were reviewed and all generated code was manually audited before inclusion.*
