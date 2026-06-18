import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';

import { RedisService } from '../../common/redis/redis.service';
import { PaymentWebhook, PaymentWebhookDocument, PaymentStatus } from './schemas/payment-webhook.schema';
import { Booking, BookingDocument, BookingStatus } from '../booking/schemas/booking.schema';
import { PaymentWebhookDto, PaymentWebhookResponseDto } from './dto/payment-webhook.dto';

const IDEMPOTENCY_TTL_S = 86400;

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    @InjectModel(PaymentWebhook.name)
    private readonly webhookModel: Model<PaymentWebhookDocument>,
    @InjectModel(Booking.name)
    private readonly bookingModel: Model<BookingDocument>,
    private readonly redisService: RedisService,
  ) {}

  async processWebhook(dto: PaymentWebhookDto): Promise<PaymentWebhookResponseDto> {
    // Layer 1: Redis fast-path
    const redisKey = `webhook:${dto.webhookId}`;
    const cached = await this.redisService.get(redisKey);
    if (cached) {
      this.logger.log(`Duplicate webhook (Redis hit): ${dto.webhookId}`);
      return { webhookId: dto.webhookId, bookingId: dto.bookingId, processed: true, isDuplicate: true, message: 'Already processed' };
    }

    if (!Types.ObjectId.isValid(dto.bookingId)) throw new BadRequestException('Invalid bookingId');

    const booking = await this.bookingModel.findById(dto.bookingId).exec();
    if (!booking) throw new NotFoundException(`Booking ${dto.bookingId} not found`);

    let isDuplicate = false;

    try {
      // Layer 2: MongoDB unique index on webhookId catches duplicates if Redis TTL expired
      await this.webhookModel.create({
        webhookId: dto.webhookId,
        bookingId: new Types.ObjectId(dto.bookingId),
        externalPaymentRef: dto.externalPaymentRef,
        status: dto.status as unknown as PaymentStatus,
        amount: dto.amount,
        currency: dto.currency,
        rawPayload: dto.rawPayload || {},
        processedAt: new Date(),
      });
    } catch (err) {
      if (err.code === 11000) {
        // Layer 3: Duplicate key — increment attempt counter for observability
        isDuplicate = true;
        await this.webhookModel.findOneAndUpdate(
          { webhookId: dto.webhookId },
          { $inc: { processingAttempts: 1 }, $set: { isDuplicate: true } },
        );
      } else {
        this.logger.error(`Webhook insert failed: ${dto.webhookId}`, err.stack);
        throw new InternalServerErrorException('Failed to process webhook.');
      }
    }

    // Only update booking status on first successful processing
    if (!isDuplicate) {
      const newStatus = dto.status === 'SUCCESS' ? BookingStatus.CONFIRMED : BookingStatus.FAILED;
      await this.bookingModel.findByIdAndUpdate(dto.bookingId, {
        $set: {
          status: newStatus,
          paymentReference: dto.externalPaymentRef,
          confirmedAt: dto.status === 'SUCCESS' ? new Date() : null,
          failureReason: dto.status !== 'SUCCESS' ? `Payment ${dto.status}` : null,
        },
      });
      await this.redisService.set(redisKey, 'processed', IDEMPOTENCY_TTL_S);
    }

    this.logger.log(`Webhook ${dto.webhookId}: status=${dto.status} isDuplicate=${isDuplicate}`);
    return {
      webhookId: dto.webhookId,
      bookingId: dto.bookingId,
      processed: true,
      isDuplicate,
      message: isDuplicate ? 'Duplicate webhook — skipped safely' : `Payment ${dto.status} processed`,
    };
  }

  async getWebhookByEventId(webhookId: string): Promise<Record<string, any>> {
    const doc = await this.webhookModel.findOne({ webhookId }).lean().exec();
    if (!doc) throw new NotFoundException(`Webhook ${webhookId} not found`);
    return doc;
  }
}
