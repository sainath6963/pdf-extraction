import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';

@Injectable()
export class LoggerService implements NestLoggerService {
  private readonly logger: winston.Logger;

  constructor() {
    const isProduction = process.env.NODE_ENV === 'production';
    const formats = [
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
    ];

    if (isProduction) {
      formats.push(winston.format.json());
    } else {
      formats.push(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          const metaText = Object.keys(meta).length > 0 ? JSON.stringify(meta, null, 2) : '';
          return `[${timestamp as string}] ${level}: ${message as string} ${metaText}`;
        }),
      );
    }

    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(...formats),
      transports: [
        new winston.transports.Console({
          stderrLevels: ['error'],
        }),
      ],
      exitOnError: false,
    });
  }

  log(message: string, context?: string) {
    this.logger.info(message, { context });
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { trace, context });
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context });
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, { context });
  }

  verbose(message: string, context?: string) {
    this.logger.verbose(message, { context });
  }

  logRequest(method: string, url: string, duration?: number) {
    this.logger.info('HTTP Request', {
      method,
      url,
      duration,
      type: 'http_request',
    });
  }

  logResponse(method: string, url: string, statusCode: number, duration: number) {
    this.logger.info('HTTP Response', {
      method,
      url,
      statusCode,
      duration,
      type: 'http_response',
    });
  }

  logStorageEvent(action: string, details: object) {
    this.logger.info('Storage Event', {
      action,
      ...details,
      type: 'storage',
    });
  }

  logExtractionEvent(action: string, details: object) {
    this.logger.info('Extraction Event', {
      action,
      ...details,
      type: 'extraction',
    });
  }
}
