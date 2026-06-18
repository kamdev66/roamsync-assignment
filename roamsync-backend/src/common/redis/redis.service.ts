import { Injectable, OnModuleDestroy, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const redisUrl = this.configService.get<string>('redis.url');

    if (redisUrl) {
      // URL-based connection (e.g. Upstash rediss:// with TLS)
      this.client = new Redis(redisUrl, {
        tls: redisUrl.startsWith('rediss://') ? {} : undefined,
        retryStrategy: (times) => Math.min(times * 100, 3000),
        enableReadyCheck: true,
        maxRetriesPerRequest: 3,
      });
    } else {
      // Fallback: host/port/password config
      const password = this.configService.get<string>('redis.password');
      this.client = new Redis({
        host: this.configService.get<string>('redis.host') ?? 'localhost',
        port: this.configService.get<number>('redis.port') ?? 6379,
        ...(password ? { password } : {}),
        retryStrategy: (times) => Math.min(times * 100, 3000),
        enableReadyCheck: true,
        maxRetriesPerRequest: 3,
      });
    }

    this.client.on('connect', () => this.logger.log('Redis connected'));
    this.client.on('error', (err) => this.logger.error('Redis error', err.message));
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  getClient(): Redis {
    return this.client;
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    if (ttlSeconds) {
      await this.client.setex(key, ttlSeconds, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return (await this.client.exists(key)) === 1;
  }

  async setNX(key: string, value: string, ttlSeconds: number): Promise<boolean> {
    const result = await this.client.set(key, value, 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  }

  async acquireLock(lockKey: string, lockValue: string, ttlMs: number): Promise<boolean> {
    const result = await this.client.set(`lock:${lockKey}`, lockValue, 'PX', ttlMs, 'NX');
    return result === 'OK';
  }

  async releaseLock(lockKey: string, lockValue: string): Promise<boolean> {
    const luaScript = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    const result = await this.client.eval(luaScript, 1, `lock:${lockKey}`, lockValue);
    return result === 1;
  }

  async atomicDecrementInventory(packageId: string): Promise<number> {
    const luaScript = `
      local current = tonumber(redis.call("get", KEYS[1]))
      if current == nil then
        return -2
      end
      if current <= 0 then
        return -1
      end
      return redis.call("decrby", KEYS[1], 1)
    `;
    const result = await this.client.eval(luaScript, 1, `inventory:${packageId}`) as number;
    return result;
  }

  async seedInventory(packageId: string, slots: number, ttlSeconds = 3600): Promise<void> {
    const key = `inventory:${packageId}`;
    await this.client.set(key, slots.toString(), 'EX', ttlSeconds, 'NX');
  }

  async setIdempotencyKey(key: string, response: string, ttlSeconds: number): Promise<void> {
    await this.client.setex(`idempotency:${key}`, ttlSeconds, response);
  }

  async getIdempotencyKey(key: string): Promise<string | null> {
    return this.client.get(`idempotency:${key}`);
  }

  async cacheItinerary(userId: string, packageId: string, itinerary: string, ttlSeconds: number): Promise<void> {
    await this.client.setex(`itinerary:${userId}:${packageId}`, ttlSeconds, itinerary);
  }

  async getCachedItinerary(userId: string, packageId: string): Promise<string | null> {
    return this.client.get(`itinerary:${userId}:${packageId}`);
  }

  async invalidateItinerary(userId: string, packageId: string): Promise<void> {
    await this.client.del(`itinerary:${userId}:${packageId}`);
  }
}
