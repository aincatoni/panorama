import { QueryClient } from '@tanstack/react-query';
import { isAppError } from '../domain/errors';

export const EVENTS_STALE_TIME_MS = 2 * 60 * 1000;
export const DEFAULT_GC_TIME_MS = 30 * 60 * 1000;

function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) {
    return false;
  }
  if (isAppError(error)) {
    return (
      error.code === 'NETWORK_OFFLINE' ||
      error.code === 'NETWORK_TIMEOUT' ||
      error.code === 'API_SERVER'
    );
  }
  return true;
}

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: EVENTS_STALE_TIME_MS,
        gcTime: DEFAULT_GC_TIME_MS,
        retry: shouldRetryQuery,
        retryDelay: (attemptIndex) => Math.min(300 * 2 ** attemptIndex, 3000),
      },
      mutations: {
        retry: false,
      },
    },
  });
}
