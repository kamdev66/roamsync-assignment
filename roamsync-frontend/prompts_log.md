# prompts_log.md — RoamSync Frontend

Chronological log of all AI prompts used during frontend implementation.

---

## Prompt 1 — Project Bootstrap

```
Act as a Senior Frontend Developer in Next.js. Build the complete frontend for the "RoamSync" Lightning-Deal Travel Booking Engine technical assessment. Stack: Next.js 14 App Router, TypeScript, no external UI libraries. Include:
- Module 1: Flash Allotment Booking UI with idempotency key display
- Module 2: Idempotent Payment Webhook tester with invocation log
- Module 3: AI Itinerary generator with Redis cache indicator
Design: dark theme, electric cyan accent, professional finance/travel aesthetic.
```

---

## Prompt 2 — Type System

```
Define all shared TypeScript interfaces for the RoamSync frontend: TravelPackage, BookingRequest, BookingResponse, PaymentWebhookPayload, ItineraryRequest, ItineraryResponse, ItineraryDay. Make them strict and production-ready.
```

---

## Prompt 3 — API Client

```
Write a typed API client lib (lib/api.ts) for Next.js that wraps all three backend modules (booking, payment webhook, itinerary) using fetch. Handle errors by throwing with the backend error message. Use NEXT_PUBLIC_API_URL env var as base.
```

---

## Prompt 4 — Design System

```
Write a globals.css for a dark, premium travel SaaS dashboard. Use CSS custom properties for all tokens (midnight background, electric cyan accent, coral secondary). Include: card, btn (primary/ghost/coral/sm), input, badge, slot-bar progress, toast, spinner, animate-pulse. No external dependencies.
```

---

## Prompt 5 — Booking Page

```
Build the booking page (app/booking/page.tsx) for Module 1. Features: package selector dropdown with slot counts, traveler name + email fields, auto-generated userId, idempotency key display (read-only), validation before submit, confirmation card on success showing bookingId and remaining slots.
```

---

## Prompt 6 — Webhook Tester

```
Build the webhook tester page (app/webhook/page.tsx) for Module 2. Features: editable payload fields (bookingId, paymentId, amount, status), idempotency key field with regenerate button, "Send New" vs "Retry (Duplicate Test)" buttons, expandable invocation log showing payload sent + response received + latency + duplicate-blocked status.
```

---

## Prompt 7 — Itinerary Page

```
Build the AI Itinerary page (app/itinerary/page.tsx) for Module 3. Features: destination dropdown, trip duration slider (2–14 days), multi-select preference tags, generate button, skeleton loader, result view showing day-by-day itinerary cards with activities + accommodation, Redis cache hit/miss indicator badge.
```
