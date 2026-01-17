// /lib/cache.ts

/**
 * Simple in-memory cache with TTL
 * 
 * Used to reduce API calls and improve performance.
 * Cache resets on server restart (stateless deployments).
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

const cache = new Map<string, CacheEntry<unknown>>();

export const CACHE_TTL = {
  FEE_STATS: 60 * 1000,        // 1 minute
  CLAIM_EVENTS: 5 * 60 * 1000, // 5 minutes  
  CREATOR_INFO: 10 * 60 * 1000, // 10 minutes
  DISCOVERY: 10 * 60 * 1000,   // 10 minutes for token discovery
};

export function cacheKey(endpoint: string, ...params: string[]): string {
  return `bags:${endpoint}:${params.join(':')}`;
}

export function getCached<T>(key: string): T | null {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;

  const now = Date.now();
  if (now - entry.timestamp > entry.ttl) {
    cache.delete(key);
    return null;
  }

  return entry.data;
}

export function setCache<T>(key: string, data: T, ttl: number): void {
  cache.set(key, {
    data,
    timestamp: Date.now(),
    ttl,
  });
}

export function clearCache(): void {
  cache.clear();
}

export function getCacheStats(): { size: number; keys: string[] } {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
  };
}
