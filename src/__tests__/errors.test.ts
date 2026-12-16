import { describe, expect, it } from 'bun:test';
import { AppError, ERROR_MESSAGES, getErrorMessage, isAppError } from '../domain/errors';
import type { AppErrorCode } from '../types/errors';

const ALL_ERROR_CODES: AppErrorCode[] = [
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_EMAIL_TAKEN',
  'AUTH_EXPIRED',
  'FORBIDDEN_OWNER_ONLY',
  'NETWORK_OFFLINE',
  'NETWORK_TIMEOUT',
  'API_ABORTED',
  'API_VALIDATION',
  'API_SERVER',
  'WEATHER_UNAVAILABLE',
  'PERMISSION_DENIED',
  'PERMISSION_BLOCKED',
  'CAMERA_UNAVAILABLE',
  'CAPTURE_CANCELLED',
  'LOCATION_UNAVAILABLE',
  'CALENDAR_UNAVAILABLE',
  'GOOGLE_AUTH_CANCELLED',
  'GOOGLE_CALENDAR_UNAUTHORIZED',
];

describe('AppError y catálogo de errores', () => {
  it('asigna un mensaje en español no vacío a cada uno de los 18 códigos', () => {
    expect(Object.keys(ERROR_MESSAGES)).toHaveLength(18);
    for (const code of ALL_ERROR_CODES) {
      const msg = ERROR_MESSAGES[code];
      expect(typeof msg).toBe('string');
      expect(msg.trim().length).toBeGreaterThan(5);
    }
  });

  it('construye AppError con código, mensaje por defecto o personalizado y causa opcional', () => {
    const cause = new Error('underlying');
    const errDefault = new AppError('AUTH_INVALID_CREDENTIALS');
    expect(errDefault.code).toBe('AUTH_INVALID_CREDENTIALS');
    expect(errDefault.message).toBe(ERROR_MESSAGES.AUTH_INVALID_CREDENTIALS);
    expect(errDefault.name).toBe('AppError');

    const errCustom = new AppError('API_VALIDATION', 'Título inválido', cause);
    expect(errCustom.code).toBe('API_VALIDATION');
    expect(errCustom.message).toBe('Título inválido');
    expect(errCustom.cause).toBe(cause);
  });

  it('identifica AppError con isAppError y resuelve mensajes con getErrorMessage', () => {
    const appErr = new AppError('NETWORK_TIMEOUT');
    const stdErr = new Error('Fallo genérico');

    expect(isAppError(appErr)).toBe(true);
    expect(isAppError(stdErr)).toBe(false);
    expect(isAppError(null)).toBe(false);

    expect(getErrorMessage(appErr)).toBe(ERROR_MESSAGES.NETWORK_TIMEOUT);
    expect(getErrorMessage(stdErr)).toBe('Fallo genérico');
    expect(getErrorMessage('desconocido')).toBe('Ocurrió un error inesperado. Intenta nuevamente.');
  });
});
