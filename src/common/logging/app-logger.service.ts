import { LoggerService } from '@nestjs/common';
import { LogFileWriter } from './log-file-writer';
import { isLogLevelEnabled, LogLevelName, parseLogLevel } from './log-levels';

type EmitLevel = LogLevelName | 'fatal';

function parseMaxFileSizeKb(): number {
  const raw = process.env.LOG_MAX_FILE_SIZE;
  if (raw == null || raw === '') {
    return 1024;
  }
  const n = parseInt(raw, 10);
  return Number.isFinite(n) && n > 0 ? n : 1024;
}

function formatDevLine(
  level: EmitLevel,
  message: string,
  context?: string,
  stack?: string,
): string {
  const time = new Date().toISOString();
  const ctx = context ? `[${context}] ` : '';
  const body = stack ? `${message}\n${stack}` : message;
  return `${time} [${String(level).toUpperCase()}] ${ctx}${body}`;
}

function formatProdObject(
  level: EmitLevel,
  message: string,
  options?: { context?: string; stack?: string },
): string {
  const o: Record<string, unknown> = {
    level,
    message,
    timestamp: new Date().toISOString(),
  };
  if (options?.context) {
    o.context = options.context;
  }
  if (options?.stack) {
    o.stack = options.stack;
  }
  return JSON.stringify(o);
}

export class AppLogger implements LoggerService {
  private readonly minLevel: LogLevelName;
  private readonly isProd: boolean;
  private readonly fileWriter: LogFileWriter;

  constructor() {
    this.minLevel = parseLogLevel(process.env.LOG_LEVEL);
    this.isProd = process.env.NODE_ENV === 'production';
    this.fileWriter = new LogFileWriter(process.cwd(), parseMaxFileSizeKb());
  }

  private shouldEmit(methodLevel: LogLevelName): boolean {
    return isLogLevelEnabled(methodLevel, this.minLevel);
  }

  private emit(
    methodLevel: LogLevelName,
    levelForOutput: EmitLevel,
    message: unknown,
    context?: string,
    stack?: string,
  ): void {
    if (!this.shouldEmit(methodLevel)) {
      return;
    }
    const text = typeof message === 'string' ? message : String(message);
    const line = this.isProd
      ? formatProdObject(levelForOutput, text, {
          context,
          stack,
        })
      : formatDevLine(levelForOutput, text, context, stack);
    this.writeAll(line, methodLevel);
  }

  private writeAll(line: string, methodLevel: LogLevelName): void {
    this.writeStream(line, methodLevel);
    try {
      this.fileWriter.appendLine(line);
    } catch {
      process.stderr.write(`Failed to write log file\n`);
    }
  }

  private writeStream(line: string, methodLevel: LogLevelName): void {
    const target = methodLevel === 'error' ? process.stderr : process.stdout;
    target.write(`${line}\n`);
  }

  log(message: unknown, context?: string) {
    this.emit('log', 'log', message, context);
  }

  error(message: unknown, stack?: string, context?: string) {
    if (!this.shouldEmit('error')) {
      return;
    }
    const line = this.isProd
      ? formatProdObject('error', String(message), { stack, context })
      : formatDevLine('error', String(message), context, stack);
    this.writeAll(line, 'error');
  }

  warn(message: unknown, context?: string) {
    this.emit('warn', 'warn', message, context);
  }

  debug(message: unknown, context?: string) {
    this.emit('debug', 'debug', message, context);
  }

  verbose(message: unknown, context?: string) {
    this.emit('verbose', 'verbose', message, context);
  }

  fatal(message: unknown, stack?: string, context?: string): void {
    if (!this.shouldEmit('error')) {
      return;
    }
    const text = String(message);
    const line = this.isProd
      ? formatProdObject('fatal', text, { stack, context })
      : formatDevLine('fatal', text, context, stack);
    this.writeAll(line, 'error');
  }
}
