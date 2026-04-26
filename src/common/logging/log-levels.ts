const ORDER = ['error', 'warn', 'log', 'debug', 'verbose'] as const;

export type LogLevelName = (typeof ORDER)[number];

const DEFAULT_LEVEL: LogLevelName = 'log';

export function parseLogLevel(raw: string | undefined): LogLevelName {
  if (!raw) {
    return DEFAULT_LEVEL;
  }
  const n = raw.toLowerCase().trim() as LogLevelName;
  if (ORDER.includes(n)) {
    return n;
  }
  return DEFAULT_LEVEL;
}

export function isLogLevelEnabled(
  methodLevel: LogLevelName,
  minLevel: LogLevelName,
): boolean {
  return ORDER.indexOf(methodLevel) <= ORDER.indexOf(minLevel);
}
