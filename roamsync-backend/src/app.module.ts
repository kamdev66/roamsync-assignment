import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';

import { appConfig, mongoConfig, redisConfig, aiConfig, idempotencyConfig } from './config/configuration';
import { RedisModule } from './common/redis/redis.module';
import { BookingModule } from './modules/booking/booking.module';
import { PaymentModule } from './modules/payment/payment.module';
import { ItineraryModule } from './modules/itinerary/itinerary.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, mongoConfig, redisConfig, aiConfig, idempotencyConfig],
      envFilePath: ['.env', '.env.example'],
    }),

    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (cfg: ConfigService) => ({
        uri: cfg.get<string>('mongo.uri'),
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        maxPoolSize: 50,
        minPoolSize: 5,
        // No directConnection — works with both standalone and replica set
      }),
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: () => [{ ttl: 60, limit: 200 }],
    }),

    RedisModule,
    BookingModule,
    PaymentModule,
    ItineraryModule,
  ],
})
export class AppModule {}
