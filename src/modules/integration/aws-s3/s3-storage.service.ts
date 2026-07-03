import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  CreateBucketCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

import { LoggerService } from '../../../common/logger/logger.service';
import { StoredFileRole } from '../../workflow/workflow.types';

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

export interface StoredBinaryFile {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

@Injectable()
export class S3StorageService implements OnModuleInit {
  private readonly client: S3Client;
  private readonly presignClient: S3Client;
  private readonly bucket: string;

  constructor(private readonly logger: LoggerService) {
    this.bucket = process.env.S3_BUCKET_NAME || 'pdf-extraction-raw-files';

    this.client = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      ...(process.env.S3_ENDPOINT
        ? {
            endpoint: process.env.S3_ENDPOINT,
            forcePathStyle: true,
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
            },
          }
        : {}),
    });

    const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT || process.env.S3_ENDPOINT;
    this.presignClient = new S3Client({
      region: process.env.AWS_REGION || 'us-east-1',
      ...(publicEndpoint
        ? {
            endpoint: publicEndpoint,
            forcePathStyle: true,
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'test',
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'test',
            },
          }
        : {}),
    });
  }

  async onModuleInit() {
    if (process.env.S3_ENDPOINT) {
      await this.ensureBucketExists();
    }
  }

  private async ensureBucketExists() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
    } catch {
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      this.logger.logStorageEvent('bucket_created', { bucket: this.bucket });
    }
  }

  async storeRawFile(file: Express.Multer.File, input: StoreFileInput): Promise<StoreFileResult> {
    const objectKey = `packages/${input.packageId}/${input.role}/${randomUUID()}-${input.filename}`;
    const storageUri = `s3://${this.bucket}/${objectKey}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: objectKey,
        Body: file.buffer,
        ContentType: file.mimetype || 'application/octet-stream',
      }),
    );

    this.logger.logStorageEvent('raw_file_stored', {
      bucket: this.bucket,
      objectKey,
      role: input.role,
    });

    return { bucket: this.bucket, objectKey, storageUri };
  }

  async getStoredFile(objectKey: string): Promise<StoredBinaryFile | null> {
    try {
      const result = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: objectKey }),
      );
      const buffer = Buffer.from(await result.Body!.transformToByteArray());
      return {
        buffer,
        filename: objectKey.split('/').pop() || objectKey,
        mimeType: result.ContentType || 'application/octet-stream',
        sizeBytes: buffer.length,
      };
    } catch {
      return null;
    }
  }

  async getPresignedUrl(objectKey: string, expiresInSeconds = 900): Promise<string> {
    const command = new GetObjectCommand({ Bucket: this.bucket, Key: objectKey });
    return getSignedUrl(this.presignClient, command, { expiresIn: expiresInSeconds });
  }
}