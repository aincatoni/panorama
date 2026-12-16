import { asyncStorageStore } from './adapters/asyncStorageStore';
import { devLogger } from './adapters/devLogger';
import { expoCalendarAdapter } from './adapters/expoCalendar';
import { expoHapticsAdapter } from './adapters/expoHaptics';
import { expoImagePickerAdapter } from './adapters/expoImagePicker';
import { expoLocationAdapter } from './adapters/expoLocation';
import { openMeteoWeatherAdapter } from './adapters/openMeteoWeather';
import { secureSessionStore } from './adapters/secureSessionStore';
import { supabaseAuthAdapter } from './adapters/supabaseAuth';
import { supabaseEventsAdapter } from './adapters/supabaseEvents';
import { supabaseStorageAdapter } from './adapters/supabaseStorage';
import { createAuthService } from './services/authService';
import { createCalendarService } from './services/calendarService';
import { createEventsService } from './services/eventsService';
import { createLocationService } from './services/locationService';
import { createMediaService } from './services/mediaService';
import { createWeatherService } from './services/weatherService';

const eventsService = createEventsService({
  eventsPort: supabaseEventsAdapter,
  storagePort: supabaseStorageAdapter,
  logger: devLogger,
});

export const appContainer = {
  secureStore: secureSessionStore,
  keyValueStore: asyncStorageStore,
  logger: devLogger,
  haptics: expoHapticsAdapter,
  authService: createAuthService({
    authPort: supabaseAuthAdapter,
    secureStore: secureSessionStore,
    keyValueStore: asyncStorageStore,
    logger: devLogger,
  }),
  eventsService,
  weatherService: createWeatherService({
    weatherPort: openMeteoWeatherAdapter,
    logger: devLogger,
  }),
  locationService: createLocationService({
    locationPort: expoLocationAdapter,
    logger: devLogger,
  }),
  mediaService: createMediaService({
    mediaPort: expoImagePickerAdapter,
    logger: devLogger,
  }),
  calendarService: createCalendarService({
    calendarPort: expoCalendarAdapter,
    keyValueStore: asyncStorageStore,
    eventsService,
    logger: devLogger,
  }),
};
