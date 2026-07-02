import { IsOptional, IsString } from 'class-validator';

export class UploadSupportingDocumentDto {
  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  documentType?: string;
}
