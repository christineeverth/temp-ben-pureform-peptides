/**
 * In-memory sliding-window rate limiter.
 * Works well on Vercel because warm instances are reused for subsequent requests.
 * Resets on cold start — acceptable for a low-traffic site.
 */

interface Window {
  timestamps: number[];
}

const store = new Map<string, Window>();

const WINDOW_MS = 60 * 60 * 1000; // 1 hour

function cleanup(entry: Window, now: number): void {
  entry.timestamps = entry.timestamps.filter((t) => now - t < WINDOW_MS);
}

/**
 * Returns true if the key is within the allowed limit, false if rate-limited.
 * @param key  — email address or IP string
 * @param limit — max requests per hour
 */
export function checkRateLimit(key: string, limit: number): boolean {
  const now = Date.now();
  const entry = store.get(key) ?? { timestamps: [] };
  cleanup(entry, now);

  if (entry.timestamps.length >= limit) {
    return false; // blocked
  }

  entry.timestamps.push(now);
  store.set(key, entry);
  return true; // allowed
}

/** Returns seconds until the oldest request in the window expires. */
export function retryAfterSeconds(key: string): number {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.timestamps.length === 0) return 0;
  const oldest = Math.min(...entry.timestamps);
  return Math.ceil((oldest + WINDOW_MS - now) / 1000);
}
