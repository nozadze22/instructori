import type { RedisClient } from "./redis.js";
import { logEvent } from "../observability/logger.js";

export type RateLimitResult =
  | { allowed: true; remaining: number }
  | { allowed: false; retryAfterSec: number };

export async function checkRateLimit(options: {
  redis: RedisClient | null;
  key: string;
  limit: number;
  windowSec: number;
}): Promise<RateLimitResult> {
  const { redis, key, limit, windowSec } = options;
  if (!redis) {
    return { allowed: true, remaining: limit };
  }

  try {
    const count = await redis.incrWithExpire(key, windowSec);
    if (count > limit) {
      return { allowed: false, retryAfterSec: windowSec };
    }
    return { allowed: true, remaining: Math.max(0, limit - count) };
  } catch (err) {
    logEvent("warn", "rate_limit.redis_failed", {
      detail: err instanceof Error ? err.message : "unknown",
    });
    return { allowed: true, remaining: limit };
  }
}