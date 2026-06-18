import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsPositive,
  IsMongoId,
  IsObject,
  IsOptional,
} from 'class-validator';
import { z } from 'zod';

export enum WebhookPaymentStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

// ─── Zod Schema ───────────────────────────────────────────────────────────────

export const PaymentWebhookZodSchema = z.object({
  webhookId: z.string().min(1, 'webhookId is required'),
  bookingId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid bookingId'),
  externalPaymentRef: z.string().min(1),
  status: z.enum(['SUCCESS', 'FAILED', 'REFUNDED']),
  amount: z.number().positive(),
  currency: z.string().length(3),
  rawPayload: z.record(z.unknown()).optional(),
});

export type PaymentWebhookZodDto = z.infer<typeof PaymentWebhookZodSchema>;

// ─── Class Validator DTO ──────────────────────────────────────────────────────

export class PaymentWebhookDto {
  /**
   * Unique identifier for this webhook event from the payment gateway.
   * This is the idempotency key — duplicate webhookIds are silently deduplicated.
   */
  @IsString()
  @IsNotEmpty()
  webhookId: string;

  @IsMongoId()
  @IsNotEmpty()
  bookingId: string;

  @IsString()
  @IsNotEmpty()
  externalPaymentRef: string;

  @IsEnum(WebhookPaymentStatus)
  status: WebhookPaymentStatus;

  @IsNumber()
  @IsPositive()
  amount: number;

  @IsString()
  @IsNotEmpty()
  currency: string;

  @IsOptional()
  @IsObject()
  rawPayload?: Record<string, any>;
}

export class PaymentWebhookResponseDto {
  webhookId: string;
  bookingId: string;
  processed: boolean;
  isDuplicate: boolean;
  message: string;
}
