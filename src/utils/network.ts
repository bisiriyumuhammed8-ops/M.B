import { useEffect, useState } from 'react';

export interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string;
  isNetworkError: boolean;
}

const DEFAULT_TIMEOUT_MS = 20000;
const TRANSIENT_STATUSES = new Set([502, 503, 504]);
const NETWORK_EVENT = 'mmtech:network-status';

let lastKnownReachable = true;

function broadcastReachable(reachable: boolean): void {
  if (lastKnownReachable === reachable) return;
  lastKnownReachable = reachable;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<boolean>(NETWORK_EVENT, { detail: reachable })
    );
  }
}

export function cleanMobileInput(value: string): string {
  return value.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').trim();
}

export function useNetworkReachable(): boolean {
  const [reachable, setReachable] = useState<boolean>(() => lastKnownReachable);

  useEffect(() => {
    const handleStatus = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;
      if (typeof customEvent.detail === 'boolean') {
        setReachable(customEvent.detail);
      }
    };

    const handleOnline = () => {
      broadcastReachable(true);
      setReachable(true);
    };

    // On mobile WebViews and data-saver browsers, `offline` can fire transiently.
    // Verify with the server before showing an offline warning.
    const handleOffline = () => {
      void fetch('/api/health', { cache: 'no-store' })
        .then((res) => {
          const ok = res.ok || res.status > 0;
          broadcastReachable(ok);
          setReachable(ok);
        })
        .catch(() => {
          broadcastReachable(false);
          setReachable(false);
        });
    };

    window.addEventListener(NETWORK_EVENT, handleStatus);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener(NETWORK_EVENT, handleStatus);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return reachable;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function parseJsonBody<T>(rawText: string): T | null {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText) as T;
  } catch {
    return null;
  }
}

export async function safeFetchJson<T extends { error?: string }>(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS
): Promise<SafeFetchResult<T>> {
  let lastErrorMessage =
    'Could not reach the server. Please check your mobile data or Wi-Fi and try again.';
  let lastStatus = 0;
  const maxAttempts = 3;
  const retryDelays = [450, 1100];

  const requestInit: RequestInit = {
    ...options,
    cache: options.cache ?? (url.startsWith('/api/') ? 'no-store' : undefined),
  };

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const controller = new AbortController();
    const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...requestInit,
        signal: controller.signal,
      });
      window.clearTimeout(timerId);
      lastStatus = response.status;

      // Server responded over the network — clear any offline banner.
      if (!TRANSIENT_STATUSES.has(response.status)) {
        broadcastReachable(true);
      }

      const rawText = await response.text().catch(() => '');
      const parsed = parseJsonBody<T>(rawText);

      if (response.ok) {
        return {
          ok: true,
          status: response.status,
          data: parsed,
          error: '',
          isNetworkError: false,
        };
      }

      if (TRANSIENT_STATUSES.has(response.status) && attempt < maxAttempts - 1) {
        await waitMs(retryDelays[attempt] ?? 600);
        continue;
      }

      if (TRANSIENT_STATUSES.has(response.status)) {
        return {
          ok: false,
          status: response.status,
          data: parsed,
          error:
            'The server is temporarily busy or waking up. Please wait a few seconds and try again.',
          isNetworkError: true,
        };
      }

      const serverMsg =
        parsed && typeof parsed.error === 'string' && parsed.error.trim()
          ? parsed.error.trim()
          : response.status >= 500
          ? 'The server ran into a temporary issue. Please try again shortly.'
          : 'Request could not be completed. Please check your details and try again.';

      return {
        ok: false,
        status: response.status,
        data: parsed,
        error: serverMsg,
        isNetworkError: false,
      };
    } catch (err) {
      window.clearTimeout(timerId);
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      lastErrorMessage = isAbort
        ? 'Connection timed out on a slow network. Please try again.'
        : 'Could not reach the server. Please check your internet signal and try again.';

      if (attempt < maxAttempts - 1) {
        await waitMs(retryDelays[attempt] ?? 600);
        continue;
      }
    }
  }

  broadcastReachable(false);
  return {
    ok: false,
    status: lastStatus,
    data: null,
    error: lastErrorMessage,
    isNetworkError: true,
  };
}
