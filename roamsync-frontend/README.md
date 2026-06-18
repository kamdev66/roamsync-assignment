# RoamSync — Frontend (Next.js)

Lightning-Deal Travel Booking Engine · Technical Assessment by Kamdev Kumar

---

## Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript (strict)
- **Styling:** Pure CSS custom properties — zero UI library dependencies
- **State:** React `useState` / `useEffect`
- **API:** Typed `fetch` wrapper in `lib/api.ts`

---

## Project Structure

```
roamsync-frontend/
├── app/
│   ├── layout.tsx          # Root layout + Navbar + ToastProvider
│   ├── globals.css         # Design tokens + utility classes
│   ├── page.tsx            # Home — Package listing
│   ├── booking/page.tsx    # Module 1: Flash Allotment Booking
│   ├── webhook/page.tsx    # Module 2: Idempotent Payment Webhook Tester
│   └── itinerary/page.tsx  # Module 3: AI Itinerary Generator
├── components/
│   ├── Navbar.tsx
│   ├── PackageCard.tsx
│   └── ToastProvider.tsx
├── lib/
│   ├── api.ts              # Typed API client
│   └── idempotency.ts      # Idempotency key generator
├── types/
│   └── index.ts            # Shared TypeScript interfaces
├── .env.local.example
├── prompts_log.md          # All AI prompts used (required)
└── README.md
```

---

## Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Edit NEXT_PUBLIC_API_URL to point to your NestJS backend

# 3. Start dev server
npm run dev

# App runs at http://localhost:3000
```

---

## Pages

| Route | Module | Description |
|-------|--------|-------------|
| `/` | — | Package listing with real-time slot counts |
| `/booking` | Module 1 | Flash booking form with idempotency key |
| `/webhook` | Module 2 | Payment webhook tester + duplicate detection log |
| `/itinerary` | Module 3 | AI itinerary generator with cache hit indicator |

---

## Key Frontend Decisions

### Idempotency Keys
Generated client-side via `lib/idempotency.ts` using timestamp + random suffix. Displayed read-only on the booking form so users/testers can verify the key used. The webhook page allows intentional key reuse to test duplicate-blocking behaviour.

### Module Isolation
Each route (booking / webhook / itinerary) maps 1:1 to a backend module. No shared state between them — each page manages its own local state to mirror real-world micro-frontend boundaries.

### No UI Libraries
All components use plain CSS custom properties. This keeps the bundle lean and demonstrates native CSS proficiency — critical for a high-throughput frontend.

### Cache Indicator (Module 3)
The itinerary response includes a `cached: boolean` flag from the backend. The frontend surfaces this as a gold "Served from Redis cache" vs green "Fresh AI-generated" badge, making cache behaviour immediately visible during testing.

### API Error Handling
All `fetch` calls in `lib/api.ts` throw errors with the backend's message. Pages catch these and surface them inline (never as uncaught promise rejections).
