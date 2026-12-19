import { AppError, isAppError } from './errors';
import { assertHttpsUrl } from './validators';

export type FetchFn = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface HttpClientOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  maxRetries?: number;
  baseDelayMs?: number;
  fetchImpl?: FetchFn;
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_RETRIES = 2;
const DEFAULT_BASE_DELAY_MS = 300;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' || error.message.toLowerCase().includes('abort'))
  );
}

function mapStatusToError(status: number): AppError {
  if (status === 401 || status === 403) {
    return new AppError('AUTH_EXPIRED', undefined, { status });
  }
  if (status >= 400 && status < 500) {
    return new AppError('API_VALIDATION', undefined, { status });
  }
  return new AppError('API_SERVER', undefined, { status });
}

function isRetryableError(error: unknown): boolean {
  if (isAppError(error)) {
    return (
      error.code === 'NETWORK_TIMEOUT' ||
      error.code === 'NETWORK_OFFLINE' ||
      error.code === 'API_SERVER'
    );
  }
  return true;
}

export async function fetchJsonWithResilience<T>(
  rawUrl: string,
  options: HttpClientOptions = {}
): Promise<T> {
  const safeUrl = assertHttpsUrl(rawUrl);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = options.maxRetries ?? DEFAULT_MAX_RETRIES;
  const baseDelayMs = options.baseDelayMs ?? DEFAULT_BASE_DELAY_MS;
  const fetchImpl = options.fetchImpl ?? fetch;
  const sleepImpl = options.sleepImpl ?? defaultSleep;

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    if (options.signal?.aborted) {
      throw new AppError('API_ABORTED');
    }

    const attemptController = new AbortController();
    let timedOut = false;

    const onExternalAbort = (): void => {
      attemptController.abort();
    };
    options.signal?.addEventListener('abort', onExternalAbort, { once: true });

    const timeoutId = setTimeout(() => {
      timedOut = true;
      attemptController.abort();
    }, timeoutMs);

    try {
      const response = await fetchImpl(safeUrl, {
        method: options.method ?? 'GET',
        headers: {
          Accept: 'application/json',
          ...options.headers,
        },
        body: options.body,
        signal: attemptController.signal,
      });

      if (!response.ok) {
        throw mapStatusToError(response.status);
      }

      return (await response.json()) as T;
    } catch (error) {
      if (options.signal?.aborted) {
        throw new AppError('API_ABORTED', undefined, error);
      }
      if (timedOut || isAbortError(error)) {
        lastError = new AppError('NETWORK_TIMEOUT', undefined, error);
      } else if (isAppError(error)) {
        lastError = error;
      } else {
        lastError = new AppError('NETWORK_OFFLINE', undefined, error);
      }

      if (attempt >= maxRetries || !isRetryableError(lastError)) {
        throw lastError;
      }

      const backoffMs = baseDelayMs * 2 ** attempt;
      await sleepImpl(backoffMs);
    } finally {
      clearTimeout(timeoutId);
      options.signal?.removeEventListener('abort', onExternalAbort);
    }
  }

  throw lastError instanceof Error ? lastError : new AppError('NETWORK_OFFLINE');
}
