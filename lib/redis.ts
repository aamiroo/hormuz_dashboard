import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

// If Redis isn't configured (e.g. local dev with DATA_MODE=mock), fall back to
// an in-memory Map so the rest of the app doesn't need to branch on this.
const memoryStore = new Map<string, { value: unknown; expiresAt: number }>();

const redisClient = url && token ? new Redis({ url, token }) : null;

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (redisClient) {
    try {
      const val = await redisClient.get<T>(key);
      return val ?? null;
    } catch (err) {
      console.error(`[REDIS] cacheGet(${key}) failed:`, err instanceof Error ? err.message : err);
      return null;
    }
  }
  const entry = memoryStore.get(key);
  if (!entry || entry.expiresAt < Date.now()) return null;
  return entry.value as T;
}

export async function cacheSet<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  if (redisClient) {
    try {
      await redisClient.set(key, value, { ex: ttlSeconds });
    } catch (err) {
      console.error(`[REDIS] cacheSet(${key}) failed:`, err instanceof Error ? err.message : err);
    }
    return;
  }
  memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export const isRedisConfigured = Boolean(redisClient);
