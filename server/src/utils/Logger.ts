/**
 * Logger - Structured logging with requestId
 * Implements section 4.2: "לוגים מובנים (structured logging) לכל step"
 */

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  requestId?: string;
  connectionId?: string;
  step?: string;
  message: string;
  data?: Record<string, unknown>;
  error?: string;
  durationMs?: number;
}

class Logger {
  private static instance: Logger;
  private minLevel: LogLevel = LogLevel.INFO;

  private constructor() {}

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  setMinLevel(level: LogLevel): void {
    this.minLevel = level;
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    return levels.indexOf(level) >= levels.indexOf(this.minLevel);
  }

  private formatLog(entry: LogEntry): string {
    const parts = [
      `[${entry.timestamp}]`,
      `[${entry.level}]`,
    ];

    if (entry.connectionId) {
      parts.push(`[conn:${entry.connectionId.substring(0, 8)}]`);
    }

    if (entry.requestId) {
      parts.push(`[${entry.requestId.substring(0, 8)}]`);
    }

    if (entry.step) {
      parts.push(`[${entry.step}]`);
    }

    parts.push(entry.message);

    if (entry.durationMs !== undefined) {
      parts.push(`(${entry.durationMs}ms)`);
    }

    return parts.join(' ');
  }

  private log(level: LogLevel, message: string, context?: {
    requestId?: string;
    connectionId?: string;
    step?: string;
    data?: Record<string, unknown>;
    error?: Error | string;
    durationMs?: number;
    [key: string]: unknown;
  }): void {
    if (!this.shouldLog(level)) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      requestId: context?.requestId,
      connectionId: context?.connectionId,
      step: context?.step,
      data: context?.data,
      durationMs: context?.durationMs,
    };

    if (context?.error) {
      entry.error = context.error instanceof Error
        ? context.error.message
        : context.error;
    }

    const formattedLog = this.formatLog(entry);

    // Console output
    switch (level) {
      case LogLevel.ERROR:
        console.error(formattedLog, context?.data || '');
        break;
      case LogLevel.WARN:
        console.warn(formattedLog, context?.data || '');
        break;
      default:
        console.log(formattedLog, context?.data || '');
    }

    // JSON output for structured logging (can be captured by log aggregators)
    if (process.env.LOG_FORMAT === 'json') {
      console.log(JSON.stringify(entry));
    }
  }

  debug(message: string, context?: Parameters<Logger['log']>[2]): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  info(message: string, context?: Parameters<Logger['log']>[2]): void {
    this.log(LogLevel.INFO, message, context);
  }

  warn(message: string, context?: Parameters<Logger['log']>[2]): void {
    this.log(LogLevel.WARN, message, context);
  }

  error(message: string, context?: Parameters<Logger['log']>[2]): void {
    this.log(LogLevel.ERROR, message, context);
  }

  // Convenience methods for automation steps
  stepStart(step: string, requestId: string, message?: string): void {
    this.info(message || `Starting ${step}`, { requestId, step });
  }

  stepComplete(step: string, requestId: string, durationMs: number, message?: string): void {
    this.info(message || `Completed ${step}`, { requestId, step, durationMs });
  }

  stepFailed(step: string, requestId: string, error: Error | string, message?: string): void {
    this.error(message || `Failed ${step}`, { requestId, step, error });
  }

  // Request lifecycle logging
  requestStart(requestId: string, endpoint: string, data?: Record<string, unknown>): void {
    this.info(`Request started: ${endpoint}`, { requestId, data });
  }

  requestComplete(requestId: string, durationMs: number, success: boolean): void {
    this.info(`Request completed: ${success ? 'SUCCESS' : 'FAILED'}`, {
      requestId,
      durationMs,
      data: { success }
    });
  }
}

// Export singleton instance
export const logger = Logger.getInstance();

// Export for creating scoped loggers
export function createScopedLogger(requestId: string) {
  return {
    debug: (message: string, data?: Record<string, unknown>) =>
      logger.debug(message, { requestId, data }),
    info: (message: string, data?: Record<string, unknown>) =>
      logger.info(message, { requestId, data }),
    warn: (message: string, data?: Record<string, unknown>) =>
      logger.warn(message, { requestId, data }),
    error: (message: string, error?: Error | string, data?: Record<string, unknown>) =>
      logger.error(message, { requestId, error, data }),
    stepStart: (step: string, message?: string) =>
      logger.stepStart(step, requestId, message),
    stepComplete: (step: string, durationMs: number, message?: string) =>
      logger.stepComplete(step, requestId, durationMs, message),
    stepFailed: (step: string, error: Error | string, message?: string) =>
      logger.stepFailed(step, requestId, error, message),
  };
}
