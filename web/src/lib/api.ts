const getNormalizedBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_URL;
  let url = envUrl;
  if (!url || typeof url !== 'string' || !url.trim()) {
    if (
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      url = 'https://pg-management-9zb0.onrender.com/api/v1';
    } else {
      url = 'http://localhost:5000/api/v1';
    }
  }
  url = url.trim().replace(/\/+$/, '');
  if (!url.endsWith('/api/v1')) {
    url = `${url}/api/v1`;
  }
  return url;
};

export const API_BASE_URL = getNormalizedBaseUrl();
const HEALTH_URL = API_BASE_URL.replace(/\/api\/v1$/, '/health');

// ─── 1. SILENT RENDER WARM-UP + KEEP-ALIVE (Prevents cold-start login delays) ───
let lastPingAt = 0;
export function warmUpServer() {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastPingAt < 60_000) return; // throttle to at most once per minute
  lastPingAt = now;
  try {
    fetch(HEALTH_URL, { method: 'GET', mode: 'cors', cache: 'no-store' }).catch(() => {});
  } catch {}
}

if (typeof window !== 'undefined') {
  warmUpServer();
  // Keep Render warm while user has the app open
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      warmUpServer();
    }
  }, 4 * 60 * 1000);
}

// ─── 2. IN-MEMORY GET CACHE (Instant 0ms tab switches) + REQUEST DEDUPLICATION ───
const getCache = new Map<string, { data: any; expiresAt: number }>();
const inflightRequests = new Map<string, Promise<any>>();
const CACHE_TTL_MS = 15_000; // 15 seconds

export function clearApiCache() {
  getCache.clear();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isGet = method === 'GET';
  const token = localStorage.getItem('auth_token');
  const cacheKey = `${endpoint}::${token || 'anon'}`;

  // Return instant cached data for GET requests
  if (isGet) {
    const cached = getCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data as T;
    }
    const inflight = inflightRequests.get(cacheKey);
    if (inflight) {
      return inflight as Promise<T>;
    }
  } else {
    // Any mutation clears read cache so fresh data is loaded next
    getCache.clear();
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const executeFetch = async (): Promise<T> => {
    const maxRetries = isGet ? 2 : 1;
    let lastError: Error = new Error('Network error. Please try again.');

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25_000);

      try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
          ...options,
          method,
          headers,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        // Retry transient Render cold-start / gateway errors (502, 503, 504)
        if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < maxRetries) {
          await sleep(1200 * (attempt + 1));
          continue;
        }

        let json: any = {};
        try {
          json = await response.json();
        } catch {
          if (!response.ok) {
            throw new Error(`Server error (${response.status}). Please retry.`);
          }
        }

        if (!response.ok) {
          throw new Error(json.error?.message || json.message || 'API request failed');
        }

        if (isGet) {
          getCache.set(cacheKey, { data: json.data, expiresAt: Date.now() + CACHE_TTL_MS });
        }

        return json.data as T;
      } catch (err: any) {
        clearTimeout(timeoutId);
        const isAbortOrNetwork =
          err?.name === 'AbortError' ||
          err?.message?.includes('Failed to fetch') ||
          err?.message?.includes('NetworkError');

        lastError =
          err?.name === 'AbortError'
            ? new Error('Server is waking up. Please tap again in a few seconds.')
            : err instanceof Error
            ? err
            : new Error('API request failed');

        if (isAbortOrNetwork && attempt < maxRetries) {
          await sleep(1200 * (attempt + 1));
          continue;
        }
        throw lastError;
      }
    }

    throw lastError;
  };

  if (isGet) {
    const promise = executeFetch().finally(() => {
      inflightRequests.delete(cacheKey);
    });
    inflightRequests.set(cacheKey, promise);
    return promise;
  }

  return executeFetch();
}
