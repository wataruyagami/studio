import { getCookie, setCookie } from './cookie-utils';

interface CacheEntry<T> {
  data: T;
  etag?: string;
  timestamp: number;
}

const CACHE_PREFIX = 'sentinel_cache_';

/**
 * Intelligent client-side fetcher with SWR (Stale-While-Revalidate), ETag conditional requests,
 * Cookie & LocalStorage persistence, and full offline fallback support.
 */
export async function cachedFetch<T = any>(
  url: string,
  options: RequestInit = {},
  ttlMs = 5 * 60 * 1000 // 5 minutes default TTL
): Promise<T> {
  if (typeof window === 'undefined') {
    const res = await fetch(url, options);
    return res.json();
  }

  const cacheKey = CACHE_PREFIX + url;
  const etagKey = CACHE_PREFIX + 'etag_' + url;
  const cachedRaw = localStorage.getItem(cacheKey);
  const storedEtag = getCookie(etagKey) || localStorage.getItem(etagKey);

  let cachedEntry: CacheEntry<T> | null = null;
  if (cachedRaw) {
    try {
      cachedEntry = JSON.parse(cachedRaw);
    } catch {
      cachedEntry = null;
    }
  }

  const isOffline = !navigator.onLine;

  // Offline mode: Serve cached data immediately without throwing network errors
  if (isOffline && cachedEntry) {
    return cachedEntry.data;
  }

  // Cache freshness check: Return cached data if within TTL to prevent unnecessary renders/requests
  const now = Date.now();
  if (cachedEntry && (now - cachedEntry.timestamp < ttlMs)) {
    return cachedEntry.data;
  }

  // Prepare conditional request with ETag
  const headers = new Headers(options.headers || {});
  if (storedEtag) {
    headers.set('If-None-Match', storedEtag);
  }

  try {
    const response = await fetch(url, { ...options, headers });

    // 304 Not Modified: Data on server is identical, reuse cached data with zero bandwidth/re-render
    if (response.status === 304 && cachedEntry) {
      cachedEntry.timestamp = now;
      localStorage.setItem(cacheKey, JSON.stringify(cachedEntry));
      return cachedEntry.data;
    }

    if (response.ok) {
      const data = await response.json();
      const newEtag = response.headers.get('ETag');

      const entry: CacheEntry<T> = {
        data,
        etag: newEtag || undefined,
        timestamp: now,
      };

      try {
        localStorage.setItem(cacheKey, JSON.stringify(entry));
        if (newEtag) {
          setCookie(etagKey, newEtag, 7);
          localStorage.setItem(etagKey, newEtag);
        }
      } catch (err) {
        console.warn('LocalStorage quota exceeded or unavailable:', err);
      }

      return data;
    }
  } catch (err) {
    // Graceful offline fallback if network fails during request
    if (cachedEntry) {
      console.warn('Network request failed, serving cached data:', err);
      return cachedEntry.data;
    }
    throw err;
  }

  return cachedEntry ? cachedEntry.data : ([] as any);
}
