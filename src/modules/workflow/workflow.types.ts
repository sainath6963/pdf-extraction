import type { ExtractionRunRecord } from '../extraction/extraction.types';

export const SOURCE_DOCUMENT_TYPES = ['pdf', 'uad_3_6_zip'] as const;
export type SourceDocumentType = (typeof SOURCE_DOCUMENT_TYPES)[number];

export const STORED_FILE_ROLES = ['source_document', 'supporting_document'] as const;
export type StoredFileRole = (typeof STORED_FILE_ROLES)[number];

export const PACKAGE_STATUSES = [
  'draft',
  'source_uploaded',
  'supporting_documents_uploaded',
] as const;
export type PackageStatus = (typeof PACKAGE_STATUSES)[number];

export interface StoredFileRecord {
  id: string;
  role: StoredFileRole;
  type: SourceDocumentType | 'supporting_document';
  filename: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  bucket: string;
  objectKey: string;
  storageUri: string;
}

export interface DocumentPackage {
  id: string;
  packageName: string;
  externalReference?: string;
  borrowerName?: string;
  notes: string[];
  status: PackageStatus;
  sourceDocument?: StoredFileRecord;
  supportingDocuments: StoredFileRecord[];
  extractionRuns: ExtractionRunRecord[];
  createdAt: string;
  updatedAt: string;
}
