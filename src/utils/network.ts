import { useEffect, useState } from 'react';

export interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string;
  isNetworkError: boolean;
}

const DEFAULT_TIMEOUT_MS = 20000;
const TRANSIENT_STATUSES = new Set([408, 425, 502, 503, 504]);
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

export function cleanEmailInput(value: string): string {
  return cleanMobileInput(value).replace(/\s+/g, '').toLowerCase();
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
      void fetch('/api/health', { cache: 'no-store', credentials: 'same-origin' })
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

interface ParsedApiErrorPayload {
  error?: string;
  message?: string;
  errors?: Array<{ message?: string }>;
}

function extractErrorMessage(parsed: unknown): string {
  if (!parsed || typeof parsed !== 'object') return '';
  const obj = parsed as ParsedApiErrorPayload;
  if (typeof obj.error === 'string' && obj.error.trim()) {
    return obj.error.trim();
  }
  if (typeof obj.message === 'string' && obj.message.trim()) {
    return obj.message.trim();
  }
  if (
    Array.isArray(obj.errors) &&
    obj.errors.length > 0 &&
    typeof obj.errors[0]?.message === 'string' &&
    obj.errors[0].message.trim()
  ) {
    return obj.errors[0].message.trim();
  }
  return '';
}

function describeNonJsonFailure(status: number, isHtmlResponse: boolean): {
  message: string;
  retryable: boolean;
} {
  if (status === 413) {
    return {
      message: 'The uploaded file or message is too large. Please use a smaller image (under 4 MB).',
      retryable: false,
    };
  }
  if (status === 429) {
    return {
      message: 'Too many requests in a short time. Please wait a moment and tap Retry.',
      retryable: true,
    };
  }
  if (isHtmlResponse || status === 401 || status === 403 || status === 404 || status === 405) {
    return {
      message:
        'The connection was interrupted by a network refresh or browser session timeout. Tap Retry or reload the page.',
      retryable: true,
    };
  }
  if (status >= 500) {
    return {
      message: 'The server is temporarily busy. Please tap Retry in a few seconds.',
      retryable: true,
    };
  }
  return {
    message: 'Could not reach the login service cleanly. Please tap Retry and check your details.',
    retryable: true,
  };
}

function logClientNetworkIssue(details: {
  url: string;
  method: string;
  attempt: number;
  status: number;
  contentType?: string;
  redirected?: boolean;
  isHtmlResponse?: boolean;
  errorName?: string;
  reason: string;
}): void {
  const safePath = details.url.split('?')[0];
  console.warn('[network]', {
    ...details,
    url: safePath,
  });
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
  const isSameOriginApi = url.startsWith('/api/');
  const method = (options.method || 'GET').toUpperCase();

  const mergedHeaders = new Headers(options.headers);
  if (isSameOriginApi && !mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }

  const requestInit: RequestInit = {
    ...options,
    headers: mergedHeaders,
    cache: options.cache ?? (isSameOriginApi ? 'no-store' : undefined),
    credentials: options.credentials ?? (isSameOriginApi ? 'same-origin' : undefined),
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

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      const rawText = await response.text().catch(() => '');
      const parsed = parseJsonBody<T>(rawText);
      const isHtmlResponse =
        contentType.includes('text/html') || rawText.trimStart().startsWith('<');

      // Server responded with JSON (or non-HTML success) — clear any offline banner.
      if (!TRANSIENT_STATUSES.has(response.status) && !(isSameOriginApi && isHtmlResponse)) {
        broadcastReachable(true);
      }

      if (response.ok && !(isSameOriginApi && isHtmlResponse && !parsed)) {
        return {
          ok: true,
          status: response.status,
          data: parsed,
          error: '',
          isNetworkError: false,
        };
      }

      const jsonErrorMsg = extractErrorMessage(parsed);

      // If our API returned a structured JSON validation/auth error (e.g. wrong password),
      // log safe diagnostic status and return immediately without retrying.
      if (jsonErrorMsg && !TRANSIENT_STATUSES.has(response.status)) {
        logClientNetworkIssue({
          url,
          method,
          attempt: attempt + 1,
          status: response.status,
          contentType,
          redirected: response.redirected,
          reason: 'api_json_error',
        });
        return {
          ok: false,
          status: response.status,
          data: parsed,
          error: jsonErrorMsg,
          isNetworkError: false,
        };
      }

      // Transient server/proxy errors or unexpected HTML proxy responses on /api/* get retried.
      const shouldRetry =
        attempt < maxAttempts - 1 &&
        (TRANSIENT_STATUSES.has(response.status) ||
          response.status === 429 ||
          (isSameOriginApi && isHtmlResponse));

      if (shouldRetry) {
        logClientNetworkIssue({
          url,
          method,
          attempt: attempt + 1,
          status: response.status,
          contentType,
          redirected: response.redirected,
          isHtmlResponse,
          reason: 'retrying_transient_or_html_response',
        });
        await waitMs(retryDelays[attempt] ?? 600);
        continue;
      }

      if (TRANSIENT_STATUSES.has(response.status)) {
        logClientNetworkIssue({
          url,
          method,
          attempt: attempt + 1,
          status: response.status,
          contentType,
          redirected: response.redirected,
          reason: 'transient_status_exhausted',
        });
        return {
          ok: false,
          status: response.status,
          data: parsed,
          error:
            jsonErrorMsg ||
            'The server is temporarily busy or waking up. Please wait a few seconds and tap Retry.',
          isNetworkError: true,
        };
      }

      if (jsonErrorMsg) {
        logClientNetworkIssue({
          url,
          method,
          attempt: attempt + 1,
          status: response.status,
          contentType,
          reason: 'server_error_with_message',
        });
        return {
          ok: false,
          status: response.status,
          data: parsed,
          error: jsonErrorMsg,
          isNetworkError: response.status >= 500,
        };
      }

      logClientNetworkIssue({
        url,
        method,
        attempt: attempt + 1,
        status: response.status,
        contentType,
        redirected: response.redirected,
        isHtmlResponse,
        reason: 'non_json_http_failure',
      });
      const fallback = describeNonJsonFailure(response.status, isHtmlResponse);
      return {
        ok: false,
        status: response.status,
        data: parsed,
        error: fallback.message,
        isNetworkError: fallback.retryable,
      };
    } catch (err) {
      window.clearTimeout(timerId);
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      const errorName = err instanceof Error ? err.name : 'NetworkError';
      logClientNetworkIssue({
        url,
        method,
        attempt: attempt + 1,
        status: 0,
        errorName,
        reason: isAbort ? 'request_timeout' : 'fetch_rejected',
      });
      lastErrorMessage = isAbort
        ? 'Connection timed out on a slow network. Please tap Retry.'
        : 'Could not reach the server. Please check your internet signal and tap Retry.';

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
