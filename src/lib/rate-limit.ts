interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  limit?: number;
  windowMs?: number;
  now?: number;
  namespace?: string;
}

const DEFAULT_WINDOW_MS = 60_000;
const MAX_ENTRIES = 10_000;
const CLEANUP_INTERVAL_MS = 120_000;

function getDefaultLimit(): number {
  const configured = Number(process.env.RATE_LIMIT_PER_MINUTE);
  if (Number.isFinite(configured) && configured >= 1) {
    return Math.floor(configured);
  }
  return 20;
}

// Catatan: penghitung disimpan in-memory per instance server,
// sehingga tidak berbagi lintas instance serverless.
const store = new Map<string, RateLimitEntry>();
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function pruneExpired(now: number): void {
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

function ensureCleanupTimer(): void {
  if (cleanupTimer !== null) return;
  cleanupTimer = setInterval(() => {
    pruneExpired(Date.now());
  }, CLEANUP_INTERVAL_MS);
  if (typeof cleanupTimer.unref === "function") {
    cleanupTimer.unref();
  }
}

export function getClientIp(requestHeaders: Headers): string {
  const vercelForwarded = requestHeaders.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = requestHeaders.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const forwardedFor = requestHeaders.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

export function checkRateLimit(
  ip: string,
  options: RateLimitOptions = {}
): RateLimitResult {
  const limit = options.limit ?? getDefaultLimit();
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const now = options.now ?? Date.now();
  const rawKey = ip && ip.trim() ? ip.trim() : "unknown";
  const key = options.namespace ? `${options.namespace}:${rawKey}` : rawKey;

  ensureCleanupTimer();

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    if (store.size >= MAX_ENTRIES) {
      pruneExpired(now);
      if (store.size >= MAX_ENTRIES) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) {
          store.delete(oldestKey);
        }
      }
    }

    store.set(key, {
      count: 1,
      resetAt: now + windowMs,
    });

    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= limit) {
    const retryAfterMs = Math.max(1_000, existing.resetAt - now);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1_000),
    };
  }

  existing.count += 1;
  store.set(key, existing);

  return {
    allowed: true,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore(): void {
  store.clear();
}
