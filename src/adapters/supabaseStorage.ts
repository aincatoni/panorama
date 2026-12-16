import { AppError } from '../domain/errors';
import type { StoragePort, UploadCoverInput } from '../ports/storage';
import { getSupabaseClient } from './supabaseClient';

const EVENT_COVERS_BUCKET = 'event-covers';

export const supabaseStorageAdapter: StoragePort = {
  async uploadEventCover(input: UploadCoverInput): Promise<string> {
    const supabase = getSupabaseClient();
    const response = await fetch(input.localUri);
    const arrayBuffer = await response.arrayBuffer();

    const { error } = await supabase.storage
      .from(EVENT_COVERS_BUCKET)
      .upload(input.path, arrayBuffer, {
        contentType: input.contentType,
        upsert: true,
      });

    if (error) {
      throw new AppError('API_SERVER', error.message, error);
    }

    const { data } = supabase.storage
      .from(EVENT_COVERS_BUCKET)
      .getPublicUrl(input.path);

    return data.publicUrl;
  },
};
