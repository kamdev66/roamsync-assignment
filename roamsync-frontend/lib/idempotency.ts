import { v4 as uuidv4 } from 'uuid';

/**
 * Generate a proper UUID v4 idempotency key.
 * Backend validates this with z.string().uuid() so it MUST be a valid UUID.
 */
export function generateIdempotencyKey(): string {
  return uuidv4();
}
