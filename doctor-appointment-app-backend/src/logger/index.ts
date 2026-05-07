import {
  createLogger,
  format,
  transports,
  Logger as WinstonLogger,
} from 'winston';
import 'winston-daily-rotate-file';
import loggerService from './logger.service';
import serverConfig from '../config/server.config';
import { ServerEnvOptions } from '../config/constants';

class Logger {
  private errorLogger: WinstonLogger;
  private infoLogger: WinstonLogger;
  private requestLogger: WinstonLogger;
  private debugLogger: WinstonLogger;
  private queryLogger: WinstonLogger;
  private logDirectory = loggerService.logDirectory;
  private isDevelopment =
    serverConfig.node.env === ServerEnvOptions.DEVELOPMENT;

  // Custom log levels
  private customLevels = {
    levels: {
      error: 0,
      warn: 1,
      info: 2,
      query: 3,
      http: 4,
      debug: 5,
    },
  };

  constructor() {
    // Initialize loggers based on environment
    if (this.isDevelopment) {
      this.initializeDevLoggers();
    } else {
      this.initializeProdLoggers();
    }
  }

  /**
   * Initialize loggers for development (console only)
   */
  private initializeDevLoggers(): void {
    // Create base logger with console transport
    const consoleFormat = this.getConsoleFormat();

    const baseLogger = createLogger({
      levels: this.customLevels.levels,
      format: consoleFormat,
      transports: [
        new transports.Console({
          level: 'debug', // Show all log levels in development
        }),
      ],
      exitOnError: false,
    });

    // Clone the base logger for each level
    this.errorLogger = baseLogger.child({ level: 'error' });
    this.infoLogger = baseLogger.child({ level: 'info' });
    this.requestLogger = baseLogger.child({ level: 'http' });
    this.debugLogger = baseLogger.child({ level: 'debug' });
    this.queryLogger = baseLogger.child({ level: 'query' });
  }

  /**
   * Initialize loggers for production (file only)
   */
  private initializeProdLoggers(): void {
    this.errorLogger = this.createLevelLogger('error');
    this.infoLogger = this.createLevelLogger('info');
    this.requestLogger = this.createLevelLogger('http', 'request');
    this.debugLogger = this.createLevelLogger('debug');
    this.queryLogger = this.createLevelLogger('query');
  }

  /**
   * Creates a logger for a specific log level (used in production)
   */
  private createLevelLogger(level: string, folderName?: string): WinstonLogger {
    const folder = folderName || level;
    const fileFormat =
      level === 'query' ? this.getQueryFormat() : this.getFileFormat();

    return createLogger({
      level,
      levels: this.customLevels.levels,
      format: fileFormat,
      transports: [
        new transports.DailyRotateFile({
          filename: `${this.logDirectory}/${folder}/%DATE%-${level}.log`,
          datePattern: 'YYYY-MM-DD',
          maxSize: '20m',
          maxFiles: '30d',
        }),
      ],
      exitOnError: false,
    });
  }

  /**
   * Get console format with colors
   */
  private getConsoleFormat() {
    return format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      format.errors({ stack: true }),
      format.splat(),
      format.colorize(),
      format.printf(({ timestamp, level, message, stack, ...meta }) => {
        let log = `${timestamp} [${level}]: ${message}`;

        // Add stack trace if available
        if (stack) {
          log += `\n${stack}`;
        }

        // Add metadata if present
        if (Object.keys(meta).length > 0) {
          log += `\n${JSON.stringify(meta, null, 2)}`;
        }

        return log;
      }),
    );
  }

  /**
   * Get file format
   */
  private getFileFormat() {
    return format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      format.errors({ stack: true }),
      format.splat(),
      format.printf(({ timestamp, level, message, stack, ...meta }) => {
        let log = `${timestamp} [${level}]: ${message}`;
        if (stack) log += `\n${stack}`;
        if (Object.keys(meta).length > 0) {
          log += `\nMetadata: ${JSON.stringify(meta, null, 2)}`;
        }
        return log;
      }),
    );
  }

  /**
   * Get specialized format for query logs
   */
  private getQueryFormat() {
    return format.combine(
      format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      format.printf(({ timestamp, message, ...meta }) => {
        let log = `${timestamp} [QUERY]: ${message}`;

        // Format query-specific metadata
        if (meta.executionTime) {
          log += ` (${meta.executionTime}ms)`;
        }

        if (meta.sql) {
          log += `\nSQL: ${meta.sql}`;
        }

        if (
          meta.parameters &&
          Array.isArray(meta.parameters) &&
          meta.parameters.length > 0
        ) {
          log += `\nParameters: ${JSON.stringify(meta.parameters)}`;
        }

        if (meta.affected !== undefined) {
          log += `\nRows Affected: ${meta.affected}`;
        }

        // Add any other metadata
        const otherMeta = { ...meta };
        delete otherMeta.executionTime;
        delete otherMeta.sql;
        delete otherMeta.parameters;
        delete otherMeta.affected;

        if (Object.keys(otherMeta).length > 0) {
          log += `\nAdditional: ${JSON.stringify(otherMeta, null, 2)}`;
        }

        return log;
      }),
    );
  }

  /**
   * Logs error messages
   */
  public error(message: string, meta?: Record<string, unknown> | Error): void {
    if (meta instanceof Error) {
      this.errorLogger.error(message, { error: meta });
    } else {
      this.errorLogger.error(message, meta);
    }
  }

  /**
   * Logs warning messages
   */
  public warn(message: string, meta?: Record<string, unknown>): void {
    this.infoLogger.warn(message, meta);
  }

  /**
   * Logs informational messages
   */
  public info(message: string, meta?: Record<string, unknown>): void {
    this.infoLogger.info(message, meta);
  }

  /**
   * Logs debug messages
   */
  public debug(message: string, meta?: Record<string, unknown>): void {
    this.debugLogger.debug(message, meta);
  }

  /**
   * Logs HTTP requests
   */
  public http(message: string, meta?: Record<string, unknown>): void {
    this.requestLogger.log('http', message, meta);
  }

  /**
   * Logs database queries with performance metrics
   */
  public query(
    message: string,
    meta?: {
      sql?: string;
      executionTime?: number;
      parameters?: any[];
      affected?: number;
      [key: string]: any;
    },
  ): void {
    this.queryLogger.log('query', message, meta);
  }

  /**
   * For morgan integration
   */
  public getHttpLogStream(): { write: (message: string) => void } {
    return {
      write: (message: string) => {
        this.http(message.trim());
      },
    };
  }
}

export default new Logger();
