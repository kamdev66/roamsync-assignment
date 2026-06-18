import {
  Controller,
  Get,
  Delete,
  Query,
  Param,
  HttpCode,
  HttpStatus,
  UsePipes,
  Logger,
} from '@nestjs/common';
import { ItineraryService } from './itinerary.service';
import { GetItineraryDto, ItineraryResponseDto } from './dto/itinerary.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ItineraryRequestZodSchema } from './dto/itinerary.dto';

@Controller('api/v1/itinerary')
export class ItineraryController {
  private readonly logger = new Logger(ItineraryController.name);

  constructor(private readonly itineraryService: ItineraryService) {}

  /**
   * GET /api/v1/itinerary?userId=&packageId=&preferences=&forceRefresh=
   *
   * Returns a personalized AI-generated travel itinerary.
   * Response is aggressively cached in Redis (1hr TTL).
   * AI service failures are fully isolated — fallback template returned on crash/timeout.
   */
  @Get()
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(ItineraryRequestZodSchema))
  async getItinerary(
    @Query() dto: GetItineraryDto,
  ): Promise<ItineraryResponseDto> {
    this.logger.log(
      `Itinerary request: user=${dto.userId} pkg=${dto.packageId} forceRefresh=${dto.forceRefresh}`,
    );
    return this.itineraryService.getItinerary(dto);
  }

  /**
   * DELETE /api/v1/itinerary/cache/:userId/:packageId
   * Invalidate a user's cached itinerary (e.g., after preference update).
   */
  @Delete('cache/:userId/:packageId')
  @HttpCode(HttpStatus.OK)
  async invalidateCache(
    @Param('userId') userId: string,
    @Param('packageId') packageId: string,
  ) {
    await this.itineraryService.invalidateCache(userId, packageId);
    return { message: 'Cache invalidated successfully', userId, packageId };
  }
}
