import { describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import {
  assertCanConfirmGoing,
  assertEventOwner,
  canConfirmGoing,
  computeUpdatedGoingCount,
  filterSimilarEvents,
  formatAttendeesCount,
  isEventOwner,
} from '../domain/eventRules';
import { redactSensitiveData } from '../domain/redact';
import {
  assertHttpsUrl,
  buildCoverStoragePath,
  validateCapacity,
  validateCoordinates,
  validateDateRange,
  validateDisplayName,
  validateEmail,
  validateEventDescription,
  validateEventInput,
  validateEventTitle,
  validatePassword,
  validatePasswordConfirmation,
} from '../domain/validators';
import type { Event } from '../types/event';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    organizerId: 'user-1',
    title: 'Meetup TypeScript iOS',
    description: 'Charla sobre React Native y Expo.',
    category: 'tech',
    status: 'scheduled',
    startsAt: '2026-12-20T18:00:00.000Z',
    endsAt: '2026-12-20T20:00:00.000Z',
    locationName: 'Campus Central',
    address: 'Av. Providencia 1234',
    latitude: -33.4372,
    longitude: -70.6506,
    coverImageUrl: null,
    capacity: 20,
    isPublic: true,
    goingCount: 5,
    userAttendance: null,
    createdAt: '2026-12-15T12:00:00.000Z',
    updatedAt: '2026-12-15T12:00:00.000Z',
    ...overrides,
  };
}

describe('Validadores de entrada y seguridad', () => {
  it('valida correo electrónico', () => {
    expect(validateEmail('  pia@ipss.cl  ')).toBe('pia@ipss.cl');
    expect(() => validateEmail('no-es-correo')).toThrow(AppError);
    expect(() => validateEmail('')).toThrow('Ingresa un correo electrónico válido');
  });

  it('valida contraseña entre 6 y 72 caracteres', () => {
    expect(validatePassword('clave123')).toBe('clave123');
    expect(() => validatePassword('12345')).toThrow(
      'La contraseña debe tener entre 6 y 72 caracteres'
    );
    expect(() => validatePassword('a'.repeat(73))).toThrow(AppError);
    expect(() => validatePasswordConfirmation('clave123', 'clave123')).not.toThrow();
    expect(() => validatePasswordConfirmation('clave123', 'otra1234')).toThrow(
      'Las contraseñas no coinciden'
    );
  });

  it('valida nombre visible entre 2 y 50 caracteres tras trim', () => {
    expect(validateDisplayName('  Ain Cortés  ')).toBe('Ain Cortés');
    expect(() => validateDisplayName(' A ')).toThrow(
      'Ingresa un nombre entre 2 y 50 caracteres'
    );
    expect(() => validateDisplayName('x'.repeat(51))).toThrow(AppError);
  });

  it('valida título y descripción de evento', () => {
    expect(validateEventTitle('  Taller Expo  ')).toBe('Taller Expo');
    expect(() => validateEventTitle('ab')).toThrow(
      'Ingresa un título entre 3 y 80 caracteres'
    );
    expect(() => validateEventTitle('x'.repeat(81))).toThrow(AppError);

    expect(validateEventDescription('  Resumen  ')).toBe('Resumen');
    expect(() => validateEventDescription('x'.repeat(501))).toThrow('Máximo 500 caracteres');
  });

  it('valida rango de fechas endsAt > startsAt (R6)', () => {
    const start = '2026-12-20T18:00:00.000Z';
    const end = '2026-12-20T20:00:00.000Z';
    expect(validateDateRange(start, end)).toEqual({ startsAt: start, endsAt: end });
    expect(() => validateDateRange(start, start)).toThrow(
      'La fecha de término debe ser posterior al inicio'
    );
    expect(() => validateDateRange(end, start)).toThrow(AppError);
    expect(() => validateDateRange('fecha-mala', end)).toThrow(AppError);
  });

  it('valida capacidad opcional entre 1 y 5000 (R7)', () => {
    expect(validateCapacity(null)).toBeNull();
    expect(validateCapacity(undefined)).toBeNull();
    expect(validateCapacity(50)).toBe(50);
    expect(() => validateCapacity(0)).toThrow('Ingresa un cupo válido (mínimo 1)');
    expect(() => validateCapacity(5001)).toThrow(AppError);
    expect(() => validateCapacity(12.5)).toThrow(AppError);
  });

  it('valida coordenadas geográficas y rechaza NaN/Infinity', () => {
    expect(validateCoordinates(-33.4489, -70.6693)).toEqual({
      latitude: -33.4489,
      longitude: -70.6693,
    });
    expect(() => validateCoordinates(Number.NaN, -70.6693)).toThrow(AppError);
    expect(() => validateCoordinates(91, 0)).toThrow(AppError);
    expect(() => validateCoordinates(0, -181)).toThrow(AppError);
    try {
      validateCoordinates(Number.POSITIVE_INFINITY, 0);
    } catch (err) {
      expect(err).toBeInstanceOf(AppError);
      expect((err as AppError).code).toBe('LOCATION_UNAVAILABLE');
    }
  });

  it('valida input completo de evento', () => {
    const valid = validateEventInput({
      title: '  Hackathon iOS  ',
      description: '  Construcción de apps accesibles  ',
      category: 'tech',
      startsAt: '2026-12-20T10:00:00.000Z',
      endsAt: '2026-12-20T18:00:00.000Z',
      capacity: 100,
      isPublic: true,
    });
    expect(valid.title).toBe('Hackathon iOS');
    expect(valid.description).toBe('Construcción de apps accesibles');
  });

  it('construye rutas seguras de Storage rechazando path traversal (R20)', () => {
    expect(buildCoverStoragePath('user-123', 'evt-456')).toBe('user-123/evt-456.jpg');
    expect(() => buildCoverStoragePath('../admin', 'evt-1')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user-1', 'evt/2')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user-1', 'evt\\2')).toThrow(AppError);
    expect(() => buildCoverStoragePath('user-1', 'evt\u0000')).toThrow(AppError);
  });

  it('exige URLs HTTPS válidas (R20)', () => {
    expect(assertHttpsUrl('https://api.open-meteo.com/v1/forecast')).toBe(
      'https://api.open-meteo.com/v1/forecast'
    );
    const insecureUrl = 'http' + '://ejemplo.cl/recurso';
    expect(() => assertHttpsUrl(insecureUrl)).toThrow(AppError);
    expect(() => assertHttpsUrl('ftp://ejemplo.cl')).toThrow(AppError);
    expect(() => assertHttpsUrl('no-url')).toThrow(AppError);
  });

  it('redacta claves sensibles recursivamente sin mutar el objeto original (R19)', () => {
    const original = {
      email: 'ain@ipss.cl',
      password: 'mi-password-secreto',
      nested: {
        accessToken: 'jwt-123',
        refreshToken: 'ref-456',
        authorization: 'Bearer xyz',
        safe: 'valor-visible',
      },
      items: [{ apikey: 'anon-key', label: 'ok' }],
    };

    const redacted = redactSensitiveData(original) as typeof original;
    expect(redacted.email).toBe('ain@ipss.cl');
    expect(redacted.password).toBe('[REDACTED]');
    expect(redacted.nested.accessToken).toBe('[REDACTED]');
    expect(redacted.nested.refreshToken).toBe('[REDACTED]');
    expect(redacted.nested.authorization).toBe('[REDACTED]');
    expect(redacted.nested.safe).toBe('valor-visible');
    expect(redacted.items[0].apikey).toBe('[REDACTED]');
    expect(redacted.items[0].label).toBe('ok');
    // No muta el original
    expect(original.password).toBe('mi-password-secreto');
  });
});

describe('Reglas de negocio de eventos (R2, R3, R7, R9)', () => {
  it('verifica propiedad exclusiva del organizador (R3)', () => {
    const evt = makeEvent({ organizerId: 'user-1' });
    expect(isEventOwner(evt, 'user-1')).toBe(true);
    expect(isEventOwner(evt, 'user-2')).toBe(false);
    expect(() => assertEventOwner(evt, 'user-1')).not.toThrow();
    expect(() => assertEventOwner(evt, 'user-2')).toThrow(AppError);
  });

  it('valida cupo máximo al confirmar asistencia going (R7)', () => {
    const full = makeEvent({ capacity: 10, goingCount: 10, userAttendance: 'not_going' });
    expect(canConfirmGoing(full)).toBe(false);
    expect(() => assertCanConfirmGoing(full)).toThrow(AppError);

    const alreadyGoing = makeEvent({ capacity: 10, goingCount: 10, userAttendance: 'going' });
    expect(canConfirmGoing(alreadyGoing)).toBe(true);

    const cancelled = makeEvent({ status: 'cancelled' });
    expect(canConfirmGoing(cancelled)).toBe(false);
  });

  it('filtra hasta 3 eventos similares públicos y programados de la misma categoría (R2)', () => {
    const current = makeEvent({ id: 'evt-main', category: 'tech' });
    const candidates: Event[] = [
      current,
      makeEvent({ id: 'evt-2', category: 'tech', isPublic: true, status: 'scheduled' }),
      makeEvent({ id: 'evt-3', category: 'tech', isPublic: false, status: 'scheduled' }),
      makeEvent({ id: 'evt-4', category: 'tech', isPublic: true, status: 'cancelled' }),
      makeEvent({ id: 'evt-5', category: 'music', isPublic: true, status: 'scheduled' }),
      makeEvent({ id: 'evt-6', category: 'tech', isPublic: true, status: 'scheduled' }),
      makeEvent({ id: 'evt-7', category: 'tech', isPublic: true, status: 'scheduled' }),
      makeEvent({ id: 'evt-8', category: 'tech', isPublic: true, status: 'scheduled' }),
    ];

    const similar = filterSimilarEvents(candidates, current);
    expect(similar.map((e) => e.id)).toEqual(['evt-2', 'evt-6', 'evt-7']);
  });

  it('calcula goingCount actualizado según transición de RSVP (R9)', () => {
    expect(computeUpdatedGoingCount(5, null, 'going')).toBe(6);
    expect(computeUpdatedGoingCount(5, 'interested', 'going')).toBe(6);
    expect(computeUpdatedGoingCount(5, 'going', 'not_going')).toBe(4);
    expect(computeUpdatedGoingCount(0, 'going', 'not_going')).toBe(0);
    expect(computeUpdatedGoingCount(5, 'going', 'going')).toBe(5);
  });

  it('formatea el contador de asistentes en singular y plural', () => {
    expect(formatAttendeesCount(0)).toBe('0 asistentes');
    expect(formatAttendeesCount(1)).toBe('1 asistente');
    expect(formatAttendeesCount(2)).toBe('2 asistentes');
    expect(formatAttendeesCount(1, 1)).toBe('1 / 1 asistente');
    expect(formatAttendeesCount(1, 10)).toBe('1 / 10 asistentes');
  });
});
