/**
 * Fixed-window in-memory rate limiter. Best-effort only: each serverless
 * instance keeps its own counters, so this blunts bursts but is not a hard
 * global limit. Swap the store for Upstash/Redis if strict limits are needed.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()) {
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterMs: 0 };
  }
  b.count += 1;
  if (b.count > limit) return { ok: false, remaining: 0, retryAfterMs: b.resetAt - now };
  return { ok: true, remaining: limit - b.count, retryAfterMs: 0 };
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
