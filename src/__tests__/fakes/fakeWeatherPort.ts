import { AppError } from '../../domain/errors';
import type { WeatherPort, WeatherQuery } from '../../ports/weather';
import type { WeatherSummary } from '../../types/weather';

export class FakeWeatherPort implements WeatherPort {
  queries: WeatherQuery[] = [];
  nextSummary: WeatherSummary | null = null;
  failWith: unknown = null;

  async getDailyForecast(
    query: WeatherQuery,
    signal?: AbortSignal
  ): Promise<WeatherSummary> {
    if (signal?.aborted) {
      throw new AppError('API_ABORTED');
    }
    this.queries.push(query);

    if (this.failWith) {
      throw this.failWith;
    }

    if (this.nextSummary) {
      return this.nextSummary;
    }

    return {
      date: query.date,
      tempMaxC: 24,
      tempMinC: 12,
      weatherCode: 1,
      precipitationProb: 10,
      fetchedAt: 1_700_000_000_000,
    };
  }
}
