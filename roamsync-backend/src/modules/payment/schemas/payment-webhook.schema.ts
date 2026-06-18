import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type PaymentWebhookDocument = PaymentWebhook & Document;

export enum PaymentStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

@Schema({ timestamps: true, collection: 'payment_webhooks' })
export class PaymentWebhook {
  @Prop({ required: true, unique: true, index: true })
  webhookId: string;

  @Prop({ type: Types.ObjectId, ref: 'Booking', required: true, index: true })
  bookingId: Types.ObjectId;

  @Prop({ required: true })
  externalPaymentRef: string;

  @Prop({ required: true, enum: PaymentStatus })
  status: PaymentStatus;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  currency: string;

  @Prop({ default: 1 })
  processingAttempts: number;

  @Prop({ default: false })
  isDuplicate: boolean;

  @Prop({ type: Object, default: {} })
  rawPayload: Record<string, any>;

  @Prop({ default: null })
  processedAt: Date;
}

export const PaymentWebhookSchema = SchemaFactory.createForClass(PaymentWebhook);

PaymentWebhookSchema.index({ webhookId: 1 }, { unique: true });
PaymentWebhookSchema.index({ bookingId: 1 });
PaymentWebhookSchema.index({ externalPaymentRef: 1 });
