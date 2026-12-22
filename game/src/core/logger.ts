/**
 * Naplozo modul szintekkel (W02 4.7). A core/sim nem ir kozvetlenul
 * konzolra (lint: no-console); minden naplo ezen a modulon megy at.
 * A sink injektalhato, igy tesztben es telemetriaban is gyujtheto.
 * Eles buildben a hivo warning szintre allitja a kuszobot: a
 * console.error igy mindig valodi hibat jelent (QG-STAB-01 alapja).
 */

export type LogLevel = 'debug' | 'info' | 'warning' | 'error';

export interface LogEntry {
  readonly level: LogLevel;
  readonly message: string;
  readonly context: Readonly<Record<string, string | number | boolean>>;
}

export type LogSink = (entry: LogEntry) => void;

const LEVEL_ORDER: Readonly<Record<LogLevel, number>> = {
  debug: 0,
  info: 1,
  warning: 2,
  error: 3,
};

export class Logger {
  private readonly sink: LogSink;
  private minLevel: LogLevel;

  constructor(sink: LogSink = consoleSink, minLevel: LogLevel = 'info') {
    this.sink = sink;
    this.minLevel = minLevel;
  }

  setMinLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  get threshold(): LogLevel {
    return this.minLevel;
  }

  log(
    level: LogLevel,
    message: string,
    context: Readonly<Record<string, string | number | boolean>> = {},
  ): boolean {
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.minLevel]) return false;
    this.sink({ level, message, context });
    return true;
  }

  debug(message: string, context?: Readonly<Record<string, string | number | boolean>>): boolean {
    return this.log('debug', message, context);
  }

  info(message: string, context?: Readonly<Record<string, string | number | boolean>>): boolean {
    return this.log('info', message, context);
  }

  warning(message: string, context?: Readonly<Record<string, string | number | boolean>>): boolean {
    return this.log('warning', message, context);
  }

  error(message: string, context?: Readonly<Record<string, string | number | boolean>>): boolean {
    return this.log('error', message, context);
  }
}

/** Alapertelmezett sink: warning/error a konzolra, a tobbi info-szintre. */
export function consoleSink(entry: LogEntry): void {
  const line = `[${entry.level}] ${entry.message}`;
  if (entry.level === 'error') console.error(line, entry.context);
  else if (entry.level === 'warning') console.warn(line, entry.context);
  else console.info(line, entry.context);
}
