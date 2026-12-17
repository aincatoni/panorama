import type { CreateEventInput } from '../types/event';
import { AppError } from './errors';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_SEGMENT_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function validateEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new AppError('API_VALIDATION', 'Ingresa un correo electrónico válido');
  }
  return normalized;
}

export function validatePassword(password: string): string {
  if (password.length < 6 || password.length > 72) {
    throw new AppError(
      'API_VALIDATION',
      'La contraseña debe tener entre 6 y 72 caracteres'
    );
  }
  return password;
}

export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string
): void {
  if (password !== confirmPassword) {
    throw new AppError('API_VALIDATION', 'Las contraseñas no coinciden');
  }
}

export function validateDisplayName(displayName: string): string {
  const trimmed = displayName.trim();
  if (trimmed.length < 2 || trimmed.length > 50) {
    throw new AppError('API_VALIDATION', 'Ingresa un nombre entre 2 y 50 caracteres');
  }
  return trimmed;
}

export function validateEventTitle(title: string): string {
  const trimmed = title.trim();
  if (trimmed.length < 3 || trimmed.length > 80) {
    throw new AppError('API_VALIDATION', 'Ingresa un título entre 3 y 80 caracteres');
  }
  return trimmed;
}

export function validateEventDescription(description: string | undefined): string {
  const trimmed = (description ?? '').trim();
  if (trimmed.length > 500) {
    throw new AppError('API_VALIDATION', 'Máximo 500 caracteres');
  }
  return trimmed;
}

export function validateDateRange(
  startsAt: string,
  endsAt: string
): { startsAt: string; endsAt: string } {
  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(endsAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
    throw new AppError(
      'API_VALIDATION',
      'La fecha de término debe ser posterior al inicio'
    );
  }
  return { startsAt, endsAt };
}

export function validateCapacity(capacity: number | null | undefined): number | null {
  if (capacity === null || capacity === undefined) {
    return null;
  }
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5000) {
    throw new AppError('API_VALIDATION', 'Ingresa un cupo válido (mínimo 1)');
  }
  return capacity;
}

export function validateCoordinates(
  latitude: number,
  longitude: number
): { latitude: number; longitude: number } {
  const validLat = Number.isFinite(latitude) && latitude >= -90 && latitude <= 90;
  const validLon = Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
  if (!validLat || !validLon) {
    throw new AppError('LOCATION_UNAVAILABLE');
  }
  return { latitude, longitude };
}

export function validateEventInput(input: CreateEventInput): CreateEventInput {
  const title = validateEventTitle(input.title);
  const description = validateEventDescription(input.description);
  const { startsAt, endsAt } = validateDateRange(input.startsAt, input.endsAt);
  const capacity = validateCapacity(input.capacity);

  let latitude: number | null = null;
  let longitude: number | null = null;
  if (input.latitude !== null && input.latitude !== undefined && input.longitude !== null && input.longitude !== undefined) {
    const coords = validateCoordinates(input.latitude, input.longitude);
    latitude = coords.latitude;
    longitude = coords.longitude;
  }

  return {
    ...input,
    title,
    description,
    startsAt,
    endsAt,
    capacity,
    latitude,
    longitude,
    isPublic: input.isPublic ?? true,
  };
}

function assertSafeStorageSegment(segment: string): string {
  if (
    !SAFE_SEGMENT_REGEX.test(segment) ||
    segment.includes('..') ||
    segment.includes('/') ||
    segment.includes('\\')
  ) {
    throw new AppError('API_VALIDATION', 'Ruta de archivo inválida.');
  }
  return segment;
}

export function buildCoverStoragePath(userId: string, eventId: string): string {
  const safeUser = assertSafeStorageSegment(userId);
  const safeEvent = assertSafeStorageSegment(eventId);
  return `${safeUser}/${safeEvent}.jpg`;
}

export function assertHttpsUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch (err) {
    throw new AppError('API_VALIDATION', 'La URL debe ser válida y usar HTTPS.', err);
  }
  if (parsed.protocol !== 'https:') {
    throw new AppError('API_VALIDATION', 'Solo se permiten URLs seguras HTTPS.');
  }
  return parsed.toString();
}
