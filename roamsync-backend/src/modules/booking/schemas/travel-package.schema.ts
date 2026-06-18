import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type TravelPackageDocument = TravelPackage & Document;

@Schema({ timestamps: true, collection: 'travel_packages' })
export class TravelPackage {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, min: 1 })
  totalSlots: number;

  @Prop({ required: true, min: 0 })
  availableSlots: number;

  @Prop({ required: true, min: 0 })
  priceUsd: number;

  @Prop({ required: true })
  destination: string;

  @Prop({ required: true })
  flashSaleStartAt: Date;

  @Prop({ required: true })
  flashSaleEndAt: Date;

  @Prop({ default: true })
  isActive: boolean;

  // Optimistic locking version field for MongoDB transactions
  @Prop({ default: 0 })
  __v: number;
}

export const TravelPackageSchema = SchemaFactory.createForClass(TravelPackage);

// Compound index for fast flash-sale queries
TravelPackageSchema.index({ isActive: 1, flashSaleStartAt: 1, flashSaleEndAt: 1 });
TravelPackageSchema.index({ availableSlots: 1 });
