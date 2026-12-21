import { describe, expect, it } from 'bun:test';
import { createGoogleCalendarAdapter } from '../adapters/googleCalendar';
import type { Event } from '../types/event';
import { createCalendarService } from '../services/calendarService';
import { createEventsService } from '../services/eventsService';
import { FakeCalendarPort } from './fakes/fakeCalendarPort';
import { FakeEventsPort } from './fakes/fakeEventsPort';
import { FakeKeyValueStore } from './fakes/fakeKeyValueStore';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeSecureStore } from './fakes/fakeSecureStore';
import { FakeStoragePort } from './fakes/fakeStoragePort';

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    organizerId: 'user-1',
    title: 'Meetup TypeScript iOS',
    description: 'Charla técnica de Expo',
    category: 'tech',
    status: 'scheduled',
    startsAt: '2026-12-20T18:00:00.000Z',
    endsAt: '2026-12-20T20:00:00.000Z',
    locationName: 'Campus Central',
    address: 'Av. Providencia 123',
    latitude: -33.44,
    longitude: -70.66,
    coverImageUrl: null,
    capacity: 40,
    isPublic: true,
    goingCount: 5,
    userAttendance: 'going',
    createdAt: '2026-12-16T00:00:00.000Z',
    updatedAt: '2026-12-16T00:00:00.000Z',
    ...overrides,
  };
}

function buildHarness() {
  const calendarPort = new FakeCalendarPort();
  const keyValueStore = new FakeKeyValueStore();
  const eventsPort = new FakeEventsPort();
  const storagePort = new FakeStoragePort();
  const logger = new FakeLogger();
  const eventsService = createEventsService({
    eventsPort,
    storagePort,
    logger,
  });
  const calendarService = createCalendarService({
    calendarPort,
    keyValueStore,
    eventsService,
    logger,
    now: () => '2026-12-16T12:00:00.000Z',
  });

  return { calendarPort, keyValueStore, eventsPort, eventsService, calendarService };
}

describe('calendarService (EventKit TDD)', () => {
  it('distingue PERMISSION_DENIED vs PERMISSION_BLOCKED al solicitar calendario (R10)', async () => {
    const { calendarPort, calendarService } = buildHarness();

    calendarPort.permission = { granted: false, canAskAgain: true };
    await expect(
      calendarService.exportEvent(makeEvent(), 'user-1')
    ).rejects.toMatchObject({ code: 'PERMISSION_DENIED' });

    calendarPort.permission = { granted: false, canAskAgain: false };
    await expect(
      calendarService.exportEvent(makeEvent(), 'user-1')
    ).rejects.toMatchObject({ code: 'PERMISSION_BLOCKED' });
  });

  it('exporta de forma idempotente usando CalendarLink y actualiza sin duplicar (R13)', async () => {
    const { calendarPort, calendarService } = buildHarness();
    const event = makeEvent();

    const first = await calendarService.exportEvent(event, 'user-1', 30);
    expect(first.action).toBe('created');
    expect(calendarPort.createCount).toBe(1);
    expect(calendarPort.updateCount).toBe(0);
    expect(calendarPort.events.size).toBe(1);

    const updatedEvent = makeEvent({ title: 'Meetup TypeScript iOS (Actualizado)' });
    const second = await calendarService.exportEvent(updatedEvent, 'user-1', 15);
    expect(second.action).toBe('updated');
    expect(second.link.externalEventId).toBe(first.link.externalEventId);
    expect(calendarPort.createCount).toBe(1);
    expect(calendarPort.updateCount).toBe(1);
    expect(calendarPort.events.size).toBe(1);
    expect(calendarPort.events.get(first.link.externalEventId)?.title).toBe(
      'Meetup TypeScript iOS (Actualizado)'
    );
  });

  it('recrea el evento si el externalEventId guardado ya fue borrado en EventKit', async () => {
    const { calendarPort, calendarService } = buildHarness();
    const event = makeEvent();

    const first = await calendarService.exportEvent(event, 'user-1');
    calendarPort.events.delete(first.link.externalEventId);

    const second = await calendarService.exportEvent(event, 'user-1');
    expect(second.action).toBe('created');
    expect(second.link.externalEventId).not.toBe(first.link.externalEventId);
    expect(calendarPort.events.size).toBe(1);
  });

  it('importa eventos seguros desde EventKit, bloquea duplicados y aísla por userId (R4, R14)', async () => {
    const { calendarPort, calendarService, eventsService } = buildHarness();

    const external = {
      externalEventId: 'ios-ext-99',
      calendarId: 'ios-default-cal',
      title: 'Clase de Swift & Expo',
      notes: 'Laboratorio 3',
      location: 'Sede Providencia',
      startsAt: '2026-12-22T14:00:00.000Z',
      endsAt: '2026-12-22T16:00:00.000Z',
    };
    calendarPort.upcomingEvents = [external];

    const list = await calendarService.listUpcomingExternalEvents(
      '2026-12-20T00:00:00.000Z',
      '2026-12-30T00:00:00.000Z'
    );
    expect(list).toHaveLength(1);

    const imported = await calendarService.importExternalEvent(external, 'user-1');
    expect(imported.title).toBe('Clase de Swift & Expo');
    const stored = await eventsService.listEvents({ organizerId: 'user-1' }, 'user-1');
    expect(stored.items).toHaveLength(1);

    // Segundo intento para el mismo usuario debe rechazar duplicado
    await expect(
      calendarService.importExternalEvent(external, 'user-1')
    ).rejects.toMatchObject({ code: 'API_VALIDATION' });

    // Aislamiento por userId (R4): otro usuario no ve los links de user-1
    const linksUser2 = await calendarService.getLinks('user-2');
    expect(linksUser2).toHaveLength(0);
  });

  it('rechaza importación con título o rango de fechas inválido (R14)', async () => {
    const { calendarService } = buildHarness();

    await expect(
      calendarService.importExternalEvent(
        {
          externalEventId: 'bad-1',
          calendarId: 'cal-1',
          title: 'ab',
          notes: '',
          location: null,
          startsAt: '2026-12-22T14:00:00.000Z',
          endsAt: '2026-12-22T16:00:00.000Z',
        },
        'user-1'
      )
    ).rejects.toMatchObject({ code: 'API_VALIDATION' });

    await expect(
      calendarService.importExternalEvent(
        {
          externalEventId: 'bad-2',
          calendarId: 'cal-1',
          title: 'Evento invertido',
          notes: '',
          location: null,
          startsAt: '2026-12-22T16:00:00.000Z',
          endsAt: '2026-12-22T14:00:00.000Z',
        },
        'user-1'
      )
    ).rejects.toMatchObject({ code: 'API_VALIDATION' });
  });
});

describe('calendarService (Google Calendar TDD - R13, R14)', () => {
  it('exporta idempotente con provider google_calendar y coexiste con ios_eventkit sin sobrescribirse (R13)', async () => {
    const keyValueStore = new FakeKeyValueStore();
    const eventsPort = new FakeEventsPort();
    const storagePort = new FakeStoragePort();
    const logger = new FakeLogger();
    const eventsService = createEventsService({ eventsPort, storagePort, logger });

    const iosPort = new FakeCalendarPort('ios_eventkit');
    const googlePort = new FakeCalendarPort('google_calendar');

    const iosService = createCalendarService({
      calendarPort: iosPort,
      keyValueStore,
      eventsService,
      logger,
      now: () => '2026-12-16T12:00:00.000Z',
    });
    const googleService = createCalendarService({
      calendarPort: googlePort,
      keyValueStore,
      eventsService,
      logger,
      now: () => '2026-12-16T12:05:00.000Z',
    });

    const event = makeEvent();
    const iosExport = await iosService.exportEvent(event, 'user-1');
    const googleFirst = await googleService.exportEvent(event, 'user-1', 30);
    expect(googleFirst.action).toBe('created');
    expect(googleFirst.link.provider).toBe('google_calendar');
    expect(iosExport.link.provider).toBe('ios_eventkit');

    const googleSecond = await googleService.exportEvent(
      makeEvent({ title: 'Meetup Editado' }),
      'user-1',
      15
    );
    expect(googleSecond.action).toBe('updated');
    expect(googleSecond.link.externalEventId).toBe(googleFirst.link.externalEventId);

    const allLinks = await googleService.getLinks('user-1');
    expect(allLinks).toHaveLength(2);
    expect(allLinks.map((l) => l.provider).sort()).toEqual([
      'google_calendar',
      'ios_eventkit',
    ]);

    // Si se borra externamente, recrea
    googlePort.events.delete(googleFirst.link.externalEventId);
    const googleRecreated = await googleService.exportEvent(event, 'user-1');
    expect(googleRecreated.action).toBe('created');
    expect(googleRecreated.link.externalEventId).not.toBe(
      googleFirst.link.externalEventId
    );
  });

  it('importa desde google_calendar rechazando duplicados y aislando por userId (R4, R14)', async () => {
    const keyValueStore = new FakeKeyValueStore();
    const eventsPort = new FakeEventsPort();
    const storagePort = new FakeStoragePort();
    const logger = new FakeLogger();
    const eventsService = createEventsService({ eventsPort, storagePort, logger });
    const googlePort = new FakeCalendarPort('google_calendar');

    const googleService = createCalendarService({
      calendarPort: googlePort,
      keyValueStore,
      eventsService,
      logger,
    });

    const external = {
      externalEventId: 'g-ext-100',
      calendarId: 'primary',
      title: 'Workshop Google Calendar',
      notes: 'OAuth PKCE',
      location: 'Remoto',
      startsAt: '2026-12-24T15:00:00.000Z',
      endsAt: '2026-12-24T17:00:00.000Z',
    };

    const imported = await googleService.importExternalEvent(external, 'user-1');
    expect(imported.title).toBe('Workshop Google Calendar');

    await expect(
      googleService.importExternalEvent(external, 'user-1')
    ).rejects.toMatchObject({ code: 'API_VALIDATION' });

    expect(await googleService.getLinks('user-2')).toHaveLength(0);
  });

  it('demuestra polimorfismo end-to-end inyectando createGoogleCalendarAdapter en createCalendarService', async () => {
    const secureStore = new FakeSecureStore();
    const keyValueStore = new FakeKeyValueStore();
    const eventsPort = new FakeEventsPort();
    const storagePort = new FakeStoragePort();
    const logger = new FakeLogger();
    const eventsService = createEventsService({ eventsPort, storagePort, logger });

    const googleAdapter = createGoogleCalendarAdapter({
      clientId: '99999-test.apps.googleusercontent.com',
      secureStore,
      logger,
      oauthBroker: {
        async authorize() {
          return {
            accessToken: 'tok-e2e',
            refreshToken: 'ref-e2e',
            expiresAt: Date.now() + 3_600_000,
          };
        },
        async refresh(_c, refreshToken) {
          return {
            accessToken: 'tok-e2e-2',
            refreshToken,
            expiresAt: Date.now() + 3_600_000,
          };
        },
        async revoke() {},
      },
      fetchImpl: async (_input, init) => {
        if (init?.method === 'POST') {
          return new Response(JSON.stringify({ id: 'g-poly-1' }), { status: 200 });
        }
        return new Response(JSON.stringify({ id: 'g-poly-1', status: 'confirmed' }), {
          status: 200,
        });
      },
    });

    await googleAdapter.connect();

    const service = createCalendarService({
      calendarPort: googleAdapter,
      keyValueStore,
      eventsService,
      logger,
    });

    const exported = await service.exportEvent(makeEvent(), 'user-1', 20);
    expect(exported.action).toBe('created');
    expect(exported.link.provider).toBe('google_calendar');
    expect(exported.link.externalEventId).toBe('g-poly-1');
  });

  it('syncIfLinked no hace nada si el evento no está vinculado y no solicita permisos si fueron revocados', async () => {
    const keyValueStore = new FakeKeyValueStore();
    const eventsPort = new FakeEventsPort();
    const storagePort = new FakeStoragePort();
    const logger = new FakeLogger();
    const eventsService = createEventsService({ eventsPort, storagePort, logger });

    const iosPort = new FakeCalendarPort('ios_eventkit');
    const googlePort = new FakeCalendarPort('google_calendar');

    let iosRequestCalls = 0;
    const originalIosRequest = iosPort.requestPermission.bind(iosPort);
    iosPort.requestPermission = async () => {
      iosRequestCalls += 1;
      return originalIosRequest();
    };

    const iosService = createCalendarService({
      calendarPort: iosPort,
      keyValueStore,
      eventsService,
      logger,
    });
    const googleService = createCalendarService({
      calendarPort: googlePort,
      keyValueStore,
      eventsService,
      logger,
    });

    const event = makeEvent();
    // Sin vínculo previo: retorna null sin pedir permisos ni crear eventos
    expect(await iosService.syncIfLinked(event, 'user-1', 30)).toBeNull();
    expect(iosRequestCalls).toBe(0);
    expect(iosPort.createCount).toBe(0);

    // Vinculado a ambos calendarios
    await iosService.exportEvent(event, 'user-1', 30);
    await googleService.exportEvent(event, 'user-1', 30);

    // Si el permiso iOS fue revocado, syncIfLinked retorna null sin invocar requestPermission
    iosPort.permission = { granted: false, canAskAgain: false };
    expect(
      await iosService.syncIfLinked(
        makeEvent({ startsAt: '2026-12-21T19:00:00.000Z', endsAt: '2026-12-21T20:00:00.000Z' }),
        'user-1',
        15
      )
    ).toBeNull();
    expect(iosRequestCalls).toBe(0);
    expect(iosPort.updateCount).toBe(0);

    // Con permiso activo, ambos actualizan en su lugar
    iosPort.permission = { granted: true, canAskAgain: true };
    const edited = makeEvent({
      title: 'Meetup Reprogramado',
      startsAt: '2026-12-21T19:00:00.000Z',
      endsAt: '2026-12-21T20:00:00.000Z',
    });
    const iosSynced = await iosService.syncIfLinked(edited, 'user-1', 15);
    const googleSynced = await googleService.syncIfLinked(edited, 'user-1', 15);

    expect(iosSynced?.action).toBe('updated');
    expect(googleSynced?.action).toBe('updated');
    expect(iosPort.updateCount).toBe(1);
    expect(googlePort.updateCount).toBe(1);
  });
});
