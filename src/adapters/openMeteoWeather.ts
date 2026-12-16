import { AppError, isAppError } from '../domain/errors';
import { fetchJsonWithResilience } from '../domain/httpClient';
import { parseOpenMeteoResponse } from '../domain/weatherHelpers';
import type { WeatherPort, WeatherQuery } from '../ports/weather';
import type { WeatherSummary } from '../types/weather';

const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const openMeteoWeatherAdapter: WeatherPort = {
  async getDailyForecast(
    query: WeatherQuery,
    signal?: AbortSignal
  ): Promise<WeatherSummary> {
    const params = new URLSearchParams({
      latitude: query.latitude.toString(),
      longitude: query.longitude.toString(),
      daily:
        'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      timezone: 'auto',
      start_date: query.date,
      end_date: query.date,
    });

    const url = `${OPEN_METEO_FORECAST_URL}?${params.toString()}`;

    try {
      const payload = await fetchJsonWithResilience<unknown>(url, {
        signal,
        timeoutMs: 10_000,
        maxRetries: 2,
      });
      return parseOpenMeteoResponse(payload, query.date);
    } catch (err) {
      if (isAppError(err) && err.code === 'API_ABORTED') {
        throw err;
      }
      throw new AppError('WEATHER_UNAVAILABLE', undefined, err);
    }
  },
};
