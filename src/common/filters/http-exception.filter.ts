import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { MulterError } from 'multer';

import { LoggerService } from '../logger/logger.service';

interface FieldError {
  field: string;
  message: string;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: LoggerService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const isProd = process.env.NODE_ENV === 'production';

    let status: HttpStatus;
    let errorCode: string;
    let message: string;
    let errors: FieldError[] | undefined;

    if (exception instanceof ThrottlerException) {
      status = HttpStatus.TOO_MANY_REQUESTS;
      errorCode = 'RATE_LIMITED';
      message = 'Too many requests. Please retry shortly.';
    } else if (exception instanceof MulterError) {
      status = HttpStatus.BAD_REQUEST;
      errorCode = 'UPLOAD_ERROR';
      message =
        exception.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file exceeds the configured maximum size.'
          : exception.message;
    } else if (exception instanceof BadRequestException) {
      status = HttpStatus.BAD_REQUEST;
      const extracted = this.extractValidationErrors(exception.getResponse());
      errorCode = 'VALIDATION_ERROR';
      message = extracted.message;
      errors = extracted.errors;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus() as HttpStatus;
      errorCode = 'HTTP_ERROR';
      const extracted = this.extractValidationErrors(exception.getResponse());
      message = extracted.message;
      errors = extracted.errors;
    } else if (exception instanceof Error) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      errorCode = 'INTERNAL_ERROR';
      message = isProd ? 'An unexpected error occurred' : exception.message;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      errorCode = 'INTERNAL_ERROR';
      message = 'An unexpected error occurred';
    }

    const payload = {
      success: false,
      statusCode: status,
      errorCode,
      message,
      ...(errors && errors.length > 0 ? { errors } : {}),
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
    };

    const stack = exception instanceof Error ? exception.stack : undefined;
    this.logger.error(`[${errorCode}] ${message}`, stack, `${request.method} ${request.url}`);

    response.status(status).json(payload);
  }

  private extractValidationErrors(raw: string | object): {
    message: string;
    errors?: FieldError[];
  } {
    if (typeof raw === 'string') {
      return { message: raw };
    }

    if (raw && typeof raw === 'object') {
      if ('fieldErrors' in raw && Array.isArray((raw as any).fieldErrors)) {
        return {
          message: (raw as any).message ?? 'Validation failed',
          errors: (raw as any).fieldErrors as FieldError[],
        };
      }

      if ('message' in raw) {
        const rawMessage = (raw as any).message;
        if (Array.isArray(rawMessage)) {
          return { message: rawMessage.join(', ') };
        }
        if (typeof rawMessage === 'string') {
          return { message: rawMessage };
        }
      }
    }

    return { message: 'An error occurred' };
  }
}
