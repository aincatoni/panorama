import { describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import { fetchJsonWithResilience } from '../domain/httpClient';

describe('Cliente HTTP resiliente (R15, R16, R20)', () => {
  it('rechaza inmediatamente URLs no HTTPS sin invocar fetch', async () => {
    let called = false;
    const insecure = 'http' + '://api.ejemplo.cl/data';
    await expect(
      fetchJsonWithResilience(insecure, {
        fetchImpl: async () => {
          called = true;
          return new Response('{}', { status: 200 });
        },
      })
    ).rejects.toThrow(AppError);
    expect(called).toBe(false);
  });

  it('retorna JSON 200 sin reintentos cuando responde OK', async () => {
    let attempts = 0;
    const data = await fetchJsonWithResilience<{ ok: boolean }>('https://api.ejemplo.cl/ok', {
      fetchImpl: async () => {
        attempts += 1;
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      },
    });
    expect(data).toEqual({ ok: true });
    expect(attempts).toBe(1);
  });

  it('lanza NETWORK_TIMEOUT cuando excede timeoutMs', async () => {
    let capturedError: unknown;
    try {
      await fetchJsonWithResilience('https://api.ejemplo.cl/slow', {
        timeoutMs: 25,
        maxRetries: 0,
        fetchImpl: (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const abortErr = new Error('The operation was aborted');
              abortErr.name = 'AbortError';
              reject(abortErr);
            });
          }),
      });
    } catch (err) {
      capturedError = err;
    }
    expect(capturedError).toBeInstanceOf(AppError);
    expect((capturedError as AppError).code).toBe('NETWORK_TIMEOUT');
  });

  it('lanza API_ABORTED sin reintentar ante cancelación externa por AbortController', async () => {
    const controller = new AbortController();
    let attempts = 0;

    const promise = fetchJsonWithResilience('https://api.ejemplo.cl/search', {
      signal: controller.signal,
      maxRetries: 2,
      fetchImpl: (_input, init) => {
        attempts += 1;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            const abortErr = new Error('Aborted');
            abortErr.name = 'AbortError';
            reject(abortErr);
          });
        });
      },
    });

    controller.abort();

    let capturedError: unknown;
    try {
      await promise;
    } catch (err) {
      capturedError = err;
    }
    expect(capturedError).toBeInstanceOf(AppError);
    expect((capturedError as AppError).code).toBe('API_ABORTED');
    expect(attempts).toBe(1);
  });

  it('reintenta con backoff exponencial hasta 2 veces ante errores 5xx y red', async () => {
    let attempts = 0;
    const delays: number[] = [];

    const data = await fetchJsonWithResilience<{ recovered: boolean }>(
      'https://api.ejemplo.cl/flaky',
      {
        maxRetries: 2,
        baseDelayMs: 100,
        sleepImpl: async (ms) => {
          delays.push(ms);
        },
        fetchImpl: async () => {
          attempts += 1;
          if (attempts === 1) {
            throw new TypeError('Network request failed');
          }
          if (attempts === 2) {
            return new Response('Server error', { status: 503 });
          }
          return new Response(JSON.stringify({ recovered: true }), { status: 200 });
        },
      }
    );

    expect(data).toEqual({ recovered: true });
    expect(attempts).toBe(3);
    expect(delays).toEqual([100, 200]);
  });

  it('no reintenta respuestas 4xx (API_VALIDATION / AUTH_EXPIRED)', async () => {
    let attempts = 0;
    let capturedError: unknown;
    try {
      await fetchJsonWithResilience('https://api.ejemplo.cl/bad', {
        maxRetries: 2,
        sleepImpl: async () => {},
        fetchImpl: async () => {
          attempts += 1;
          return new Response('Bad request', { status: 400 });
        },
      });
    } catch (err) {
      capturedError = err;
    }
    expect(attempts).toBe(1);
    expect(capturedError).toBeInstanceOf(AppError);
    expect((capturedError as AppError).code).toBe('API_VALIDATION');
  });
});
