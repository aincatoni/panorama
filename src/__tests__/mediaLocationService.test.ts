import { describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import { buildCoverStoragePath } from '../domain/validators';
import { createLocationService } from '../services/locationService';
import { COVER_IMAGE_QUALITY, createMediaService } from '../services/mediaService';
import { FakeLocationPort } from './fakes/fakeLocationPort';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeMediaPort } from './fakes/fakeMediaPort';

describe('locationService & mediaService (TDD)', () => {
  it('maneja permisos incrementales whenInUse y captura ubicación con geocodificación inversa (R10, R11)', async () => {
    const locationPort = new FakeLocationPort();
    const logger = new FakeLogger();
    const service = createLocationService({ locationPort, logger });

    expect(await service.getPermissionStatus()).toEqual({
      granted: true,
      canAskAgain: true,
    });

    const captured = await service.captureCurrentLocation();
    expect(captured).toEqual({
      latitude: -33.4489,
      longitude: -70.6693,
      locationName: 'Plaza de Armas',
      address: 'Plaza de Armas, Santiago',
    });

    locationPort.permission = { granted: false, canAskAgain: true };
    await expect(service.captureCurrentLocation()).rejects.toMatchObject({
      code: 'PERMISSION_DENIED',
    });

    locationPort.permission = { granted: false, canAskAgain: false };
    await expect(service.captureCurrentLocation()).rejects.toMatchObject({
      code: 'PERMISSION_BLOCKED',
    });

    await service.openSettings();
    expect(locationPort.settingsOpened).toBe(1);
  });

  it('degrada geocodificación fallida y descarta coordenadas inválidas (LOCATION_UNAVAILABLE)', async () => {
    const locationPort = new FakeLocationPort();
    const logger = new FakeLogger();
    const service = createLocationService({ locationPort, logger });

    locationPort.failReverseGeocode = true;
    const withoutAddress = await service.captureCurrentLocation();
    expect(withoutAddress.latitude).toBe(-33.4489);
    expect(withoutAddress.locationName).toBeNull();
    expect(withoutAddress.address).toBeNull();

    locationPort.coordinates = { latitude: Number.NaN, longitude: -70.66 };
    await expect(service.captureCurrentLocation()).rejects.toMatchObject({
      code: 'LOCATION_UNAVAILABLE',
    });

    await service.openDirectionsInAppleMaps(-33.45, -70.67, 'Campus');
    expect(locationPort.mapsCalls).toHaveLength(1);
    await expect(service.openDirectionsInAppleMaps(120, -70.67)).rejects.toMatchObject({
      code: 'LOCATION_UNAVAILABLE',
    });
  });

  it('captura y selecciona portada con compresión quality 0.7 (R17) y fallback sin cámara (R12)', async () => {
    const mediaPort = new FakeMediaPort();
    const logger = new FakeLogger();
    const service = createMediaService({ mediaPort, logger });

    expect(await service.getCameraPermissionStatus()).toEqual({
      granted: true,
      canAskAgain: true,
    });
    expect(await service.getLibraryPermissionStatus()).toEqual({
      granted: true,
      canAskAgain: true,
    });

    expect(COVER_IMAGE_QUALITY).toBe(0.7);

    const fromCamera = await service.pickFromCamera();
    expect(fromCamera.uri).toBe('file:///tmp/camera-cover.jpg');
    expect(mediaPort.lastPickOptions?.quality).toBe(0.7);

    mediaPort.cameraUnavailable = true;
    await expect(service.pickFromCamera()).rejects.toMatchObject({
      code: 'CAMERA_UNAVAILABLE',
    });

    const fromLibrary = await service.pickFromLibrary();
    expect(fromLibrary.uri).toBe('file:///tmp/library-cover.jpg');
    expect(mediaPort.lastPickOptions?.quality).toBe(0.7);
  });

  it('maneja cancelación (CAPTURE_CANCELLED), permisos y anti path traversal (R10, R20)', async () => {
    const mediaPort = new FakeMediaPort();
    const logger = new FakeLogger();
    const service = createMediaService({ mediaPort, logger });

    mediaPort.libraryResult = null;
    await expect(service.pickFromLibrary()).rejects.toMatchObject({
      code: 'CAPTURE_CANCELLED',
    });

    mediaPort.libraryResult = { uri: 'file:///tmp/../secret.jpg' };
    await expect(service.pickFromLibrary()).rejects.toMatchObject({
      code: 'API_VALIDATION',
    });

    mediaPort.libraryPermission = { granted: false, canAskAgain: false };
    await expect(service.pickFromLibrary()).rejects.toMatchObject({
      code: 'PERMISSION_BLOCKED',
    });

    expect(() => buildCoverStoragePath('../evil', 'evt-1')).toThrow(AppError);
  });
});
