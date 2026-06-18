import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UsePipes,
  Logger,
} from '@nestjs/common';
import { BookingService } from './booking.service';
import { CreateBookingDto, BookingResponseDto } from './dto/create-booking.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateBookingZodSchema } from './dto/create-booking.dto';

@Controller('api/v1/bookings')
export class BookingController {
  private readonly logger = new Logger(BookingController.name);

  constructor(private readonly bookingService: BookingService) {}

  /**
   * POST /api/v1/bookings
   * Flash-sale booking endpoint. Protected against race conditions via
   * Redis distributed lock + atomic Lua inventory counter.
   * Idempotent: same idempotencyKey always returns same result.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UsePipes(new ZodValidationPipe(CreateBookingZodSchema))
  async createBooking(
    @Body() dto: CreateBookingDto,
  ): Promise<BookingResponseDto> {
    this.logger.log(
      `Booking attempt: user=${dto.userId} package=${dto.packageId} key=${dto.idempotencyKey}`,
    );
    return this.bookingService.createBooking(dto);
  }

  /**
   * GET /api/v1/bookings/:id
   * Retrieve a booking by its MongoDB ID.
   */
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getBooking(@Param('id') id: string) {
    return this.bookingService.getBookingById(id);
  }

  /**
   * GET /api/v1/bookings/packages/:packageId
   * Get package details (including live slot count from Redis).
   */
  @Get('packages/:packageId')
  @HttpCode(HttpStatus.OK)
  async getPackage(@Param('packageId') packageId: string) {
    return this.bookingService.getPackage(packageId);
  }

  /**
   * POST /api/v1/bookings/seed-package
   * Admin: seed a new flash-sale travel package.
   */
  @Post('seed-package')
  @HttpCode(HttpStatus.CREATED)
  async seedPackage(@Body() data: any) {
    return this.bookingService.seedPackage(data);
  }
}
