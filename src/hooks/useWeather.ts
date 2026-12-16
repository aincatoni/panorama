import { useQuery } from '@tanstack/react-query';
import { appContainer } from '../composition';
import { buildWeatherCacheKey } from '../domain/weatherHelpers';
import type { Event } from '../types/event';

export const WEATHER_STALE_TIME_MS = 30 * 60 * 1000;

export function useEventWeatherQuery(
  event: Pick<Event, 'latitude' | 'longitude' | 'startsAt'> | undefined
) {
  const hasCoordinates =
    event?.latitude !== null &&
    event?.latitude !== undefined &&
    event?.longitude !== null &&
    event?.longitude !== undefined &&
    Boolean(event?.startsAt);

  let cacheKey = 'none';
  if (hasCoordinates && event && event.latitude !== null && event.longitude !== null) {
    try {
      cacheKey = buildWeatherCacheKey(
        event.latitude,
        event.longitude,
        event.startsAt
      ).key;
    } catch {
      cacheKey = 'invalid';
    }
  }

  return useQuery({
    queryKey: ['weather', cacheKey] as const,
    enabled: hasCoordinates && cacheKey !== 'invalid',
    staleTime: WEATHER_STALE_TIME_MS,
    gcTime: WEATHER_STALE_TIME_MS * 2,
    retry: false,
    queryFn: ({ signal }) => {
      if (!event) {
        return Promise.resolve(null);
      }
      return appContainer.weatherService.getForecastForEvent(
        {
          latitude: event.latitude,
          longitude: event.longitude,
          startsAt: event.startsAt,
        },
        signal
      );
    },
  });
}
