import { describe, expect, it } from 'bun:test';
import {
  formatDateTimeInput,
  formatEventCardDate,
  formatEventDetailDateRange,
  parseDateTimeInput,
} from '../domain/dateFormat';

describe('dateFormat (español Apple HIG)', () => {
  it('formatea fecha de tarjeta en formato corto español', () => {
    const localIso = new Date(2026, 11, 20, 18, 0, 0).toISOString();
    expect(formatEventCardDate(localIso)).toBe('Dom 20 dic · 18:00');
    expect(formatEventCardDate('invalid')).toBe('Fecha por confirmar');
  });

  it('formatea rango de detalle en mismo día y en días distintos', () => {
    const start = new Date(2026, 11, 20, 18, 0, 0).toISOString();
    const endSameDay = new Date(2026, 11, 20, 20, 30, 0).toISOString();
    expect(formatEventDetailDateRange(start, endSameDay)).toBe(
      'Domingo 20 de diciembre, 18:00 – 20:30'
    );

    const endNextDay = new Date(2026, 11, 21, 10, 0, 0).toISOString();
    expect(formatEventDetailDateRange(start, endNextDay)).toBe(
      'Domingo 20 de diciembre, 18:00 – Lunes 21 de diciembre, 10:00'
    );
  });

  it('convierte ida y vuelta entre ISO y entrada YYYY-MM-DD HH:mm', () => {
    const local = new Date(2026, 11, 20, 18, 15, 0);
    const formatted = formatDateTimeInput(local.toISOString());
    expect(formatted).toBe('2026-12-20 18:15');

    const parsed = parseDateTimeInput(formatted);
    expect(parsed).not.toBeNull();
    expect(new Date(parsed ?? '').getHours()).toBe(18);
    expect(new Date(parsed ?? '').getMinutes()).toBe(15);

    expect(parseDateTimeInput('')).toBeNull();
    expect(parseDateTimeInput('2026-02-31 12:00')).toBeNull();
    expect(parseDateTimeInput('fecha-mala')).toBeNull();
  });
});
