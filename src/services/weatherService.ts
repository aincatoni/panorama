import { AppError, isAppError } from '../domain/errors';
import { buildWeatherCacheKey } from '../domain/weatherHelpers';
import type { LoggerPort } from '../ports/logger';
import type { WeatherPort } from '../ports/weather';
import type { WeatherSummary } from '../types/weather';

export interface WeatherServiceDeps {
  weatherPort: WeatherPort;
  logger: LoggerPort;
}

export interface WeatherForecastTarget {
  latitude: number | null;
  longitude: number | null;
  startsAt: string;
}

export interface WeatherService {
  getForecastForEvent(
    target: WeatherForecastTarget,
    signal?: AbortSignal
  ): Promise<WeatherSummary | null>;
}

export function createWeatherService(deps: WeatherServiceDeps): WeatherService {
  return {
    async getForecastForEvent(target, signal) {
      if (target.latitude === null || target.longitude === null) {
        return null;
      }

      const { lat, lon, date } = buildWeatherCacheKey(
        target.latitude,
        target.longitude,
        target.startsAt
      );

      try {
        return await deps.weatherPort.getDailyForecast(
          { latitude: lat, longitude: lon, date },
          signal
        );
      } catch (err) {
        if (isAppError(err) && err.code === 'API_ABORTED') {
          throw err;
        }
        deps.logger.log('warn', 'weather', 'Pronóstico no disponible', {
          date,
          error: err instanceof Error ? err.message : String(err),
        });
        throw new AppError('WEATHER_UNAVAILABLE', undefined, err);
      }
    },
  };
}
