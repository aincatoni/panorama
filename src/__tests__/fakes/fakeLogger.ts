import type { LoggerPort, LogLevel } from '../../ports/logger';

export interface LogEntry {
  level: LogLevel;
  scope: string;
  message: string;
  data?: unknown;
}

export class FakeLogger implements LoggerPort {
  readonly entries: LogEntry[] = [];

  log(level: LogLevel, scope: string, message: string, data?: unknown): void {
    this.entries.push({ level, scope, message, data });
  }
}
