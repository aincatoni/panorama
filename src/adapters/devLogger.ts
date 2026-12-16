import { redactSensitiveData } from '../domain/redact';
import type { LoggerPort, LogLevel } from '../ports/logger';

export const devLogger: LoggerPort = {
  log(level: LogLevel, scope: string, message: string, data?: unknown): void {
    if (!__DEV__) {
      return;
    }

    const prefix = `[panorama:${scope}] ${message}`;
    const safeData = data !== undefined ? redactSensitiveData(data) : undefined;

    if (level === 'error') {
      if (safeData !== undefined) {
        console.error(prefix, safeData);
      } else {
        console.error(prefix);
      }
      return;
    }

    if (level === 'warn') {
      if (safeData !== undefined) {
        console.warn(prefix, safeData);
      } else {
        console.warn(prefix);
      }
      return;
    }

    if (safeData !== undefined) {
      console.info(prefix, safeData);
    } else {
      console.info(prefix);
    }
  },
};
