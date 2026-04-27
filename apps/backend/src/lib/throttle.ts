interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();

function prune(now: number, hits: number[], windowMs: number): number[] {
  const cutoff = now - windowMs;
  return hits.filter((t) => t > cutoff);
}

/**
 * Returns true if the call is allowed; false if it would exceed `max` in
 * `windowMs`. On allow, records the hit. NOT Redis-backed — single-replica only.
 */
export function tryConsume(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { hits: [] };
  bucket.hits = prune(now, bucket.hits, windowMs);
  if (bucket.hits.length >= max) {
    buckets.set(key, bucket);
    return false;
  }
  bucket.hits.push(now);
  buckets.set(key, bucket);
  return true;
}

export function resetThrottle(key: string): void {
  buckets.delete(key);
}

// Periodic cleanup so the Map doesn't grow forever.
const cleanup = setInterval(
  () => {
    const now = Date.now();
    const STALE_AFTER = 24 * 60 * 60 * 1000;
    for (const [key, bucket] of buckets) {
      const last = bucket.hits[bucket.hits.length - 1] ?? 0;
      if (now - last > STALE_AFTER) buckets.delete(key);
    }
  },
  60 * 60 * 1000,
);
cleanup.unref?.();
