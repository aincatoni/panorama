import { asyncStorageStore } from './adapters/asyncStorageStore';
import { devLogger } from './adapters/devLogger';
import { secureSessionStore } from './adapters/secureSessionStore';
import { supabaseAuthAdapter } from './adapters/supabaseAuth';
import { supabaseEventsAdapter } from './adapters/supabaseEvents';
import { supabaseStorageAdapter } from './adapters/supabaseStorage';
import { createAuthService } from './services/authService';
import { createEventsService } from './services/eventsService';

export const appContainer = {
  secureStore: secureSessionStore,
  keyValueStore: asyncStorageStore,
  logger: devLogger,
  authService: createAuthService({
    authPort: supabaseAuthAdapter,
    secureStore: secureSessionStore,
    keyValueStore: asyncStorageStore,
    logger: devLogger,
  }),
  eventsService: createEventsService({
    eventsPort: supabaseEventsAdapter,
    storagePort: supabaseStorageAdapter,
    logger: devLogger,
  }),
};
