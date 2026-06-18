import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';

import { RedisService } from '../../common/redis/redis.service';
import { TravelPackage, TravelPackageDocument } from './schemas/travel-package.schema';
import { Booking, BookingDocument, BookingStatus } from './schemas/booking.schema';
import { CreateBookingDto, BookingResponseDto } from './dto/create-booking.dto';

const LOCK_TTL_MS = 5000;
const LOCK_RETRY_DELAY_MS = 50;
const LOCK_MAX_RETRIES = 10;
const INVENTORY_TTL_S = 7200;

@Injectable()
export class BookingService {
  private readonly logger = new Logger(BookingService.name);

  constructor(
    @InjectModel(TravelPackage.name)
    private readonly packageModel: Model<TravelPackageDocument>,

    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,

    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {}

  async createBooking(dto: CreateBookingDto): Promise<BookingResponseDto> {
    // 1. Idempotency check
    const existing = await this.checkIdempotency(dto.idempotencyKey);
    if (existing) {
      this.logger.log(`Idempotent replay for key: ${dto.idempotencyKey}`);
      return { ...existing, isIdempotentReplay: true };
    }

    // 2. Validate package
    const pkg = await this.getActivePackage(dto.packageId);

    // 3. Seed Redis inventory
    await this.redisService.seedInventory(dto.packageId, pkg.availableSlots, INVENTORY_TTL_S);

    // 4. Acquire distributed lock
    const lockValue = uuidv4();
    const lockKey = `booking:${dto.packageId}`;
    const lockAcquired = await this.acquireLockWithRetry(lockKey, lockValue, LOCK_TTL_MS);
    if (!lockAcquired) {
      throw new ConflictException('System is under high load for this package. Please retry.');
    }

    try {
      return await this.processBookingUnderLock(dto, pkg);
    } finally {
      await this.redisService.releaseLock(lockKey, lockValue);
    }
  }

  async getBookingById(bookingId: string): Promise<Record<string, any>> {
    if (!Types.ObjectId.isValid(bookingId)) {
      throw new BadRequestException('Invalid booking ID format');
    }
    const booking = await this.bookingModel
      .findById(bookingId)
      .populate('packageId')
      .lean()
      .exec();
    if (!booking) throw new NotFoundException(`Booking ${bookingId} not found`);
    return booking;
  }

  async getPackage(packageId: string): Promise<TravelPackageDocument> {
    return this.getActivePackage(packageId);
  }

  async seedPackage(data: Partial<TravelPackage>): Promise<TravelPackageDocument> {
    const pkg = new this.packageModel(data);
    return pkg.save();
  }

  private async processBookingUnderLock(
    dto: CreateBookingDto,
    pkg: TravelPackageDocument,
  ): Promise<BookingResponseDto> {

    // 5. Atomically decrement Redis inventory via Lua
    const remainingSlots = await this.redisService.atomicDecrementInventory(dto.packageId);

    if (remainingSlots === -1) {
      throw new ConflictException(`Package "${pkg.name}" is fully booked. No slots remaining.`);
    }

    if (remainingSlots === -2) {
      this.logger.warn(`Redis inventory key missing for ${dto.packageId}, reseeding`);
      await this.redisService.seedInventory(dto.packageId, pkg.availableSlots, INVENTORY_TTL_S);
      const retry = await this.redisService.atomicDecrementInventory(dto.packageId);
      if (retry <= -1) throw new ConflictException(`Package is fully booked.`);
    }

    // 6. Decrement MongoDB slot with optimistic guard (no transaction needed — lock handles concurrency)
    const updatedPkg = await this.packageModel.findOneAndUpdate(
      { _id: pkg._id, availableSlots: { $gt: 0 }, isActive: true },
      { $inc: { availableSlots: -1 } },
      { new: true },
    );

    if (!updatedPkg) {
      // Compensate Redis counter
      await this.redisService.getClient().incr(`inventory:${dto.packageId}`);
      throw new ConflictException(`Package "${pkg.name}" is fully booked (DB verification).`);
    }

    // 7. Create booking document
    let booking: BookingDocument;
    try {
      booking = await this.bookingModel.create({
        packageId: pkg._id,
        userId: dto.userId,
        idempotencyKey: dto.idempotencyKey,
        status: BookingStatus.PENDING,
        priceAtBooking: pkg.priceUsd,
        metadata: dto.metadata || {},
      });
    } catch (err) {
      // Compensate both Redis and MongoDB on booking write failure
      await this.redisService.getClient().incr(`inventory:${dto.packageId}`);
      await this.packageModel.findByIdAndUpdate(pkg._id, { $inc: { availableSlots: 1 } });
      this.logger.error('Booking write failed, compensated inventory', err.stack);
      throw new InternalServerErrorException('Booking failed. Please retry.');
    }

    // 8. Cache in idempotency store
    const response: BookingResponseDto = {
      bookingId: (booking._id as Types.ObjectId).toString(),
      packageId: dto.packageId,
      userId: dto.userId,
      status: booking.status,
      priceAtBooking: booking.priceAtBooking,
      idempotencyKey: dto.idempotencyKey,
      createdAt: (booking as any).createdAt ?? new Date(),
      isIdempotentReplay: false,
    };

    const ttl = this.configService.get<number>('idempotency.ttl') ?? 86400;
    await this.redisService.setIdempotencyKey(dto.idempotencyKey, JSON.stringify(response), ttl);
    this.logger.log(`Booking confirmed: ${response.bookingId} for user ${dto.userId}`);
    return response;
  }

  private async getActivePackage(packageId: string): Promise<TravelPackageDocument> {
    if (!Types.ObjectId.isValid(packageId)) {
      throw new BadRequestException('Invalid package ID format');
    }
    const now = new Date();
    const pkg = await this.packageModel.findOne({
      _id: packageId,
      isActive: true,
      flashSaleStartAt: { $lte: now },
      flashSaleEndAt: { $gte: now },
    }).exec();

    if (!pkg) throw new NotFoundException(`Package ${packageId} not found or flash sale ended`);
    return pkg;
  }

  private async checkIdempotency(key: string): Promise<BookingResponseDto | null> {
    const cached = await this.redisService.getIdempotencyKey(key);
    if (!cached) return null;
    try { return JSON.parse(cached); } catch { return null; }
  }

  private async acquireLockWithRetry(key: string, value: string, ttlMs: number): Promise<boolean> {
    for (let i = 0; i < LOCK_MAX_RETRIES; i++) {
      if (await this.redisService.acquireLock(key, value, ttlMs)) return true;
      await this.sleep(LOCK_RETRY_DELAY_MS + Math.random() * 20);
    }
    return false;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((r) => setTimeout(r, ms));
  }
}
