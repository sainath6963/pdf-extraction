

import { Injectable } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { Readable } from 'stream';

import { randomUUID } from 'crypto';
import { LoggerService } from '../common/logger/logger.service';
import { StoredFileRole } from '../modules/workflow/workflow.types';

interface StoreFileInput {
  packageId: string;
  role: StoredFileRole;
  filename: string;
}

interface StoreFileResult {
  bucket: string;
  objectKey: string;
  storageUri: string;
}

@Injectable()
export class S3StorageService {
  private readonly bucket =
    process.env.S3_BUCKET_NAME || 'pdf-extraction-documents';

  private readonly s3: S3Client;

  constructor(private readonly logger: LoggerService) {
    const isLocal = process.env.USE_LOCAL_AWS === 'true';

    this.s3 = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',

      ...(isLocal && {
        endpoint: process.env.S3_ENDPOINT || 'http://localhost:4566',
        forcePathStyle: true,
        credentials: {
          accessKeyId: 'test',
          secretAccessKey: 'test',
        },
      }),
    });
  }

  async storeRawFile(
    file: Express.Multer.File,
    input: StoreFileInput,
  ): Promise<StoreFileResult> {
    const objectKey = [
      'packages',
      input.packageId,
      input.role,
      `${randomUUID()}-${input.filename}`,
    ].join('/');

    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        Body: file.buffer,
        ContentType: file.mimetype,
      }),
    );

    const storageUri = `s3://${this.bucket}/${objectKey}`;

    this.logger.logStorageEvent('raw_file_uploaded', {
      bucket: this.bucket,
      objectKey,
      role: input.role,
    });

    return {
      bucket: this.bucket,
      objectKey,
      storageUri,
    };
  }

  async getFileBuffer(objectKey: string): Promise<Buffer> {
    const response = await this.s3.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      }),
    );

    const stream = response.Body as Readable;

    const chunks: Buffer[] = [];

    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  }

  async deleteFile(objectKey: string): Promise<void> {
    await this.s3.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
      }),
    );

    this.logger.logStorageEvent('raw_file_deleted', {
      bucket: this.bucket,
      objectKey,
    });
  }
}
