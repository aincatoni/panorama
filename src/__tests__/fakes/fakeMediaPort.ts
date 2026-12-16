import { AppError } from '../../domain/errors';
import type { MediaPickOptions, MediaPort, PickedImage } from '../../ports/media';
import type { PermissionStatusResult } from '../../types/permissions';

export class FakeMediaPort implements MediaPort {
  cameraPermission: PermissionStatusResult = { granted: true, canAskAgain: true };
  libraryPermission: PermissionStatusResult = { granted: true, canAskAgain: true };
  cameraResult: PickedImage | null = {
    uri: 'file:///tmp/camera-cover.jpg',
    width: 1280,
    height: 720,
    mimeType: 'image/jpeg',
  };
  libraryResult: PickedImage | null = {
    uri: 'file:///tmp/library-cover.jpg',
    width: 1280,
    height: 720,
    mimeType: 'image/jpeg',
  };
  cameraUnavailable = false;
  lastPickOptions: MediaPickOptions | null = null;

  async getCameraPermission(): Promise<PermissionStatusResult> {
    return this.cameraPermission;
  }

  async requestCameraPermission(): Promise<PermissionStatusResult> {
    return this.cameraPermission;
  }

  async getLibraryPermission(): Promise<PermissionStatusResult> {
    return this.libraryPermission;
  }

  async requestLibraryPermission(): Promise<PermissionStatusResult> {
    return this.libraryPermission;
  }

  async launchCamera(options: MediaPickOptions): Promise<PickedImage | null> {
    this.lastPickOptions = options;
    if (this.cameraUnavailable) {
      throw new AppError('CAMERA_UNAVAILABLE');
    }
    return this.cameraResult;
  }

  async launchLibrary(options: MediaPickOptions): Promise<PickedImage | null> {
    this.lastPickOptions = options;
    return this.libraryResult;
  }
}
