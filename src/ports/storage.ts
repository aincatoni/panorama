export interface UploadCoverInput {
  path: string;
  localUri: string;
  contentType: string;
}

export interface StoragePort {
  uploadEventCover(input: UploadCoverInput): Promise<string>;
}
