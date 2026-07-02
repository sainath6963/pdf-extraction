import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

import { LoggerService } from '../logger/logger.service';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const { method, originalUrl } = req;
    const startTime = Date.now();

    this.logger.logRequest(method, originalUrl);

    res.on('finish', () => {
      const duration = Date.now() - startTime;
      this.logger.logResponse(method, originalUrl, res.statusCode, duration);
    });

    next();
  }
}
