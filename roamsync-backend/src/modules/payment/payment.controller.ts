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
import { PaymentService } from './payment.service';
import { PaymentWebhookDto, PaymentWebhookResponseDto } from './dto/payment-webhook.dto';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PaymentWebhookZodSchema } from './dto/payment-webhook.dto';

@Controller('api/v1/payments')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  /**
   * POST /api/v1/payments/webhook
   *
   * Receives downstream payment gateway webhook notifications.
   * Fully idempotent — duplicate webhookIds are safely deduplicated via:
   *   1. Redis fast-path cache check
   *   2. MongoDB unique index constraint
   *   3. Atomic session transaction for booking status update
   *
   * Out-of-order delivery is handled: if FAILED arrives after CONFIRMED,
   * the duplicate detection layer prevents double-processing.
   */
  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(PaymentWebhookZodSchema))
  async processWebhook(
    @Body() dto: PaymentWebhookDto,
  ): Promise<PaymentWebhookResponseDto> {
    this.logger.log(
      `Inbound webhook: id=${dto.webhookId} booking=${dto.bookingId} status=${dto.status}`,
    );
    return this.paymentService.processWebhook(dto);
  }

  /**
   * GET /api/v1/payments/webhook/:webhookId
   * Retrieve a processed webhook record by its event ID.
   */
  @Get('webhook/:webhookId')
  @HttpCode(HttpStatus.OK)
  async getWebhook(@Param('webhookId') webhookId: string) {
    return this.paymentService.getWebhookByEventId(webhookId);
  }
}
