import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

import {
  LAYOUT_PROVIDERS,
  LayoutProvider,
  NATIVE_TEXT_PROVIDERS,
  NativeTextProvider,
  OCR_PROVIDERS,
  OcrProvider,
} from '../extraction.types';

export class RunExtractionDto {
  @ApiPropertyOptional({
    enum: NATIVE_TEXT_PROVIDERS,
    description: 'Preferred provider when the PDF already has selectable text.',
  })
  @IsOptional()
  @IsEnum(NATIVE_TEXT_PROVIDERS)
  nativeTextProvider?: NativeTextProvider;

  @ApiPropertyOptional({
    enum: OCR_PROVIDERS,
    description: 'Preferred OCR provider for scanned or image-based pages.',
  })
  @IsOptional()
  @IsEnum(OCR_PROVIDERS)
  ocrProvider?: OcrProvider;

  @ApiPropertyOptional({
    enum: LAYOUT_PROVIDERS,
    description: 'Preferred layout-aware provider for tables, sections, labels, and coordinates.',
  })
  @IsOptional()
  @IsEnum(LAYOUT_PROVIDERS)
  layoutProvider?: LayoutProvider;

  @ApiPropertyOptional({
    description: 'Force OCR-first routing even when a digital PDF is uploaded.',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  forceOcr?: boolean;

  @ApiPropertyOptional({
    description: 'Keep OCR as a fallback stage after native text extraction.',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  enableOcrFallback?: boolean;

  @ApiPropertyOptional({
    description: 'Include layout-aware extraction for tables, labels, sections, and coordinates.',
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  includeLayout?: boolean;

  @ApiPropertyOptional({
    description: 'Optional actor name for audit visibility.',
  })
  @IsOptional()
  @IsString()
  requestedBy?: string;
}
