import {
  TravelPackage,
  CreateBookingRequest,
  BookingResponse,
  PaymentWebhookRequest,
  PaymentWebhookResponse,
  GetItineraryRequest,
  ItineraryResponse,
  ApiEnvelope,
} from '@/types';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

// ─── Core fetch wrapper ───────────────────────────────────────────────────────
async function fetchAPI<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const json = await res.json().catch(() => ({ success: false, message: 'No response body' }));

  if (!res.ok) {
    // Backend returns { statusCode, message, errors? }
    const msg = json?.message || json?.error || `HTTP ${res.status}`;
    throw new Error(Array.isArray(msg) ? msg.join(', ') : msg);
  }

  // Backend wraps all responses in { success, data, timestamp }
  const envelope = json as ApiEnvelope<T>;
  return envelope.data;
}

// ─── API Client ───────────────────────────────────────────────────────────────
export const api = {

  // ── Module 1: Flash Booking ──────────────────────────────────────────────

  /**
   * Seed a travel package (admin use from the UI for demo purposes)
   */
  seedPackage: (data: Partial<TravelPackage>) =>
    fetchAPI<TravelPackage>('/api/v1/bookings/seed-package', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /**
   * Get a single package by ID
   * GET /api/v1/bookings/packages/:id
   */
  getPackage: (id: string) =>
    fetchAPI<TravelPackage>(`/api/v1/bookings/packages/${id}`),

  /**
   * Create a booking (idempotent via idempotencyKey)
   * POST /api/v1/bookings
   */
  createBooking: (payload: CreateBookingRequest) =>
    fetchAPI<BookingResponse>('/api/v1/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /**
   * Get booking by ID
   * GET /api/v1/bookings/:id
   */
  getBooking: (id: string) =>
    fetchAPI<BookingResponse>(`/api/v1/bookings/${id}`),

  // ── Module 2: Payment Webhook ────────────────────────────────────────────

  /**
   * POST /api/v1/payments/webhook
   * Idempotent — same webhookId always returns same result
   */
  processWebhook: (payload: PaymentWebhookRequest) =>
    fetchAPI<PaymentWebhookResponse>('/api/v1/payments/webhook', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  /**
   * GET /api/v1/payments/webhook/:webhookId
   */
  getWebhook: (webhookId: string) =>
    fetchAPI<any>(`/api/v1/payments/webhook/${webhookId}`),

  // ── Module 3: AI Itinerary ───────────────────────────────────────────────

  /**
   * GET /api/v1/itinerary?userId=&packageId=&preferences=&forceRefresh=
   * Cached in Redis — repeated requests with same userId+packageId return instantly
   */
  getItinerary: (params: GetItineraryRequest) => {
    const qs = new URLSearchParams({
      userId: params.userId,
      packageId: params.packageId,
      ...(params.forceRefresh ? { forceRefresh: 'true' } : {}),
    });
    if (params.preferences?.length) {
      params.preferences.forEach((p) => qs.append('preferences', p));
    }
    return fetchAPI<ItineraryResponse>(`/api/v1/itinerary?${qs.toString()}`);
  },

  /**
   * DELETE /api/v1/itinerary/cache/:userId/:packageId
   */
  invalidateItineraryCache: (userId: string, packageId: string) =>
    fetchAPI<{ message: string }>(`/api/v1/itinerary/cache/${userId}/${packageId}`, {
      method: 'DELETE',
    }),
};
