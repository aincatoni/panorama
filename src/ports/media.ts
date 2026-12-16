import type { PermissionStatusResult } from '../types/permissions';

export interface PickedImage {
  uri: string;
  width?: number;
  height?: number;
  mimeType?: string | null;
}

export interface MediaPickOptions {
  quality: number;
  allowsEditing?: boolean;
  aspect?: [number, number];
}

export interface MediaPort {
  getCameraPermission(): Promise<PermissionStatusResult>;
  requestCameraPermission(): Promise<PermissionStatusResult>;
  getLibraryPermission(): Promise<PermissionStatusResult>;
  requestLibraryPermission(): Promise<PermissionStatusResult>;
  launchCamera(options: MediaPickOptions): Promise<PickedImage | null>;
  launchLibrary(options: MediaPickOptions): Promise<PickedImage | null>;
}
