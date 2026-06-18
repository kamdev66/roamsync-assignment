import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT ?? '3000', 10) || 3000,
}));

export const mongoConfig = registerAs('mongo', () => ({
  uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/roamsync',
}));

export const redisConfig = registerAs('redis', () => ({
  // If REDIS_URL is set, it takes priority (supports rediss:// for Upstash TLS)
  url: process.env.REDIS_URL || undefined,
  // Fallback host/port config (used only when REDIS_URL is not set)
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT ?? '6379', 10) || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  ttl: parseInt(process.env.REDIS_TTL ?? '3600', 10) || 3600,
}));

export const aiConfig = registerAs('ai', () => ({
  serviceUrl: process.env.AI_SERVICE_URL || 'http://localhost:4000',
  timeout: parseInt(process.env.AI_SERVICE_TIMEOUT ?? '5000', 10) || 5000,
}));

export const idempotencyConfig = registerAs('idempotency', () => ({
  ttl: parseInt(process.env.IDEMPOTENCY_TTL ?? '86400', 10) || 86400,
}));
