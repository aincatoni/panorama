import { describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import {
  buildWeatherCacheKey,
  describeWeatherCode,
  extractIsoDate,
  parseOpenMeteoResponse,
  roundCoord,
} from '../domain/weatherHelpers';
import { createWeatherService } from '../services/weatherService';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeWeatherPort } from './fakes/fakeWeatherPort';

describe('weatherHelpers & weatherService (TDD)', () => {
  it('redondea coordenadas a 2 decimales y construye clave de caché determinista (R16)', () => {
    expect(roundCoord(-33.4489)).toBe(-33.45);
    expect(roundCoord(-70.6693)).toBe(-70.67);

    const cache = buildWeatherCacheKey(-33.4489, -70.6693, '2026-12-20T18:00:00Z');
    expect(cache).toEqual({
      lat: -33.45,
      lon: -70.67,
      date: '2026-12-20',
      key: '-33.45,-70.67,2026-12-20',
    });
  });

  it('extrae fecha ISO o lanza WEATHER_UNAVAILABLE si es inválida', () => {
    expect(extractIsoDate('2026-12-20')).toBe('2026-12-20');
    expect(extractIsoDate('2026-12-20T21:00:00.000Z')).toBe('2026-12-20');
    expect(() => extractIsoDate('not-a-date')).toThrow(AppError);
  });

  it('mapea códigos WMO de Open-Meteo a descripciones e íconos en español', () => {
    expect(describeWeatherCode(0)).toEqual({
      label: 'Despejado',
      icon: 'sunny-outline',
    });
    expect(describeWeatherCode(2).label).toBe('Parcialmente nublado');
    expect(describeWeatherCode(45).label).toBe('Niebla');
    expect(describeWeatherCode(53).label).toBe('Llovizna');
    expect(describeWeatherCode(63).label).toBe('Lluvia');
    expect(describeWeatherCode(73).label).toBe('Nieve');
    expect(describeWeatherCode(81).label).toBe('Chubascos');
    expect(describeWeatherCode(85).label).toBe('Nieve intensa');
    expect(describeWeatherCode(95).label).toBe('Tormenta');
    expect(describeWeatherCode(999).label).toBe('Clima variable');
  });

  it('parsea respuesta diaria válida de Open-Meteo', () => {
    const payload = {
      daily: {
        time: ['2026-12-19', '2026-12-20'],
        temperature_2m_max: [21.4, 26.7],
        temperature_2m_min: [10.2, 13.1],
        weather_code: [1, 0],
        precipitation_probability_max: [15, 5],
      },
    };

    const summary = parseOpenMeteoResponse(payload, '2026-12-20', 123456);
    expect(summary).toEqual({
      date: '2026-12-20',
      tempMaxC: 27,
      tempMinC: 13,
      weatherCode: 0,
      precipitationProb: 5,
      fetchedAt: 123456,
    });
  });

  it('lanza WEATHER_UNAVAILABLE si el payload de Open-Meteo es inválido o falta la fecha', () => {
    expect(() => parseOpenMeteoResponse(null, '2026-12-20')).toThrow(AppError);
    expect(() => parseOpenMeteoResponse({ daily: {} }, '2026-12-20')).toThrow(AppError);
    expect(() =>
      parseOpenMeteoResponse(
        {
          daily: {
            time: ['2026-12-19'],
            temperature_2m_max: [20],
            temperature_2m_min: [10],
            weather_code: [0],
            precipitation_probability_max: [0],
          },
        },
        '2026-12-20'
      )
    ).toThrow(AppError);
  });

  it('retorna null si el evento no tiene coordenadas y consulta con lat/lon redondeadas cuando sí tiene', async () => {
    const weatherPort = new FakeWeatherPort();
    const logger = new FakeLogger();
    const service = createWeatherService({ weatherPort, logger });

    const empty = await service.getForecastForEvent({
      latitude: null,
      longitude: null,
      startsAt: '2026-12-20T18:00:00Z',
    });
    expect(empty).toBeNull();
    expect(weatherPort.queries).toHaveLength(0);

    const summary = await service.getForecastForEvent({
      latitude: -33.4489,
      longitude: -70.6693,
      startsAt: '2026-12-20T18:00:00Z',
    });
    expect(summary).not.toBeNull();
    expect(weatherPort.queries[0]).toEqual({
      latitude: -33.45,
      longitude: -70.67,
      date: '2026-12-20',
    });
  });

  it('degrada errores de red a WEATHER_UNAVAILABLE y propaga API_ABORTED', async () => {
    const weatherPort = new FakeWeatherPort();
    const logger = new FakeLogger();
    const service = createWeatherService({ weatherPort, logger });

    weatherPort.failWith = new AppError('NETWORK_TIMEOUT');
    await expect(
      service.getForecastForEvent({
        latitude: -33.45,
        longitude: -70.67,
        startsAt: '2026-12-20T18:00:00Z',
      })
    ).rejects.toMatchObject({ code: 'WEATHER_UNAVAILABLE' });

    weatherPort.failWith = new AppError('API_ABORTED');
    await expect(
      service.getForecastForEvent({
        latitude: -33.45,
        longitude: -70.67,
        startsAt: '2026-12-20T18:00:00Z',
      })
    ).rejects.toMatchObject({ code: 'API_ABORTED' });
  });
});
