// dto/complete-source-document.dto.ts
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

import { SOURCE_DOCUMENT_TYPES } from '../../workflow/workflow.types';
import type { SourceDocumentType } from '../../workflow/workflow.types';

export class CompleteSourceDocumentDto {
  @IsNotEmpty()
  @IsString()
  objectKey!: string;

  @IsNotEmpty()
  @IsString()
  filename!: string;

  @IsNotEmpty()
  @IsString()
  contentType!: string;

  @IsNumber()
  sizeBytes!: number;

  @IsOptional()
  @IsIn(SOURCE_DOCUMENT_TYPES)
  sourceType?: SourceDocumentType;

  @IsOptional()
  @IsString()
  checksum?: string;
}