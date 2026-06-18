import {
  IsString,
  IsNotEmpty,
  IsMongoId,
  IsOptional,
  IsObject,
  Length,
} from 'class-validator';
import { z } from 'zod';

// ─── Zod Schemas (compile-time + runtime boundary validation) ─────────────────

export const CreateBookingZodSchema = z.object({
  packageId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid MongoDB ObjectId'),
  userId: z.string().min(3).max(100),
  idempotencyKey: z.string().uuid('Must be a valid UUID v4'),
  metadata: z.record(z.unknown()).optional(),
});

export type CreateBookingZodDto = z.infer<typeof CreateBookingZodSchema>;

// ─── Class Validator DTO (for NestJS pipe integration) ────────────────────────

export class CreateBookingDto {
  @IsMongoId()
  @IsNotEmpty()
  packageId: string;

  @IsString()
  @IsNotEmpty()
  @Length(3, 100)
  userId: string;

  /**
   * Client-supplied UUID v4 for idempotency.
   * Same key = same request; will return existing result instead of double-booking.
   */
  @IsString()
  @IsNotEmpty()
  idempotencyKey: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

export class BookingResponseDto {
  bookingId: string;
  packageId: string;
  userId: string;
  status: string;
  priceAtBooking: number;
  idempotencyKey: string;
  createdAt: Date;
  isIdempotentReplay: boolean;
}
