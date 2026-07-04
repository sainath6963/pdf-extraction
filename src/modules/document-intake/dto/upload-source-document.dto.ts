import { IsIn, IsOptional, IsString } from 'class-validator';

import { SOURCE_DOCUMENT_TYPES, type SourceDocumentType } from '../../workflow/workflow.types';


export class UploadSourceDocumentDto {
  @IsOptional()
  @IsIn(SOURCE_DOCUMENT_TYPES)
  sourceType?: SourceDocumentType;

  @IsOptional()
  @IsString()
  checksum?: string;
}
