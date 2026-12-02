export interface SafeFetchResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string;
  isNetworkError: boolean;
}

const DEFAULT_TIMEOUT_MS = 15000;
const TRANSIENT_STATUSES = new Set([502, 503, 504]);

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
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      status: 0,
      data: null,
      error:
        'No internet connection detected. Turn on mobile data or Wi-Fi and try again.',
      isNetworkError: true,
    };
  }

  let lastErrorMessage =
    'Could not reach the server. Please check your mobile data or Wi-Fi and try again.';
  let lastStatus = 0;

  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timerId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      window.clearTimeout(timerId);
      lastStatus = response.status;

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

      if (TRANSIENT_STATUSES.has(response.status) && attempt === 0) {
        await waitMs(500);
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
        : typeof navigator !== 'undefined' && navigator.onLine === false
        ? 'Your internet connection dropped. Reconnect to mobile data or Wi-Fi and try again.'
        : 'Could not reach the server. Please check your internet signal and try again.';

      if (attempt === 0) {
        await waitMs(450);
        continue;
      }
    }
  }

  return {
    ok: false,
    status: lastStatus,
    data: null,
    error: lastErrorMessage,
    isNetworkError: true,
  };
}
