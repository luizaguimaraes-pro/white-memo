interface RateLimitRecord {
  timestamps: number[];
}

const store = new Map<string, RateLimitRecord>();

const CLEANUP_INTERVAL_MS = 60 * 1000;
let lastCleanup = Date.now();

function cleanupExpired(windowMs: number): void {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  const threshold = now - windowMs;
  for (const [key, record] of store.entries()) {
    record.timestamps = record.timestamps.filter((ts) => ts > threshold);
    if (record.timestamps.length === 0) {
      store.delete(key);
    }
  }
}

export interface RateLimitResult {
  readonly success: boolean;
  readonly remaining: number;
  readonly resetMs: number;
  readonly limit: number;
}

/** Limitador de taxa em janela deslizante (sliding window). */
export function checkRateLimit(
  identifier: string,
  options?: {
    maxRequests?: number;
    windowSeconds?: number;
  },
): RateLimitResult {
  const enabled = process.env.RATE_LIMIT_ENABLED !== 'false';
  const limit = options?.maxRequests ?? Number(process.env.RATE_LIMIT_MAX_REQUESTS || 60);
  const windowSeconds = options?.windowSeconds ?? Number(process.env.RATE_LIMIT_WINDOW_SECONDS || 60);
  const windowMs = windowSeconds * 1000;

  if (!enabled) {
    return {
      success: true,
      remaining: limit,
      resetMs: 0,
      limit,
    };
  }

  cleanupExpired(windowMs);

  const now = Date.now();
  const threshold = now - windowMs;

  let record = store.get(identifier);
  if (!record) {
    record = { timestamps: [] };
    store.set(identifier, record);
  }

  record.timestamps = record.timestamps.filter((ts) => ts > threshold);

  if (record.timestamps.length >= limit) {
    const oldest = record.timestamps[0];
    const resetMs = Math.max(0, oldest + windowMs - now);
    return {
      success: false,
      remaining: 0,
      resetMs,
      limit,
    };
  }

  record.timestamps.push(now);
  const remaining = Math.max(0, limit - record.timestamps.length);
  const resetMs = windowMs;

  return {
    success: true,
    remaining,
    resetMs,
    limit,
  };
}

/** Reseta contador de um identificador ou limpa toda a tabela. */
export function resetRateLimit(identifier?: string): void {
  if (identifier) {
    store.delete(identifier);
  } else {
    store.clear();
  }
}
