import type { AppErrorCode } from '../types/errors';

export const ERROR_MESSAGES: Record<AppErrorCode, string> = {
  AUTH_INVALID_CREDENTIALS: 'Correo o contraseña incorrectos.',
  AUTH_EMAIL_TAKEN: 'Ya existe una cuenta registrada con este correo.',
  AUTH_EXPIRED: 'Tu sesión expiró. Inicia sesión nuevamente.',
  FORBIDDEN_OWNER_ONLY: 'Solo el organizador puede modificar este evento.',
  NETWORK_OFFLINE: 'Sin conexión a internet. Mostrando datos disponibles.',
  NETWORK_TIMEOUT: 'La solicitud tardó demasiado. Intenta nuevamente.',
  API_ABORTED: 'La operación fue cancelada.',
  API_VALIDATION: 'Revisa los datos ingresados antes de continuar.',
  API_SERVER: 'El servicio no está disponible en este momento.',
  WEATHER_UNAVAILABLE: 'Pronóstico del clima no disponible por ahora.',
  PERMISSION_DENIED: 'Permiso requerido para continuar con esta acción.',
  PERMISSION_BLOCKED: 'Permiso bloqueado. Habilítalo en Ajustes de iOS.',
  CAMERA_UNAVAILABLE: 'No hay cámara disponible en este dispositivo. Puedes usar tu fototeca.',
  CAPTURE_CANCELLED: 'Selección de imagen cancelada.',
  LOCATION_UNAVAILABLE: 'No fue posible obtener una ubicación válida.',
  CALENDAR_UNAVAILABLE: 'No se pudo acceder al calendario de iOS.',
  GOOGLE_AUTH_CANCELLED: 'Inicio de sesión con Google cancelado.',
  GOOGLE_CALENDAR_UNAUTHORIZED: 'Tu autorización de Google Calendar expiró. Reconecta tu cuenta.',
};

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly cause?: unknown;

  constructor(code: AppErrorCode, message?: string, cause?: unknown) {
    super(message ?? ERROR_MESSAGES[code]);
    this.name = 'AppError';
    this.code = code;
    this.cause = cause;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}

export function getErrorMessage(error: unknown): string {
  if (isAppError(error)) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Ocurrió un error inesperado. Intenta nuevamente.';
}
