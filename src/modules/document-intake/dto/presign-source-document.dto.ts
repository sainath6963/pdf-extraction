// dto/presign-source-document.dto.ts
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { SOURCE_DOCUMENT_TYPES } from 'src/modules/workflow/workflow.types';
import type { SourceDocumentType } from 'src/modules/workflow/workflow.types';




export class PresignSourceDocumentDto {
  @IsNotEmpty()
  @IsString()
  filename!: string;

  @IsNotEmpty()
  @IsString()
  contentType!: string;

  @IsOptional()
  @IsIn(SOURCE_DOCUMENT_TYPES)
  sourceType?: SourceDocumentType;
}