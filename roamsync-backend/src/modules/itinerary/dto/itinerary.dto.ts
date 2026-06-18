import { IsString, IsNotEmpty, IsMongoId, IsOptional, IsArray } from 'class-validator';
import { z } from 'zod';

// ─── Zod Schema ───────────────────────────────────────────────────────────────

export const ItineraryRequestZodSchema = z.object({
  userId: z.string().min(3).max(100),
  packageId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid packageId'),
  preferences: z.array(z.string()).optional(),
  forceRefresh: z.boolean().optional().default(false),
});

export type ItineraryRequestZodDto = z.infer<typeof ItineraryRequestZodSchema>;

// ─── Class Validator DTO ──────────────────────────────────────────────────────

export class GetItineraryDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsMongoId()
  @IsNotEmpty()
  packageId: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  preferences?: string[];

  @IsOptional()
  forceRefresh?: boolean;
}

export class ItineraryResponseDto {
  userId: string;
  packageId: string;
  itinerary: ItineraryDay[];
  generatedAt: Date;
  source: 'cache' | 'ai_generated';
  cachedUntil?: Date;
}

export interface ItineraryDay {
  day: number;
  title: string;
  activities: Activity[];
  meals: string[];
  accommodation: string;
}

export interface Activity {
  time: string;
  name: string;
  description: string;
  duration: string;
}
