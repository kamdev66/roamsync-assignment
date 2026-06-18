import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type BookingDocument = Booking & Document;

export enum BookingStatus {
  PENDING = 'PENDING',
  CONFIRMED = 'CONFIRMED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

@Schema({ timestamps: true, collection: 'bookings' })
export class Booking {
  @Prop({ type: Types.ObjectId, ref: 'TravelPackage', required: true, index: true })
  packageId: Types.ObjectId;

  @Prop({ required: true, index: true })
  userId: string;

  @Prop({ required: true, unique: true, index: true })
  idempotencyKey: string;

  @Prop({ required: true, enum: BookingStatus, default: BookingStatus.PENDING })
  status: BookingStatus;

  @Prop({ required: true })
  priceAtBooking: number;

  @Prop({ default: null })
  paymentReference: string;

  @Prop({ default: null })
  failureReason: string;

  @Prop({ default: null })
  confirmedAt: Date;

  @Prop({ type: Object, default: null })
  metadata: Record<string, any>;
}

export const BookingSchema = SchemaFactory.createForClass(Booking);

// Compound indexes for fast queries
BookingSchema.index({ userId: 1, packageId: 1 });
BookingSchema.index({ status: 1, createdAt: -1 });
BookingSchema.index({ idempotencyKey: 1 }, { unique: true });
