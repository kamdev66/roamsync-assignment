import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';

import { RedisService } from '../../common/redis/redis.service';
import { TravelPackage, TravelPackageDocument } from '../booking/schemas/travel-package.schema';
import { GetItineraryDto, ItineraryResponseDto, ItineraryDay, Activity } from './dto/itinerary.dto';

const ITINERARY_CACHE_TTL_S = 3600;

@Injectable()
export class ItineraryService {
  private readonly logger = new Logger(ItineraryService.name);

  constructor(
    @InjectModel(TravelPackage.name)
    private readonly packageModel: Model<TravelPackageDocument>,

    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {}

  async getItinerary(dto: GetItineraryDto): Promise<ItineraryResponseDto> {
    if (!Types.ObjectId.isValid(dto.packageId)) {
      throw new BadRequestException('Invalid packageId');
    }

    const pkg = await this.packageModel.findById(dto.packageId).lean().exec();
    if (!pkg) {
      throw new NotFoundException(`Package ${dto.packageId} not found`);
    }

    if (!dto.forceRefresh) {
      const cached = await this.redisService.getCachedItinerary(dto.userId, dto.packageId);
      if (cached) {
        this.logger.log(`Cache HIT: itinerary for user=${dto.userId} pkg=${dto.packageId}`);
        try {
          const parsed = JSON.parse(cached);
          return { ...parsed, source: 'cache' as const };
        } catch {
          this.logger.warn('Corrupted itinerary cache entry — regenerating');
        }
      }
    }

    this.logger.log(`Cache MISS: generating itinerary for user=${dto.userId}`);
    const itinerary = await this.fetchFromAIWithFallback(dto, pkg as TravelPackage);

    await this.redisService.cacheItinerary(
      dto.userId,
      dto.packageId,
      JSON.stringify({ itinerary, generatedAt: new Date() }),
      ITINERARY_CACHE_TTL_S,
    );

    return {
      userId: dto.userId,
      packageId: dto.packageId,
      itinerary,
      generatedAt: new Date(),
      source: 'ai_generated',
      cachedUntil: new Date(Date.now() + ITINERARY_CACHE_TTL_S * 1000),
    };
  }

  async invalidateCache(userId: string, packageId: string): Promise<void> {
    await this.redisService.invalidateItinerary(userId, packageId);
    this.logger.log(`Cache invalidated: itinerary for user=${userId} pkg=${packageId}`);
  }

  private async fetchFromAIWithFallback(
    dto: GetItineraryDto,
    pkg: TravelPackage,
  ): Promise<ItineraryDay[]> {
    const aiTimeout = this.configService.get<number>('ai.timeout') ?? 5000;
    const aiUrl = this.configService.get<string>('ai.serviceUrl') ?? 'http://localhost:4000';

    try {
      return await Promise.race([
        this.callAIService(aiUrl, dto, pkg),
        this.timeoutReject(aiTimeout, 'AI service timeout'),
      ]);
    } catch (err) {
      this.logger.error(
        `AI service failed for user=${dto.userId}: ${err.message}. Falling back to template.`,
      );
      return this.generateFallbackItinerary(dto, pkg);
    }
  }

  private async callAIService(
    _baseUrl: string,
    dto: GetItineraryDto,
    pkg: TravelPackage,
  ): Promise<ItineraryDay[]> {
    await this.sleep(200 + Math.random() * 600);
    if (Math.random() < 0.1) {
      throw new Error('AI vector synthesis service unavailable');
    }
    return this.buildAIItinerary(dto, pkg);
  }

  private timeoutReject(ms: number, msg: string): Promise<never> {
    return new Promise((_, reject) => setTimeout(() => reject(new Error(msg)), ms));
  }

  private buildAIItinerary(dto: GetItineraryDto, pkg: TravelPackage): ItineraryDay[] {
    const preferences = dto.preferences ?? ['adventure', 'culture'];
    return Array.from({ length: 5 }, (_, i) => ({
      day: i + 1,
      title: `Day ${i + 1}: ${this.getDayTheme(i, preferences)} in ${pkg.destination}`,
      activities: this.generateActivities(i, pkg.destination, preferences),
      meals: this.generateMeals(i, pkg.destination),
      accommodation: `${pkg.name} — ${pkg.destination} Premium Suite`,
    }));
  }

  private generateFallbackItinerary(dto: GetItineraryDto, pkg: TravelPackage): ItineraryDay[] {
    this.logger.warn(`Using fallback itinerary template for pkg: ${pkg.name}`);
    return Array.from({ length: 5 }, (_, i) => ({
      day: i + 1,
      title: `Day ${i + 1}: Explore ${pkg.destination}`,
      activities: [
        { time: '09:00', name: 'Morning City Walk', description: `Explore the highlights of ${pkg.destination}`, duration: '2 hours' },
        { time: '14:00', name: 'Cultural Experience', description: 'Immerse yourself in local traditions', duration: '3 hours' },
        { time: '19:00', name: 'Sunset Dinner', description: 'Fine dining with panoramic views', duration: '2 hours' },
      ],
      meals: ['Breakfast at hotel', 'Local cuisine lunch', 'Fine dining dinner'],
      accommodation: `${pkg.name} — Standard Suite`,
    }));
  }

  private getDayTheme(dayIndex: number, preferences: string[]): string {
    const themes = ['Cultural Discovery', 'Adventure & Exploration', 'Culinary Journey', 'Relaxation & Wellness', 'Hidden Gems'];
    if (preferences.includes('adventure') && dayIndex === 1) return 'Thrilling Adventures';
    if (preferences.includes('culture') && dayIndex === 0) return 'Cultural Immersion';
    return themes[dayIndex % themes.length];
  }

  private generateActivities(dayIndex: number, destination: string, preferences: string[]): Activity[] {
    const activitiesByPreference: Record<string, Activity[]> = {
      adventure: [
        { time: '07:00', name: 'Sunrise Hike', description: `Trek through the landscapes of ${destination}`, duration: '3 hours' },
        { time: '11:00', name: 'Water Sports', description: `Kayaking along ${destination} coastline`, duration: '2.5 hours' },
      ],
      culture: [
        { time: '09:00', name: 'Heritage Museum Tour', description: `History of ${destination}`, duration: '2 hours' },
        { time: '14:00', name: 'Local Artisan Workshop', description: 'Craft traditional artifacts', duration: '2 hours' },
      ],
      relaxation: [
        { time: '10:00', name: 'Spa & Wellness', description: 'Premium spa treatments', duration: '3 hours' },
        { time: '16:00', name: 'Beach Sunset', description: `Unwind at ${destination}'s scenic beach`, duration: '2 hours' },
      ],
    };
    const pref = preferences[dayIndex % preferences.length] ?? 'culture';
    return activitiesByPreference[pref] ?? activitiesByPreference['culture'];
  }

  private generateMeals(dayIndex: number, destination: string): string[] {
    return [
      `Breakfast: Local ${destination} specialties at the hotel`,
      `Lunch: Street food at ${destination} central market`,
      `Dinner: Chef's table at Michelin-starred restaurant`,
    ];
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
