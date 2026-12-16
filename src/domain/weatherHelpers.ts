import type { WeatherSummary } from '../types/weather';
import { AppError } from './errors';
import { validateCoordinates } from './validators';

export type WeatherIconName =
  | 'sunny-outline'
  | 'partly-sunny-outline'
  | 'cloud-outline'
  | 'rainy-outline'
  | 'snow-outline'
  | 'thunderstorm-outline';

export function roundCoord(value: number): number {
  return Math.round(value * 100) / 100;
}

export function extractIsoDate(isoOrDate: string): string {
  const trimmed = isoOrDate.trim();
  const dateOnlyMatch = /^(\d{4}-\d{2}-\d{2})$/.exec(trimmed);
  if (dateOnlyMatch) {
    const parsed = Date.parse(`${dateOnlyMatch[1]}T00:00:00Z`);
    if (!Number.isFinite(parsed)) {
      throw new AppError('WEATHER_UNAVAILABLE');
    }
    return dateOnlyMatch[1];
  }

  const parsedMs = Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) {
    throw new AppError('WEATHER_UNAVAILABLE');
  }
  return new Date(parsedMs).toISOString().slice(0, 10);
}

export function buildWeatherCacheKey(
  latitude: number,
  longitude: number,
  startsAt: string
): { lat: number; lon: number; date: string; key: string } {
  const coords = validateCoordinates(latitude, longitude);
  const lat = roundCoord(coords.latitude);
  const lon = roundCoord(coords.longitude);
  const date = extractIsoDate(startsAt);
  return {
    lat,
    lon,
    date,
    key: `${lat.toFixed(2)},${lon.toFixed(2)},${date}`,
  };
}

export function describeWeatherCode(code: number): {
  label: string;
  icon: WeatherIconName;
} {
  if (code === 0) {
    return { label: 'Despejado', icon: 'sunny-outline' };
  }
  if (code >= 1 && code <= 3) {
    return { label: 'Parcialmente nublado', icon: 'partly-sunny-outline' };
  }
  if (code === 45 || code === 48) {
    return { label: 'Niebla', icon: 'cloud-outline' };
  }
  if (code >= 51 && code <= 57) {
    return { label: 'Llovizna', icon: 'rainy-outline' };
  }
  if (code >= 61 && code <= 67) {
    return { label: 'Lluvia', icon: 'rainy-outline' };
  }
  if (code >= 71 && code <= 77) {
    return { label: 'Nieve', icon: 'snow-outline' };
  }
  if (code >= 80 && code <= 82) {
    return { label: 'Chubascos', icon: 'rainy-outline' };
  }
  if (code === 85 || code === 86) {
    return { label: 'Nieve intensa', icon: 'snow-outline' };
  }
  if (code >= 95 && code <= 99) {
    return { label: 'Tormenta', icon: 'thunderstorm-outline' };
  }
  return { label: 'Clima variable', icon: 'cloud-outline' };
}

interface RawOpenMeteoDaily {
  time?: unknown;
  temperature_2m_max?: unknown;
  temperature_2m_min?: unknown;
  weather_code?: unknown;
  precipitation_probability_max?: unknown;
}

export function parseOpenMeteoResponse(
  payload: unknown,
  targetDate: string,
  nowMs = Date.now()
): WeatherSummary {
  if (!payload || typeof payload !== 'object') {
    throw new AppError('WEATHER_UNAVAILABLE');
  }

  const daily = (payload as { daily?: RawOpenMeteoDaily }).daily;
  if (!daily || typeof daily !== 'object') {
    throw new AppError('WEATHER_UNAVAILABLE');
  }

  const {
    time,
    temperature_2m_max: tempMaxArr,
    temperature_2m_min: tempMinArr,
    weather_code: codeArr,
    precipitation_probability_max: precipArr,
  } = daily;

  if (
    !Array.isArray(time) ||
    !Array.isArray(tempMaxArr) ||
    !Array.isArray(tempMinArr) ||
    !Array.isArray(codeArr) ||
    !Array.isArray(precipArr)
  ) {
    throw new AppError('WEATHER_UNAVAILABLE');
  }

  const index = time.indexOf(targetDate);
  if (index < 0) {
    throw new AppError('WEATHER_UNAVAILABLE');
  }

  const tempMaxC = tempMaxArr[index];
  const tempMinC = tempMinArr[index];
  const weatherCode = codeArr[index];
  const precipitationProb = precipArr[index] ?? 0;

  if (
    typeof tempMaxC !== 'number' ||
    !Number.isFinite(tempMaxC) ||
    typeof tempMinC !== 'number' ||
    !Number.isFinite(tempMinC) ||
    typeof weatherCode !== 'number' ||
    !Number.isFinite(weatherCode) ||
    typeof precipitationProb !== 'number' ||
    !Number.isFinite(precipitationProb)
  ) {
    throw new AppError('WEATHER_UNAVAILABLE');
  }

  return {
    date: targetDate,
    tempMaxC: Math.round(tempMaxC),
    tempMinC: Math.round(tempMinC),
    weatherCode,
    precipitationProb: Math.max(0, Math.min(100, Math.round(precipitationProb))),
    fetchedAt: nowMs,
  };
}
