import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { ThrottlerModule } from '@nestjs/throttler';
import * as multer from 'multer';

import { AppController } from './app.controller';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { LoggerModule } from './common/logger/logger.module';
import { LoggerService } from './common/logger/logger.service';
import { LoggerMiddleware } from './common/middleware/logger.middleware';
import { validate } from './config/env.validation';
import { DocumentIntakeModule } from './modules/document-intake/document-intake.module';
import { ExtractionModule } from './modules/extraction/extraction.module';
import { AwsS3Module } from './modules/integration/aws-s3/aws-s3.module';
import { WorkflowModule } from './modules/workflow/workflow.module';

import { StorageModule } from './storage/storage.module';

import { DynamoModule } from './database/dynamo/dynamo.module';

@Module({
  controllers: [AppController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate,
    }),
    ThrottlerModule.forRoot([
      {
        ttl: Number(process.env.RATE_LIMIT_TTL || 60000),
        limit: Number(process.env.RATE_LIMIT_MAX || 30),
      },
    ]),
    MulterModule.register({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: Number(process.env.MAX_FILE_SIZE_MB || 75) * 1024 * 1024,
      },
    }),
    LoggerModule,
    AwsS3Module,
    WorkflowModule,
    StorageModule,

     DynamoModule,
    DocumentIntakeModule,
    ExtractionModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useFactory: (logger: LoggerService) => new HttpExceptionFilter(logger),
      inject: [LoggerService],
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
