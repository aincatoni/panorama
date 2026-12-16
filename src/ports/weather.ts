import type { WeatherSummary } from '../types/weather';

export interface WeatherQuery {
  latitude: number;
  longitude: number;
  date: string;
}

export interface WeatherPort {
  getDailyForecast(query: WeatherQuery, signal?: AbortSignal): Promise<WeatherSummary>;
}
