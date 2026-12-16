import * as Location from 'expo-location';
import { Linking } from 'react-native';
import { AppError } from '../domain/errors';
import type { LocationPort, ReverseGeocodedPlace } from '../ports/location';
import type { PermissionStatusResult } from '../types/permissions';

function mapPermission(res: Location.LocationPermissionResponse): PermissionStatusResult {
  return {
    granted: res.granted,
    canAskAgain: res.canAskAgain,
  };
}

export const expoLocationAdapter: LocationPort = {
  async getForegroundPermission() {
    const res = await Location.getForegroundPermissionsAsync();
    return mapPermission(res);
  },

  async requestForegroundPermission() {
    const res = await Location.requestForegroundPermissionsAsync();
    return mapPermission(res);
  },

  async getCurrentCoordinates() {
    const position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
  },

  async reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodedPlace> {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    const first = results[0];
    if (!first) {
      return { locationName: null, address: null };
    }

    const locationName = first.name ?? first.street ?? first.district ?? null;
    const parts = [
      first.street && first.streetNumber
        ? `${first.street} ${first.streetNumber}`
        : first.street,
      first.city ?? first.subregion,
      first.region,
    ].filter((part): part is string => Boolean(part && part.trim().length > 0));

    return {
      locationName,
      address: parts.length > 0 ? parts.join(', ') : locationName,
    };
  },

  async openInAppleMaps({ latitude, longitude, label }) {
    const encodedLabel = encodeURIComponent(label?.trim() || 'Destino');
    const nativeUrl = `maps://?ll=${latitude},${longitude}&q=${encodedLabel}`;
    const webUrl = `https://maps.apple.com/?ll=${latitude},${longitude}&q=${encodedLabel}`;

    const supported = await Linking.canOpenURL(nativeUrl);
    if (supported) {
      await Linking.openURL(nativeUrl);
      return;
    }

    const webSupported = await Linking.canOpenURL(webUrl);
    if (webSupported) {
      await Linking.openURL(webUrl);
      return;
    }

    throw new AppError('LOCATION_UNAVAILABLE', 'No se pudo abrir Apple Maps.');
  },

  async openAppSettings() {
    await Linking.openSettings();
  },
};
