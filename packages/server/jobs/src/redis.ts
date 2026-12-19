import { Redis } from 'ioredis';

/**
 * BullMQ requires `maxRetriesPerRequest: null` on any connection it owns
 * (queue producer or worker) — without it, blocking commands used
 * internally by BullMQ throw instead of blocking.
 */
export function createBullMqRedisConnection(): Redis {
  return new Redis(requireEnv('REDIS_ENDPOINT'), {
    maxRetriesPerRequest: null,
  });
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} environment variable is not set`);
  }
  return value;
}
