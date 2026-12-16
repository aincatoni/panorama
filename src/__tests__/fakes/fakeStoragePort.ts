import type { StoragePort, UploadCoverInput } from '../../ports/storage';

export class FakeStoragePort implements StoragePort {
  readonly uploadedPaths: string[] = [];

  async uploadEventCover(input: UploadCoverInput): Promise<string> {
    this.uploadedPaths.push(input.path);
    return `https://cdn.panorama.local/event-covers/${input.path}`;
  }
}
