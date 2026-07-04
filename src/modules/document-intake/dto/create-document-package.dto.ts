import { IsArray, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateDocumentPackageDto {
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  packageName!: string;

  @IsOptional()
  @IsString()
  externalReference?: string;

  @IsOptional()
  @IsString()
  borrowerName?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  notes?: string[];
}
