import { AppError, isAppError } from '../domain/errors';
import { validateCoordinates } from '../domain/validators';
import type { LocationPort } from '../ports/location';
import type { LoggerPort } from '../ports/logger';
import type { EventLocation } from '../types/event';
import type { PermissionStatusResult } from '../types/permissions';

export interface LocationServiceDeps {
  locationPort: LocationPort;
  logger: LoggerPort;
}

export interface LocationService {
  getPermissionStatus(): Promise<PermissionStatusResult>;
  captureCurrentLocation(): Promise<EventLocation>;
  openDirectionsInAppleMaps(
    latitude: number,
    longitude: number,
    label?: string | null
  ): Promise<void>;
  openSettings(): Promise<void>;
}

export function createLocationService(deps: LocationServiceDeps): LocationService {
  async function ensureForegroundPermission(): Promise<void> {
    const current = await deps.locationPort.getForegroundPermission();
    if (current.granted) {
      return;
    }

    const requested = await deps.locationPort.requestForegroundPermission();
    if (requested.granted) {
      return;
    }

    throw new AppError(
      requested.canAskAgain ? 'PERMISSION_DENIED' : 'PERMISSION_BLOCKED'
    );
  }

  return {
    getPermissionStatus() {
      return deps.locationPort.getForegroundPermission();
    },

    async captureCurrentLocation() {
      await ensureForegroundPermission();

      let rawCoords: { latitude: number; longitude: number };
      try {
        rawCoords = await deps.locationPort.getCurrentCoordinates();
      } catch (err) {
        if (isAppError(err)) {
          throw err;
        }
        throw new AppError('LOCATION_UNAVAILABLE', undefined, err);
      }

      const { latitude, longitude } = validateCoordinates(
        rawCoords.latitude,
        rawCoords.longitude
      );

      let locationName: string | null = null;
      let address: string | null = null;
      try {
        const place = await deps.locationPort.reverseGeocode(latitude, longitude);
        locationName = place.locationName;
        address = place.address;
      } catch (err) {
        deps.logger.log('warn', 'location', 'Geocodificación inversa omitida', {
          error: err instanceof Error ? err.message : String(err),
        });
      }

      return { latitude, longitude, locationName, address };
    },

    async openDirectionsInAppleMaps(latitude, longitude, label) {
      const coords = validateCoordinates(latitude, longitude);
      await deps.locationPort.openInAppleMaps({
        latitude: coords.latitude,
        longitude: coords.longitude,
        label,
      });
    },

    openSettings() {
      return deps.locationPort.openAppSettings();
    },
  };
}
