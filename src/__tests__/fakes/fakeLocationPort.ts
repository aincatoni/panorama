import type { LocationPort, ReverseGeocodedPlace } from '../../ports/location';
import type { PermissionStatusResult } from '../../types/permissions';

export class FakeLocationPort implements LocationPort {
  permission: PermissionStatusResult = { granted: true, canAskAgain: true };
  coordinates: { latitude: number; longitude: number } = {
    latitude: -33.4489,
    longitude: -70.6693,
  };
  place: ReverseGeocodedPlace = {
    locationName: 'Plaza de Armas',
    address: 'Plaza de Armas, Santiago',
  };
  failCoordinates: unknown = null;
  failReverseGeocode = false;
  mapsCalls: { latitude: number; longitude: number; label?: string | null }[] = [];
  settingsOpened = 0;

  async getForegroundPermission(): Promise<PermissionStatusResult> {
    return this.permission;
  }

  async requestForegroundPermission(): Promise<PermissionStatusResult> {
    return this.permission;
  }

  async getCurrentCoordinates(): Promise<{ latitude: number; longitude: number }> {
    if (this.failCoordinates) {
      throw this.failCoordinates;
    }
    return this.coordinates;
  }

  async reverseGeocode(): Promise<ReverseGeocodedPlace> {
    if (this.failReverseGeocode) {
      throw new Error('Geocoder unavailable');
    }
    return this.place;
  }

  async openInAppleMaps(params: {
    latitude: number;
    longitude: number;
    label?: string | null;
  }): Promise<void> {
    this.mapsCalls.push(params);
  }

  async openAppSettings(): Promise<void> {
    this.settingsOpened += 1;
  }
}
