// ─── Travel Package ───────────────────────────────────────────────────────────
export interface TravelPackage {
  _id: string;
  name: string;
  destination: string;
  description: string;
  totalSlots: number;
  availableSlots: number;
  priceUsd: number;
  flashSaleStartAt: string;
  flashSaleEndAt: string;
  isActive: boolean;
  createdAt: string;
}

// ─── Booking ──────────────────────────────────────────────────────────────────
export interface CreateBookingRequest {
  packageId: string;
  userId: string;
  idempotencyKey: string;
  metadata?: Record<string, any>;
}

export interface BookingResponse {
  bookingId: string;
  packageId: string;
  userId: string;
  status: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'CANCELLED';
  priceAtBooking: number;
  idempotencyKey: string;
  createdAt: string;
  isIdempotentReplay: boolean;
}

// ─── Payment Webhook ──────────────────────────────────────────────────────────
export interface PaymentWebhookRequest {
  webhookId: string;
  bookingId: string;
  externalPaymentRef: string;
  status: 'SUCCESS' | 'FAILED' | 'REFUNDED';
  amount: number;
  currency: string;
  rawPayload?: Record<string, any>;
}

export interface PaymentWebhookResponse {
  webhookId: string;
  bookingId: string;
  processed: boolean;
  isDuplicate: boolean;
  message: string;
}

// ─── Itinerary ────────────────────────────────────────────────────────────────
export interface GetItineraryRequest {
  userId: string;
  packageId: string;
  preferences?: string[];
  forceRefresh?: boolean;
}

export interface ItineraryActivity {
  time: string;
  name: string;
  description: string;
  duration: string;
}

export interface ItineraryDay {
  day: number;
  title: string;
  activities: ItineraryActivity[];
  meals: string[];
  accommodation: string;
}

export interface ItineraryResponse {
  userId: string;
  packageId: string;
  itinerary: ItineraryDay[];
  generatedAt: string;
  source: 'cache' | 'ai_generated';
  cachedUntil?: string;
}

// ─── API Envelope ─────────────────────────────────────────────────────────────
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  timestamp: string;
}
