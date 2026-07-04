import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';

import { S3StorageService } from '../integration/aws-s3/s3-storage.service';
import { WorkflowStoreService } from '../workflow/workflow-store.service';
import { SourceDocumentType, StoredFileRecord } from '../workflow/workflow.types';
import { CreateDocumentPackageDto } from './dto/create-document-package.dto';
import { UploadSourceDocumentDto } from './dto/upload-source-document.dto';
import { UploadSupportingDocumentDto } from './dto/upload-supporting-document.dto';
import { PresignSourceDocumentDto } from './dto/presign-source-document.dto';
import { CompleteSourceDocumentDto } from './dto/complete-source-document.dto';
@Injectable()
export class DocumentIntakeService {
  constructor(
    private readonly workflowStore: WorkflowStoreService,
    private readonly s3StorageService: S3StorageService,
  ) {}

  createPackage(dto: CreateDocumentPackageDto) {
    return this.workflowStore.createPackage(dto);
  }

  async uploadSourceDocument(
    packageId: string,
    file: Express.Multer.File | undefined,
    dto: UploadSourceDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('sourceDocument file is required');
    }

    const updated = await this.workflowStore.updatePackage(packageId, async (item) => {
      const stored = await this.buildStoredFileRecord(packageId, file, 'source_document', {
        detectedType: dto.sourceType ?? this.detectSourceType(file.originalname),
      });

      item.sourceDocument = stored;
      item.status = 'source_uploaded';
      return item;
    });

    return updated;
  }

  async uploadSupportingDocument(
    packageId: string,
    file: Express.Multer.File | undefined,
    _dto: UploadSupportingDocumentDto,
  ) {
    if (!file) {
      throw new BadRequestException('supportingDocument file is required');
    }

    const updated = await this.workflowStore.updatePackage(packageId, async (item) => {
      const stored = await this.buildStoredFileRecord(packageId, file, 'supporting_document', {
        detectedType: 'supporting_document',
      });

      item.supportingDocuments.push(stored);
      item.status = 'supporting_documents_uploaded';
      return item;
    });

    return updated;
  }

  async getSourceDocumentContent(packageId: string) {
    const documentPackage = this.workflowStore.getPackageOrThrow(packageId);
    const sourceDocument = documentPackage.sourceDocument;

    if (!sourceDocument) {
      throw new NotFoundException('Source document was not uploaded for this package');
    }

    const storedFile = await this.s3StorageService.getStoredFile(sourceDocument.objectKey);
    if (!storedFile) {
      throw new NotFoundException('Stored source document content was not found');
    }

    return storedFile;
  }

  async getSourceDocumentUrl(packageId: string, expiresInSeconds?: number): Promise<string> {
    const documentPackage = this.workflowStore.getPackageOrThrow(packageId);
    const sourceDocument = documentPackage.sourceDocument;

    if (!sourceDocument) {
      throw new NotFoundException('Source document was not uploaded for this package');
    }

    return this.s3StorageService.getPresignedUrl(sourceDocument.objectKey, expiresInSeconds);
  }

  private async buildStoredFileRecord(
    packageId: string,
    file: Express.Multer.File,
    role: 'source_document' | 'supporting_document',
    options: {
      detectedType: SourceDocumentType | 'supporting_document';
    },
  ): Promise<StoredFileRecord> {
    const storage = await this.s3StorageService.storeRawFile(file, {
      packageId,
      role,
      filename: file.originalname,
    });

    return {
      id: randomUUID(),
      role,
      type: options.detectedType,
      filename: file.originalname,
      mimeType: file.mimetype || 'application/octet-stream',
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
      bucket: storage.bucket,
      objectKey: storage.objectKey,
      storageUri: storage.storageUri,
    };
  }

  private detectSourceType(filename: string): SourceDocumentType {
    return filename.toLowerCase().endsWith('.zip') ? 'uad_3_6_zip' : 'pdf';
  }

  async presignSourceDocumentUpload(packageId: string, dto: PresignSourceDocumentDto) {
  this.workflowStore.getPackageOrThrow(packageId);

  const { uploadUrl, objectKey, bucket } = await this.s3StorageService.getPresignedUploadUrl(
    { packageId, role: 'source_document', filename: dto.filename },
    dto.contentType,
  );

  return { uploadUrl, objectKey, bucket };
}

async completeSourceDocumentUpload(packageId: string, dto: CompleteSourceDocumentDto) {
  const updated = await this.workflowStore.updatePackage(packageId, async (item) => {
    const stored: StoredFileRecord = {
      id: randomUUID(),
      role: 'source_document',
      type: dto.sourceType ?? this.detectSourceType(dto.filename),
      filename: dto.filename,
      mimeType: dto.contentType || 'application/octet-stream',
      sizeBytes: dto.sizeBytes,
      uploadedAt: new Date().toISOString(),
      bucket: this.s3StorageService.bucketName,
      objectKey: dto.objectKey,
      storageUri: `s3://${this.s3StorageService.bucketName}/${dto.objectKey}`,
    };

    item.sourceDocument = stored;
    item.status = 'source_uploaded';
    return item;
  });

  return updated;
}
}