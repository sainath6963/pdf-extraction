import { Injectable } from '@nestjs/common';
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

interface StoredBinaryFile {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

@Injectable()
export class S3StorageService {
  private readonly storedFiles = new Map<string, StoredBinaryFile>();

  constructor(private readonly logger: LoggerService) {}

  storeRawFile(file: Express.Multer.File, input: StoreFileInput): StoreFileResult {
    const bucket = process.env.S3_BUCKET_NAME || 'pdf-extraction-raw-files';
    const objectKey = `packages/${input.packageId}/${input.role}/${randomUUID()}-${input.filename}`;
    const storageUri = `s3://${bucket}/${objectKey}`;

    this.storedFiles.set(objectKey, {
      buffer: file.buffer,
      filename: input.filename,
      mimeType: file.mimetype || 'application/octet-stream',
      sizeBytes: file.size,
    });

    this.logger.logStorageEvent('raw_file_stored_placeholder', {
      bucket,
      objectKey,
      role: input.role,
    });

    return {
      bucket,
      objectKey,
      storageUri,
    };
  }

  getStoredFile(objectKey: string): StoredBinaryFile | null {
    return this.storedFiles.get(objectKey) ?? null;
  }
}
