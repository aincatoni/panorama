import type { AttendanceStatus, Event } from '../types/event';
import { AppError } from './errors';

export function isEventOwner(event: Pick<Event, 'organizerId'>, userId: string): boolean {
  return event.organizerId === userId;
}

export function assertEventOwner(
  event: Pick<Event, 'organizerId'>,
  userId: string
): void {
  if (!isEventOwner(event, userId)) {
    throw new AppError('FORBIDDEN_OWNER_ONLY');
  }
}

export function canConfirmGoing(
  event: Pick<Event, 'status' | 'capacity' | 'goingCount' | 'userAttendance'>
): boolean {
  if (event.status !== 'scheduled') {
    return false;
  }
  if (event.userAttendance === 'going') {
    return true;
  }
  if (event.capacity !== null && event.goingCount >= event.capacity) {
    return false;
  }
  return true;
}

export function assertCanConfirmGoing(
  event: Pick<Event, 'status' | 'capacity' | 'goingCount' | 'userAttendance'>
): void {
  if (event.status !== 'scheduled') {
    throw new AppError(
      'API_VALIDATION',
      'No es posible confirmar asistencia a un evento cancelado o finalizado.'
    );
  }
  if (!canConfirmGoing(event)) {
    throw new AppError(
      'API_VALIDATION',
      'Este evento alcanzó su cupo máximo de asistentes.'
    );
  }
}

export function filterSimilarEvents(
  candidates: Event[],
  currentEvent: Pick<Event, 'id' | 'category'>,
  limit = 3
): Event[] {
  return candidates
    .filter(
      (candidate) =>
        candidate.id !== currentEvent.id &&
        candidate.isPublic &&
        candidate.status === 'scheduled' &&
        candidate.category === currentEvent.category
    )
    .slice(0, limit);
}

export function computeUpdatedGoingCount(
  currentCount: number,
  previousStatus: AttendanceStatus | null,
  nextStatus: AttendanceStatus
): number {
  const wasGoing = previousStatus === 'going';
  const willGo = nextStatus === 'going';
  if (wasGoing === willGo) {
    return Math.max(0, currentCount);
  }
  if (willGo) {
    return Math.max(0, currentCount) + 1;
  }
  return Math.max(0, currentCount - 1);
}

/** Formatea el contador de asistentes respetando singular/plural en español. */
export function formatAttendeesCount(
  goingCount: number,
  capacity?: number | null
): string {
  if (capacity !== null && capacity !== undefined) {
    return `${goingCount} / ${capacity} ${capacity === 1 ? 'asistente' : 'asistentes'}`;
  }
  return `${goingCount} ${goingCount === 1 ? 'asistente' : 'asistentes'}`;
}
