import { AppError, isAppError } from '../domain/errors';
import type { LoggerPort } from '../ports/logger';
import type { MediaPort, PickedImage } from '../ports/media';
import type { PermissionStatusResult } from '../types/permissions';

export const COVER_IMAGE_QUALITY = 0.7;

const CONTROL_CHARS_REGEX = /[\u0000-\u001F\u007F]/;

export interface MediaServiceDeps {
  mediaPort: MediaPort;
  logger: LoggerPort;
}

export interface MediaService {
  getCameraPermissionStatus(): Promise<PermissionStatusResult>;
  getLibraryPermissionStatus(): Promise<PermissionStatusResult>;
  pickFromCamera(): Promise<PickedImage>;
  pickFromLibrary(): Promise<PickedImage>;
}

function sanitizeLocalImageUri(uri: string): string {
  const trimmed = uri.trim();
  if (
    trimmed.length === 0 ||
    trimmed.includes('..') ||
    trimmed.includes('\\') ||
    CONTROL_CHARS_REGEX.test(trimmed)
  ) {
    throw new AppError('API_VALIDATION', 'Ruta de imagen inválida.');
  }
  return trimmed;
}

export function createMediaService(deps: MediaServiceDeps): MediaService {
  async function ensurePermission(
    getFn: () => Promise<PermissionStatusResult>,
    requestFn: () => Promise<PermissionStatusResult>
  ): Promise<void> {
    const current = await getFn();
    if (current.granted) {
      return;
    }
    const requested = await requestFn();
    if (requested.granted) {
      return;
    }
    throw new AppError(
      requested.canAskAgain ? 'PERMISSION_DENIED' : 'PERMISSION_BLOCKED'
    );
  }

  return {
    getCameraPermissionStatus() {
      return deps.mediaPort.getCameraPermission();
    },

    getLibraryPermissionStatus() {
      return deps.mediaPort.getLibraryPermission();
    },

    async pickFromCamera() {
      await ensurePermission(
        () => deps.mediaPort.getCameraPermission(),
        () => deps.mediaPort.requestCameraPermission()
      );

      let result: PickedImage | null;
      try {
        result = await deps.mediaPort.launchCamera({
          quality: COVER_IMAGE_QUALITY,
          allowsEditing: true,
          aspect: [16, 9],
        });
      } catch (err) {
        if (isAppError(err)) {
          throw err;
        }
        deps.logger.log('warn', 'media', 'Cámara no disponible', {
          error: err instanceof Error ? err.message : String(err),
        });
        throw new AppError('CAMERA_UNAVAILABLE', undefined, err);
      }

      if (!result) {
        throw new AppError('CAPTURE_CANCELLED');
      }

      return {
        ...result,
        uri: sanitizeLocalImageUri(result.uri),
      };
    },

    async pickFromLibrary() {
      await ensurePermission(
        () => deps.mediaPort.getLibraryPermission(),
        () => deps.mediaPort.requestLibraryPermission()
      );

      const result = await deps.mediaPort.launchLibrary({
        quality: COVER_IMAGE_QUALITY,
        allowsEditing: true,
        aspect: [16, 9],
      });

      if (!result) {
        throw new AppError('CAPTURE_CANCELLED');
      }

      return {
        ...result,
        uri: sanitizeLocalImageUri(result.uri),
      };
    },
  };
}
