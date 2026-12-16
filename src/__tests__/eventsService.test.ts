import { beforeEach, describe, expect, it } from 'bun:test';
import { AppError } from '../domain/errors';
import { createEventsService } from '../services/eventsService';
import type { Event } from '../types/event';
import { FakeEventsPort } from './fakes/fakeEventsPort';
import { FakeLogger } from './fakes/fakeLogger';
import { FakeStoragePort } from './fakes/fakeStoragePort';

function makeSeededEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'evt-1',
    organizerId: 'user-owner',
    title: 'Workshop Swift & RN',
    description: 'Sesión práctica iOS',
    category: 'tech',
    status: 'scheduled',
    startsAt: '2026-12-21T18:00:00.000Z',
    endsAt: '2026-12-21T20:00:00.000Z',
    locationName: 'Auditorio',
    address: 'Santiago Centro',
    latitude: -33.4489,
    longitude: -70.6693,
    coverImageUrl: null,
    capacity: 2,
    isPublic: true,
    goingCount: 1,
    userAttendance: null,
    createdAt: '2026-12-15T10:00:00.000Z',
    updatedAt: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('EventsService (R2, R3, R6, R7, R8, R9, R20, SEC-03, SEC-04)', () => {
  let eventsPort: FakeEventsPort;
  let storagePort: FakeStoragePort;
  let logger: FakeLogger;

  beforeEach(() => {
    eventsPort = new FakeEventsPort();
    storagePort = new FakeStoragePort();
    logger = new FakeLogger();
  });

  it('valida fechas y capacidad al crear evento (R6, R7)', async () => {
    const service = createEventsService({ eventsPort, storagePort, logger });

    await expect(
      service.createEvent(
        {
          title: 'Evento inválido',
          category: 'tech',
          startsAt: '2026-12-21T20:00:00.000Z',
          endsAt: '2026-12-21T18:00:00.000Z',
        },
        'user-owner'
      )
    ).rejects.toThrow(AppError);

    const created = await service.createEvent(
      {
        title: '  Evento válido  ',
        category: 'tech',
        startsAt: '2026-12-21T18:00:00.000Z',
        endsAt: '2026-12-21T20:00:00.000Z',
        capacity: 50,
      },
      'user-owner'
    );
    expect(created.title).toBe('Evento válido');
    expect(created.capacity).toBe(50);
  });

  it('SEC-03: bloquea update, cancel, delete y uploadCover si no es el organizador (R3)', async () => {
    eventsPort.seedEvent(makeSeededEvent());
    const service = createEventsService({ eventsPort, storagePort, logger });

    for (const action of [
      () => service.updateEvent('evt-1', { title: 'Hack' }, 'other-user'),
      () => service.cancelEvent('evt-1', 'other-user'),
      () => service.deleteEvent('evt-1', 'other-user'),
      () =>
        service.uploadCover(
          'evt-1',
          'other-user',
          'file:///tmp/photo.jpg'
        ),
    ]) {
      let capturedError: unknown;
      try {
        await action();
      } catch (err) {
        capturedError = err;
      }
      expect(capturedError).toBeInstanceOf(AppError);
      expect((capturedError as AppError).code).toBe('FORBIDDEN_OWNER_ONLY');
    }
  });

  it('cancela un evento sin eliminarlo preservando su registro (R8)', async () => {
    eventsPort.seedEvent(makeSeededEvent());
    const service = createEventsService({ eventsPort, storagePort, logger });

    const cancelled = await service.cancelEvent('evt-1', 'user-owner');
    expect(cancelled.status).toBe('cancelled');
    const fetched = await service.getEventById('evt-1', 'user-owner');
    expect(fetched.status).toBe('cancelled');
  });

  it('permite al organizador listar, actualizar y eliminar su evento', async () => {
    eventsPort.seedEvent(makeSeededEvent());
    const service = createEventsService({ eventsPort, storagePort, logger });

    const list = await service.listEvents({ category: 'tech' }, 'user-owner');
    expect(list.items).toHaveLength(1);

    const updated = await service.updateEvent(
      'evt-1',
      {
        title: '  Workshop Actualizado  ',
        description: 'Nueva descripción',
        startsAt: '2026-12-22T18:00:00.000Z',
        endsAt: '2026-12-22T21:00:00.000Z',
        capacity: 30,
      },
      'user-owner'
    );
    expect(updated.title).toBe('Workshop Actualizado');
    expect(updated.capacity).toBe(30);

    await service.deleteEvent('evt-1', 'user-owner');
    await expect(service.getEventById('evt-1', 'user-owner')).rejects.toThrow(
      AppError
    );
  });

  it('controla cupo máximo y estado al confirmar RSVP (R7, R9)', async () => {
    eventsPort.seedEvent(makeSeededEvent({ capacity: 1, goingCount: 1 }));
    const service = createEventsService({ eventsPort, storagePort, logger });

    await expect(
      service.setAttendance('evt-1', 'user-2', 'going')
    ).rejects.toThrow(AppError);

    const interested = await service.setAttendance('evt-1', 'user-2', 'interested');
    expect(interested.userAttendance).toBe('interested');
    expect(interested.goingCount).toBe(1);
  });

  it('retorna hasta 3 eventos similares públicos y programados (R2)', async () => {
    const main = makeSeededEvent({ id: 'evt-main', category: 'music' });
    eventsPort.seedEvent(main);
    eventsPort.seedEvent(makeSeededEvent({ id: 'evt-a', category: 'music' }));
    eventsPort.seedEvent(makeSeededEvent({ id: 'evt-b', category: 'music' }));
    eventsPort.seedEvent(makeSeededEvent({ id: 'evt-c', category: 'music' }));
    eventsPort.seedEvent(makeSeededEvent({ id: 'evt-d', category: 'music' }));
    eventsPort.seedEvent(
      makeSeededEvent({ id: 'evt-priv', category: 'music', isPublic: false })
    );

    const service = createEventsService({ eventsPort, storagePort, logger });
    const similar = await service.getSimilarEvents(main, 'user-other');
    expect(similar).toHaveLength(3);
    expect(similar.every((e) => e.id !== 'evt-main' && e.isPublic)).toBe(true);
  });

  it('SEC-04: sube portada usando ruta sanitizada <userId>/<eventId>.jpg (R20)', async () => {
    eventsPort.seedEvent(makeSeededEvent({ id: 'evt-1', organizerId: 'user-owner' }));
    eventsPort.seedEvent(
      makeSeededEvent({ id: '../evil', organizerId: 'user-owner' })
    );
    const service = createEventsService({ eventsPort, storagePort, logger });

    const updated = await service.uploadCover(
      'evt-1',
      'user-owner',
      'file:///tmp/cover.jpg'
    );
    expect(storagePort.uploadedPaths).toEqual(['user-owner/evt-1.jpg']);
    expect(updated.coverImageUrl).toBe(
      'https://cdn.panorama.local/event-covers/user-owner/evt-1.jpg'
    );

    await expect(
      service.uploadCover('../evil', 'user-owner', 'file:///tmp/cover.jpg')
    ).rejects.toThrow(AppError);
  });
});
