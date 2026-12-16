export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LoggerPort {
  log(level: LogLevel, scope: string, message: string, data?: unknown): void;
}
