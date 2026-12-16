import type { PermissionStatusResult } from '../types/permissions';

export interface ReverseGeocodedPlace {
  locationName: string | null;
  address: string | null;
}

export interface LocationPort {
  getForegroundPermission(): Promise<PermissionStatusResult>;
  requestForegroundPermission(): Promise<PermissionStatusResult>;
  getCurrentCoordinates(): Promise<{ latitude: number; longitude: number }>;
  reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodedPlace>;
  openInAppleMaps(params: {
    latitude: number;
    longitude: number;
    label?: string | null;
  }): Promise<void>;
  openAppSettings(): Promise<void>;
}
